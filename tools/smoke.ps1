# Windows integration test. Exercise an actual Blood Win32 window on a private
# desktop. No global input, foreground changes or user clipboard are required.
[CmdletBinding()]
param([string]$Executable = (Join-Path $PSScriptRoot '..\out\bloodedit.exe'), [switch] $Measure, [switch] $Capture, [switch] $CaptureDebug, [switch] $CaptureVsix, [switch] $CaptureEditing, [switch] $CaptureHints, [switch] $CaptureTimeline, [switch] $CaptureShortcuts, [switch] $CaptureMerge, [switch] $CaptureResources, [switch] $CaptureLenses, [switch] $CaptureFolding, [switch] $CaptureDiagnostics, [switch] $CaptureReading, [switch] $CheckProviders, [string] $LanguageProfile)

$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Run this test in PowerShell 7 on Windows.' }
$binary = (Resolve-Path -LiteralPath $Executable).Path
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Text;
using System.Threading;
using System.Diagnostics;
using System.ComponentModel;
using System.Runtime.InteropServices;

public static class BloodeditWindowTest {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct Startup {
        public int size;
        public string reserved, desktop, title;
        public int x, y, width, height, cols, rows, fill, flags;
        public short show, reserved2;
        public IntPtr reserved3, input, output, error;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct Child { public IntPtr process, thread; public uint pid, tid; }
    [StructLayout(LayoutKind.Sequential)]
    struct Point { public int x, y; }
    delegate bool Visit(IntPtr hwnd, IntPtr data);
    [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern IntPtr CreateDesktop(string name, IntPtr device, IntPtr mode, uint flags, uint access, IntPtr sa);
    [DllImport("user32.dll")] static extern bool CloseDesktop(IntPtr desktop);
    [DllImport("user32.dll")] static extern bool EnumDesktopWindows(IntPtr desktop, Visit fn, IntPtr data);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd, StringBuilder name, int max);
    [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd, StringBuilder name, int max);
    [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr hwnd);
    [DllImport("user32.dll", EntryPoint="GetWindowLongW")] static extern int GetWindowLong(IntPtr hwnd, int index);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr hwnd, ref Point point);
    [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
    [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)] static extern bool PostMessage(IntPtr hwnd, uint msg, IntPtr wparam, IntPtr lparam);
    [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)] static extern IntPtr SendMessageTimeout(IntPtr hwnd, uint msg, IntPtr wp, IntPtr lp, uint flags, uint ms, out IntPtr result);
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    static extern bool CreateProcess(string app, StringBuilder args, IntPtr pa, IntPtr ta, bool inherit, uint flags,
        IntPtr env, string cwd, ref Startup si, out Child child);
    [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr handle, out uint exitCode);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);

    [DllImport("kernel32.dll")] static extern IntPtr GlobalAlloc(uint flags, UIntPtr size);
    [DllImport("kernel32.dll")] static extern IntPtr GlobalLock(IntPtr handle);
    [DllImport("kernel32.dll")] static extern bool GlobalUnlock(IntPtr handle);
    [DllImport("kernel32.dll")] static extern IntPtr GlobalFree(IntPtr handle);
    static void DropFiles(IntPtr h, params string[] paths) {
        byte[] list = Encoding.Unicode.GetBytes(String.Join("\0",paths) + "\0\0");
        var mem = GlobalAlloc(0x2042, (UIntPtr)(20 + list.Length));
        var ptr = GlobalLock(mem);
        if (ptr == IntPtr.Zero) throw new Win32Exception();
        Marshal.WriteInt32(ptr,0,20);
        Marshal.WriteInt32(ptr,16,1);
        Marshal.Copy(list,0,IntPtr.Add(ptr,20),list.Length);
        GlobalUnlock(mem);
        if (!PostMessage(h,0x233,mem,IntPtr.Zero)) {
            GlobalFree(mem);
            throw new Win32Exception();
        }
    }
    static IntPtr Find(IntPtr desktop, uint id, uint exclude=0) {
        IntPtr answer = IntPtr.Zero;
        EnumDesktopWindows(desktop, (hwnd, param) => {
            uint pid;
            GetWindowThreadProcessId(hwnd, out pid);
            if ((id != 0 && pid != id) || pid == exclude) return true;
            var name = new StringBuilder(128);
            GetClassName(hwnd, name, 128);
            if (name.ToString() != "BloodUiWindowClass") return true;
            answer = hwnd;
            return false;
        }, IntPtr.Zero);
        return answer;
    }
    static string Title(IntPtr h) {
        var text = new StringBuilder(512);
        GetWindowText(h, text, 512);
        return text.ToString();
    }
    static void Post(IntPtr h, uint msg, int w, int l=0) {
        if (!PostMessage(h, msg, (IntPtr)w, (IntPtr)l)) throw new Win32Exception();
    }
    static void Key(IntPtr h, int code) {
        Post(h, 0x100, code, 1);
        Post(h, 0x101, code, unchecked((int)0xc0000001));
    }
    static void Text(IntPtr h, string text) {
        foreach (char c in text) Post(h, 0x102, (int)c, 1);
    }
    static void Until(Func<bool> ready, string check, Process p, IntPtr h, int timeout=6500) {
        var watch = Stopwatch.StartNew();
        while (!ready()) {
            if (p.HasExited) throw new Exception("Window exited during " + check);
            if (watch.ElapsedMilliseconds >= timeout) throw new Exception("Timed out during " + check + " (" + Title(h) + ")");
            Thread.Sleep(20);
        }
    }
    // The title exists before the editor can accept input. The window shell
    // enables WS_EX_ACCEPTFILES after the first scene and focus are ready.
    static void WaitForEditor(IntPtr h, Process p) {
        Until(() => (GetWindowLong(h,-20) & 0x10)!=0, "focused workbench",p,h,15000);
    }
    static int Pack(int x, int y) { return ((y & 0xffff) << 16) | (x & 0xffff); }
    static void Click(IntPtr hwnd, double dpi, int x, int y) {
        int lp = Pack((int)(x*dpi), (int)(y*dpi));
        Post(hwnd, 0x200, 0, lp);
        Post(hwnd, 0x201, 1, lp);
        Post(hwnd, 0x202, 0, lp);
    }
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("user32.dll", SetLastError=true)] static extern bool SetThreadDesktop(IntPtr desktop);
    [DllImport("user32.dll", SetLastError=true)] static extern bool AttachThreadInput(uint caller, uint target, bool attach);
    [DllImport("user32.dll", SetLastError=true)] static extern bool SetKeyboardState(byte[] state);
    [DllImport("user32.dll", SetLastError=true)] static extern bool GetKeyboardState(byte[] state);
    [DllImport("user32.dll")] static extern uint MapVirtualKey(uint key, uint mode);
    static void Press(IntPtr h, uint vk, bool up) {
        uint flags = 1u | (MapVirtualKey(vk, 0) << 16);
        if (up) flags |= 0xc0000000;
        if (SendMessageTimeout(h, up ? 0x101u : 0x100u, (IntPtr)vk, (IntPtr)(long)flags, 2, 2000, out _) == IntPtr.Zero)
            throw new Win32Exception();
    }
    // Set modifier state only in the two queues on the disposable desktop.
    // SendMessage lets the native window sample it before we restore it.
    static void Ctrl(IntPtr h, uint key, bool shift=false) {
        var state = new byte[256];
        try {
            state[0x11] = state[0xa2] = 128;
            if (shift) state[0x10] = state[0xa0] = 128;
            if (!SetKeyboardState(state)) throw new Win32Exception();
            Press(h,0x11,false);
            if (shift) Press(h,0x10,false);
            Press(h,key,false);
            Press(h,key,true);
        } finally {
            if (!SetKeyboardState(new byte[256])) throw new Win32Exception();
            if (shift) Press(h,0x10,true);
            Press(h,0x11,true);
        }
    }
    static void ShiftKey(IntPtr h, uint key) {
        var state = new byte[256];
        try {
            state[0x10] = state[0xa0] = 128;
            if (!SetKeyboardState(state)) throw new Win32Exception();
            Press(h,0x10,false);
            Press(h,key,false);
            Press(h,key,true);
        } finally {
            if (!SetKeyboardState(new byte[256])) throw new Win32Exception();
            Press(h,0x10,true);
        }
    }
    static void WithKeys(IntPtr h, IntPtr desktop, uint process, Action test) {
        uint target = GetWindowThreadProcessId(h,out var owner);
        if (target == 0 || owner != process) throw new Exception("Unexpected keyboard window");
        Exception error = null;
        var thread = new Thread(() => {
            try {
                if (!SetThreadDesktop(desktop) || !GetKeyboardState(new byte[256])) throw new Win32Exception();
                uint sender = GetCurrentThreadId();
                if (!AttachThreadInput(sender,target,true)) throw new Win32Exception();
                try {
                    test();
                } finally {
                    if (!AttachThreadInput(sender,target,false)) throw new Win32Exception();
                }
            } catch (Exception ex) { error=ex; }
        });
        thread.Start();
        thread.Join();
        if (error != null) throw new Exception("Native shortcut test failed: " + error.Message, error);
    }
    // Timings are end-to-end acknowledgments from the real Win32 window,
    // including event delivery and title updates. They are not frame times.
    static double AwaitDirty(IntPtr h, Process p, bool dirty, Action action) {
        var clock=Stopwatch.StartNew();
        action();
        while (Title(h).Contains("●") != dirty) {
            if (p.HasExited || clock.ElapsedMilliseconds > 12000)
                throw new Exception("No editor acknowledgment for " + Title(h));
            Thread.Sleep(1);
        }
        return clock.Elapsed.TotalMilliseconds;
    }
    static void CheckTyping(string exe, string dir, IntPtr desktop, string name, string filename, string source) {
        string file=Path.Combine(dir,filename);
        File.WriteAllText(file,source,new UTF8Encoding(false));
        var si = new Startup { size=Marshal.SizeOf<Startup>(), desktop=name };
        var args = new StringBuilder("\"" + exe + "\" --no-profile \"" + dir + "\" \"" + file + "\"");
        var watch=Stopwatch.StartNew();
        if (!CreateProcess(exe,args,IntPtr.Zero,IntPtr.Zero,false,0x08000000,IntPtr.Zero,dir,ref si,out var child))
            throw new Win32Exception();
        CloseHandle(child.thread);
        using var p = Process.GetProcessById((int)child.pid);
        try {
            IntPtr h = IntPtr.Zero;
            Until(() => (h = Find(desktop,child.pid)) != IntPtr.Zero && Title(h).Contains(filename), "timed startup",p,h);
            WaitForEditor(h,p);
            double startup=watch.Elapsed.TotalMilliseconds;
            WithKeys(h,desktop,child.pid,() => {
                Ctrl(h,0x23); // Ctrl+End
                var edits=new double[10];
                var undos=new double[10];
                for(int i=-1;i<edits.Length;i++) {
                    var edit=AwaitDirty(h,p,true,()=>Text(h," "));
                    var undo=AwaitDirty(h,p,false,()=>Ctrl(h,'Z'));
                    if(i>=0) { edits[i]=edit; undos[i]=undo; }
                }
                Array.Sort(edits);
                Array.Sort(undos);
                Console.WriteLine($"{filename} {new FileInfo(file).Length} B, startup {startup:F1} ms, edit median {(edits[4]+edits[5])/2:F1} ms max {edits[9]:F1} ms, undo median {(undos[4]+undos[5])/2:F1} ms max {undos[9]:F1} ms, peak working set {p.PeakWorkingSet64/1048576} MiB");
            });
            Post(h,0x10,0);
            if (!p.WaitForExit(5500) || !GetExitCodeProcess(child.process,out var status) || status!=0 || File.ReadAllText(file)!=source)
                throw new Exception("Benchmark shutdown or unchanged-file check failed");
        } finally {
            if (!p.HasExited) { p.Kill(true); p.WaitForExit(3000); }
            CloseHandle(child.process);
        }
    }
    static void Measure(string exe, string dir, IntPtr desktop, string name, string model) {
        CheckTyping(exe,dir,desktop,name,"small.ts","let i = 0;\n");
        if (File.Exists(model)) CheckTyping(exe,dir,desktop,name,"textModel.ts",File.ReadAllText(model));
        var lines=new StringBuilder();
        for(int i=0;i<65536;i++) lines.Append("function f").Append(i).Append("(n: number) { return n + 3; }\n");
        CheckTyping(exe,dir,desktop,name,"manyLines.ts",lines.ToString());
        CheckTyping(exe,dir,desktop,name,"longLine.txt",new string('x', 1024*1024));
        var mixed=new StringBuilder();
        for(int i=0;i<65536;i++) mixed.Append("a😀e\u0301世界\t");
        CheckTyping(exe,dir,desktop,name,"mixed.txt",mixed.ToString());
    }
    static void CheckChords(string exe, string dir, IntPtr desktop, string name) {
        var file = Path.Combine(dir,"keyboard.txt");
        var other = Path.Combine(dir,"also.txt");
        File.WriteAllText(file,"seed",new UTF8Encoding(false));
        File.WriteAllText(other,"other",new UTF8Encoding(false));
        var si = new Startup { size=Marshal.SizeOf<Startup>(), desktop=name };
        var args = new StringBuilder("\"" + exe + "\" --no-profile \"" + dir + "\" \"" + file + "\"");
        if (!CreateProcess(exe,args,IntPtr.Zero,IntPtr.Zero,false,0x08000000,IntPtr.Zero,dir,ref si,out var child))
            throw new Win32Exception();
        CloseHandle(child.thread);
        using var p = Process.GetProcessById((int)child.pid);
        try {
            IntPtr h = IntPtr.Zero;
            Until(() => (h = Find(desktop,child.pid)) != IntPtr.Zero && Title(h).Contains("keyboard.txt"), "keyboard startup",p,h);
            WaitForEditor(h,p);
            WithKeys(h,desktop,child.pid,() => {
                Ctrl(h,'A');
                Text(h,"pick pick");
                Until(() => Title(h).Contains("●"), "Ctrl+A, edit",p,h);
                Ctrl(h,'S');
                Until(() => File.ReadAllText(file) == "pick pick", "Ctrl+S",p,h);
                Key(h,0x24);
                Thread.Sleep(120);
                Ctrl(h,'D');
                Ctrl(h,'D');
                Text(h,"取");
                Until(() => Title(h).Contains("●"), "Ctrl+D multicursor",p,h);
                Ctrl(h,'Z');
                Until(() => !Title(h).Contains("●"), "Ctrl+Z restored original",p,h);
                Ctrl(h,'Z',true);
                Until(() => Title(h).Contains("●"), "Ctrl+Shift+Z redo",p,h);
                Ctrl(h,'S');
                Until(() => File.ReadAllText(file) == "取 取", "multicursor content",p,h);
                Ctrl(h,'P');
                Thread.Sleep(120);
                Text(h,"also.txt");
                Thread.Sleep(250);
                Key(h,0x0d);
                Until(() => Title(h).Contains("also.txt"), "Ctrl+P quick open",p,h);
                Ctrl(h,9);
                Until(() => Title(h).Contains("keyboard.txt"), "Ctrl+Tab release",p,h);
                Ctrl(h,'K');
                Ctrl(h,'W');
                Until(() => !Title(h).Contains(".txt"), "Ctrl+K Ctrl+W close all",p,h);
            });
            Post(h,0x10,0);
            if (!p.WaitForExit(5500) || !GetExitCodeProcess(child.process, out var status) || status!=0) throw new Exception("Keyboard test shutdown failed");
            Console.WriteLine("Passed native Ctrl+A/S/D/Z, Ctrl+Shift+Z, Ctrl+P, Ctrl+Tab release and Ctrl+K Ctrl+W.");
        } finally {
            if (!p.HasExited) { p.Kill(true); p.WaitForExit(3000); }
            CloseHandle(child.process);
        }
    }
    static void CheckRecovery(string exe, string dir, IntPtr desktop, string name) {
        string file = Path.Combine(dir, "recovery.md");
        File.WriteAllText(file,"original",new UTF8Encoding(false));
        string recovery = Path.Combine(Environment.GetEnvironmentVariable("BLOODEDIT_HOME"), "backups");
        for (int attempt=0;attempt<2;attempt++) {
            var si = new Startup {size=Marshal.SizeOf<Startup>(), desktop=name};
            var args = new StringBuilder("\"" + exe + "\" \"" + dir + "\" \"" + file + "\"");
            Child child;
            if (!CreateProcess(exe,args,IntPtr.Zero,IntPtr.Zero,false,0x08000000,IntPtr.Zero,dir,ref si,out child))
                throw new Win32Exception();
            CloseHandle(child.thread);
            using (var p = Process.GetProcessById((int)child.pid)) {
                try {
                    IntPtr h = IntPtr.Zero;
                    Until(() => (h = Find(desktop, child.pid)) != IntPtr.Zero, "recovery window", p, h);
                    Until(() => Title(h).Contains("recovery.md"), "recovery file", p, h);
                    WaitForEditor(h,p);
                    if (attempt==0) {
                        Text(h,"unsavedΩ");
                        Until(() => Title(h).Contains("●"), "unsaved draft", p, h);
                        Until(() => Directory.Exists(recovery) &&
                            Array.Exists(Directory.GetFiles(recovery,"unsaved-*.json"),
                              f => File.ReadAllText(f).Contains("unsaved")), "backup flush", p, h);
                        p.Kill(true);
                        if (!p.WaitForExit(3000)) throw new Exception("Recovery test child did not exit");
                        if (File.ReadAllText(file)!="original") throw new Exception("Recovery changed file on disk");
                    } else {
                        Until(() => Title(h).Contains("●"), "restored dirty marker", p, h);
                        Thread.Sleep(600);
                        Post(h,0x10,0);
                        Thread.Sleep(220);
                        Key(h,0x0d);
                        uint status;
                        if (!p.WaitForExit(5500) || !GetExitCodeProcess(child.process,out status) || status!=0)
                            throw new Exception("Recovery shutdown failed");
                        if (File.ReadAllText(file)!="unsavedΩoriginal") throw new Exception("Restored text is incomplete");
                        if (Directory.GetFiles(recovery,"unsaved-*.json").Length!=0)
                            throw new Exception("Backup survived save");
                    }
                } finally {
                    if (!p.HasExited) { p.Kill(true); p.WaitForExit(3000); }
                    CloseHandle(child.process);
                }
            }
        }
        Console.WriteLine("Passed crash recovery, exact unsaved Unicode content and backup removal after save.");
    }
    static void CheckProfiles(string exe, string dir, IntPtr desktop, string name) {
        var si = new Startup {size=Marshal.SizeOf<Startup>(), desktop=name};
        var args = new StringBuilder("\"" + exe + "\" --profile \"First Profile\" \"" + dir + "\"");
        Child child;
        if (!CreateProcess(exe,args,IntPtr.Zero,IntPtr.Zero,false,0x08000000,IntPtr.Zero,dir,ref si,out child))
            throw new Win32Exception();
        CloseHandle(child.thread);
        using (var p = Process.GetProcessById((int)child.pid)) {
            try {
                IntPtr h = IntPtr.Zero;
                Until(() => (h = Find(desktop, child.pid)) != IntPtr.Zero, "profile window", p, h);
                Until(() => Title(h).Contains("First Profile"), "named profile argument", p, h);
                WaitForEditor(h,p);
                Key(h,0x70);
                Thread.Sleep(160);
                Text(h,"Profiles: New Profile");
                Thread.Sleep(150);
                Key(h,0x0d);
                Thread.Sleep(180);
                Text(h,"Focus Ω");
                Thread.Sleep(160);
                Key(h,0x0d);
                IntPtr next = IntPtr.Zero;
                Until(() => (next = Find(desktop, 0, child.pid)) != IntPtr.Zero, "profile created its own window", p, h);
                uint other;
                GetWindowThreadProcessId(next,out other);
                using (var second = Process.GetProcessById((int)other)) {
                    Until(() => Title(next).Contains("Focus Ω") && Title(next).Contains(Path.GetFileName(dir)),
                        "profile name and workspace transferred", second, next);
                    WaitForEditor(next,second);
                    var secondHandle = second.Handle;
                    Post(next,0x10,0);
                    if (!second.WaitForExit(5500) || !GetExitCodeProcess(secondHandle,out uint exit) || exit!=0)
                        throw new Exception("New profile shutdown failed");
                }
                Post(h,0x10,0);
                if (!p.WaitForExit(5500) || !GetExitCodeProcess(child.process,out uint first) || first!=0) throw new Exception("Initial profile shutdown failed");
                var profiles = Path.Combine(Environment.GetEnvironmentVariable("BLOODEDIT_HOME"), "profiles");
                foreach (var profile in new[]{"First Profile","Focus Ω"}) {
                    string state = Path.Combine(profiles,profile,"state.json");
                    if (!File.Exists(state) || !File.ReadAllText(state).Contains(Path.GetFileName(dir)))
                        throw new Exception("Profile did not save its own state");
                }
            } finally {
                if (!p.HasExited) { p.Kill(true); p.WaitForExit(3000); }
                CloseHandle(child.process);
            }
        }
        Console.WriteLine("Passed named profiles, F1 creation, independent windows, workspace handoff and isolated saved settings.");
    }
    [DllImport("user32.dll",SetLastError=true)] public static extern bool PrintWindow(IntPtr window,IntPtr hdc,uint flags);
    [StructLayout(LayoutKind.Sequential)] public struct Area { public int x,y,w,h; }
    [DllImport("user32.dll",SetLastError=true)] public static extern bool GetClientRect(IntPtr h,out Area r);
    static void GrabDebugger(IntPtr h, IntPtr desktop, uint process, Action<IntPtr,string> capture) {
        Key(h,0x78); // F9
        Thread.Sleep(210);
        WithKeys(h,desktop,process,()=>Ctrl(h,'D',true));
        Thread.Sleep(550);
        capture(h,"debug-ready");
        Key(h,0x74); // F5
        Thread.Sleep(410);
        capture(h,"debug-confirm");
        Key(h,0x0d);
        Thread.Sleep(2150);
        capture(h,"debug-paused");
        WithKeys(h,desktop,process,()=>Ctrl(h,'Y',true));
        Thread.Sleep(320);
        Text(h,"sum * factor");
        Key(h,0x0d);
        Thread.Sleep(900);
        capture(h,"debug-eval");
        Click(h,GetDpiForWindow(h)/96.0,80,217);
        Thread.Sleep(610);
        capture(h,"debug-expanded");
        Key(h,0x79); // F10
        Thread.Sleep(950);
        capture(h,"debug-step");
        Key(h,0x74); // F5
        Thread.Sleep(1620);
        capture(h,"debug-exit");
    }
    static void GrabEditing(IntPtr h,IntPtr desktop,uint process,Process p, string dir, Action<IntPtr,string> capture) {
        double dpi=GetDpiForWindow(h)/96.0;
        int Point(int x,int y) { return Pack((int)(x*dpi),(int)(y*dpi)); }
        void Shortcut(uint key,bool shift=false) { WithKeys(h,desktop,process,()=>Ctrl(h,key,shift)); Thread.Sleep(210); }
        Click(h,dpi,519,270);
        Thread.Sleep(180);
        Shortcut('D');
        capture(h,"selection-drag");
        Post(h,0x201,1,Point(519,270));
        Thread.Sleep(150);
        Post(h,0x200,1,Point(421,289));
        Thread.Sleep(290);
        capture(h,"selection-moving");
        Post(h,0x202,0,Point(421,289));
        Until(()=>Title(h).Contains("●"),"selection drop",p,h);
        Post(h,0x200,0,Point(945,588));
        Thread.Sleep(390);
        capture(h,"selection-moved");
        Shortcut('Z');
        Until(()=>!Title(h).Contains("●"),"drop undo",p,h);
        Click(h,dpi,510,100);
        Thread.Sleep(195);
        Shortcut('H',true);
        Shortcut('A');
        Text(h,"Note");
        Thread.Sleep(800);
        Key(h,0x09);
        Thread.Sleep(155);
        Text(h,"Card");
        Thread.Sleep(480);
        Key(h,0x0d);
        Thread.Sleep(440);
        capture(h,"workspace-replace-confirm");
        Key(h,0x0d);
        Until(()=>Title(h).Contains("●"),"apply replacements",p,h);
        Thread.Sleep(440);
        Key(h,0x70);
        Thread.Sleep(170);
        Text(h,"Undo Across Files");
        Thread.Sleep(220);
        Key(h,0x0d);
        Thread.Sleep(350);
        capture(h,"workspace-undo-choice");
        Key(h,0x1b);
        Thread.Sleep(190);
        Shortcut('Z');
        Until(()=>!Title(h).Contains("●"),"undo replacements",p,h);
        Thread.Sleep(460);
        capture(h,"workspace-replace-undo");
        Shortcut('Y');
        Until(()=>Title(h).Contains("●"),"redo replacements",p,h);
        Key(h,0x70);
        Thread.Sleep(195);
        Text(h,"File: Save All");
        Thread.Sleep(210);
        Key(h,0x0d);
        string[] paths = { "README.md", "package.json", "src/outline.ts", "src/types.ts" };
        try {
            Until(()=>Array.TrueForAll(paths,path=>File.ReadAllText(Path.Combine(dir,path)).Contains("Card")),
                  "save all four buffers after grouped redo",p,h);
        } catch {
            if (!p.HasExited) capture(h,"workspace-save-all-failure");
            throw;
        }
    }
    static void GrabVsix(IntPtr h, string file, Process p, Action<IntPtr,string> capture) {
        string target = Path.Combine(Environment.GetEnvironmentVariable("BLOODEDIT_HOME"), "vsix", "ext-samples.slate");
        DropFiles(h,file);
        Thread.Sleep(520);
        capture(h,"vsix-confirm");
        Key(h,0x1b);
        Thread.Sleep(230);
        if(Directory.Exists(target)) throw new Exception("Cancelling VSIX review installed files");
        DropFiles(h,file);
        Thread.Sleep(420);
        Key(h,0x0d);
        Until(()=>File.Exists(Path.Combine(target,"package.json")),"install VSIX",p,h);
        Thread.Sleep(650);
        var parts=Directory.GetFiles(target,"*",SearchOption.AllDirectories);
        if(parts.Length!=4 || Array.Exists(parts,part=>!part.EndsWith(".json")) ||
            File.ReadAllText(Path.Combine(target,"package.json")).Contains("never-load"))
            throw new Exception("Unexpected extension content on disk");
        capture(h,"vsix-installed");
    }
    static void GrabMerge(IntPtr h, IntPtr desktop, uint process, Process p, string file, Action<IntPtr,string> capture) {
        double dpi=GetDpiForWindow(h)/96.0;
        void SelectAt(int x,int y) { Click(h,dpi,x,y); Thread.Sleep(340); }
        var original=File.ReadAllText(file);
        if (!original.Contains("<<<<<<< HEAD")) throw new Exception("Missing merge fixture");
        capture(h,"merge-conflicts");
        SelectAt(1090,729);
        capture(h,"merge-editor");
        SelectAt(465,225);
        capture(h,"merge-incoming");
        SelectAt(925,225);
        capture(h,"merge-both");
        WithKeys(h,desktop,process,()=>Ctrl(h,'Z'));
        Thread.Sleep(270);
        SelectAt(1164,363);
        capture(h,"merge-next");
        SelectAt(925,273);
        capture(h,"merge-resolved");
        SelectAt(1193,728);
        capture(h,"merge-confirm");
        Key(h,0x1b);
        Thread.Sleep(220);
        if (File.ReadAllText(file)!=original) throw new Exception("Merge wrote before confirmation");
        SelectAt(1193,728);
        Key(h,0x0d);
        Until(()=>File.ReadAllText(file)!=original,"saving merge result",p,h);
        Thread.Sleep(620);
        capture(h,"merge-complete");
        var result=File.ReadAllText(file);
        if (!result.Contains("'Unsorted'") || !result.Contains("a.updated - b.updated") ||
            result.Contains("'Other'") || result.Contains("localeCompare") ||
            result.Contains("<<<<<<<") || result.Contains("=======") || result.Contains(">>>>>>>"))
            throw new Exception("Merge saved unexpected choices");
    }

    static void GrabTimeline(IntPtr h, IntPtr desktop, uint process, Process p, string file, Action<IntPtr,string> capture) {
        double dpi=GetDpiForWindow(h)/96.0;
        int Point(int x,int y) { return Pack((int)(x*dpi),(int)(y*dpi)); }
        void Shortcut(uint key) { WithKeys(h,desktop,process,()=>Ctrl(h,key)); Thread.Sleep(210); }
        void Command(string name) {
            Key(h,0x70);
            Thread.Sleep(180);
            Text(h,name);
            Thread.Sleep(290);
            Key(h,0x0d);
            Thread.Sleep(390);
        }
        string history = Path.Combine(Environment.GetEnvironmentVariable("BLOODEDIT_HOME"), "History");
        int Count() => Directory.Exists(history) ? Directory.GetFiles(history,"*.snapshot",SearchOption.AllDirectories).Length : 0;
        Shortcut(0x23); // Ctrl+End
        int count=0;
        foreach (var label in new[]{"// Version one","// Version two"}) {
            Text(h,label);
            Thread.Sleep(200);
            Key(h,0x0d);
            Until(()=>Title(h).Contains("●"),"typing a new version",p,h);
            Thread.Sleep(140);
            Shortcut('S');
            count++;
            Until(()=>!Title(h).Contains("●") && Count()==count && File.ReadAllText(file).Contains(label),"saving a local version",p,h);
        }
        Command("Local History: Create Entry");
        Text(h,"Before cleanup");
        Thread.Sleep(260);
        Key(h,0x0d);
        Until(()=>Count()==3,"named snapshot",p,h);
        Thread.Sleep(180);
        Shortcut(0x24); // Ctrl+Home
        Click(h,dpi,130,754);
        Thread.Sleep(760);
        capture(h,"timeline");
        int last=Point(197,702);
        Post(h,0x200,0,last);
        Post(h,0x204,2,last);
        Post(h,0x205,0,last);
        Thread.Sleep(410);
        capture(h,"timeline-menu");
        Key(h,0x1b);
        Thread.Sleep(160);
        Click(h,dpi,197,702);
        Thread.Sleep(660);
        capture(h,"timeline-compare");
        Shortcut('W');
        Command("Local History: Find Entry to Restore");
        capture(h,"history-files");
        Key(h,0x0d);
        Thread.Sleep(380);
        capture(h,"history-entries");
        Key(h,0x28); Key(h,0x28);
        Thread.Sleep(220);
        Key(h,0x0d);
        Thread.Sleep(570);
        Command("Local History: Restore Contents");
        capture(h,"history-restore");
        Key(h,0x0d);
        Until(()=>Title(h).Contains("●"),"restore into the live editor",p,h);
        Thread.Sleep(320);
        if (!File.ReadAllText(file).Contains("// Version two")) throw new Exception("Restore wrote the file before Save");
        Shortcut('Z');
        Until(()=>!Title(h).Contains("●"),"undo local history restore",p,h);
        Shortcut('Y');
        Until(()=>Title(h).Contains("●"),"redo local history restore",p,h);
        Shortcut('S');
        Until(()=>!Title(h).Contains("●") && !File.ReadAllText(file).Contains("// Version two"),"save restored text",p,h);
        if (!File.ReadAllText(file).Contains("// Version one")) throw new Exception("Unexpected local history selection");
    }
    static void GrabResources(IntPtr h, IntPtr desktop, uint process, Process p, string dir, Action<IntPtr,string> capture) {
        double dpi=GetDpiForWindow(h)/96.0;
        void Shortcut(uint key) { WithKeys(h,desktop,process,()=>Ctrl(h,key)); Thread.Sleep(210); }
        void Language() { Shortcut('K'); Text(h,"m"); Thread.Sleep(300); }
        void SelectAt(int x,int y) { Click(h,dpi,x,y); Thread.Sleep(260); }
        void Submit(string text) { Text(h,text); Thread.Sleep(350); Key(h,0x0d); Thread.Sleep(400); }
        var config=Path.Combine(dir,".vscode","settings.json");
        var profile=Path.Combine(Environment.GetEnvironmentVariable("BLOODEDIT_HOME"),"settings.json");
        var before=File.ReadAllText(config);
        Language();
        capture(h,"resource-picker");
        SelectAt(480,101); // Language based settings
        capture(h,"resource-filter");
        Shortcut('A');
        Text(h,"@lang:typescript @id:editor.fontSize");
        Thread.Sleep(530);
        capture(h,"resource-font-setting");
        SelectAt(434,294);
        Submit("18");
        Until(()=>File.Exists(profile) && File.ReadAllText(profile).Contains("\"editor.fontSize\": 18"),"language-specific user setting",p,h);
        if (!File.ReadAllText(profile).Contains("\"[typescript]\"") || before!=File.ReadAllText(config))
            throw new Exception("Language option was written to the wrong scope");
        Key(h,0x1b);
        Thread.Sleep(620);
        capture(h,"resource-font");
        Shortcut('P');
        Submit("report.view");
        Until(()=>Title(h).Contains("report.view"),"opening file with association",p,h);
        Language();
        capture(h,"resource-choose-association");
        SelectAt(470,79);
        Submit("ruby");
        Until(()=>File.ReadAllText(config).Contains("\"*.view\": \"ruby\""),"persisted language association",p,h);
        Thread.Sleep(340);
        capture(h,"resource-reassigned");
        if (File.ReadAllText(profile).Contains("*.view") || Title(h).Contains("●"))
            throw new Exception("Association affected profile or file contents");
    }

    static void GrabShortcuts(IntPtr h, IntPtr desktop, uint process, Process p, string file, Action<IntPtr,string> capture) {
        double dpi=GetDpiForWindow(h)/96.0;
        int Point(int x,int y) { return Pack((int)(x*dpi),(int)(y*dpi)); }
        void Shortcut(uint key, bool shift=false) { WithKeys(h,desktop,process,()=>Ctrl(h,key,shift)); Thread.Sleep(210); }
        void Snap(string name) { Thread.Sleep(310); capture(h,"shortcut-"+name); }
        void Row() { Click(h,dpi,301,223); Thread.Sleep(160); }
        const int Escape=0x1b, Enter=0x0d;
        Shortcut('K'); Shortcut('S');
        Text(h,"@command:editor.action.commentLine");
        Thread.Sleep(430);
        Snap("command");
        int first=Point(301,223);
        Post(h,0x200,0,first); Post(h,0x204,2,first); Post(h,0x205,0,first);
        Snap("menu");
        Key(h,Escape);
        Thread.Sleep(160);
        Row();
        Key(h,Enter);
        Snap("change");
        Shortcut('F',true);
        Snap("conflict");
        Key(h,Escape);
        Thread.Sleep(160);
        Row();
        Shortcut('K'); Shortcut('E');
        Snap("when");
        Shortcut('A');
        Text(h,"editorTextFocus && editorLangId == typescript");
        Snap("when-input");
        Key(h,Enter);
        Post(h,0x200,0,Point(98,422));
        Snap("user");
        Row();
        Shortcut('K'); Shortcut('A');
        Shortcut('9',true);
        Snap("add");
        Key(h,Enter);
        Post(h,0x200,0,Point(98,422));
        Snap("two");
        Key(h,Escape);
        Thread.Sleep(290);
        Shortcut('9',true);
        Until(()=>Title(h).Contains("●"),"new TypeScript-only shortcut",p,h);
        Shortcut('S');
        Until(()=>!Title(h).Contains("●") && File.ReadAllText(file).StartsWith("// import type"),"comment from user binding",p,h);
        Shortcut('Z');
        Shortcut('S');
        Until(()=>!Title(h).Contains("●") && File.ReadAllText(file).StartsWith("import type"),"undo user binding edit",p,h);
    }
    static void CheckProviders(IntPtr h, IntPtr desktop, Process p, uint process, string root) {
        void Jump(string source, string target, int line) {
            var path = Path.Combine(root, source);
            if (!Title(h).Contains(source)) {
                DropFiles(h, path);
                Until(()=>Title(h).Contains(source),"open " + source,p,h);
            }
            var column = File.ReadAllLines(path)[line-1].IndexOf("answer",StringComparison.Ordinal) + 3;
            if (column < 3) throw new Exception("Missing fixture symbol in " + source);
            WithKeys(h,desktop,process,()=>Ctrl(h,'G'));
            Thread.Sleep(180);
            Text(h,line + ":" + column);
            Thread.Sleep(200);
            Key(h,0x0d);
            Thread.Sleep(160);
            var timer = Stopwatch.StartNew();
            Key(h,0x7b);
            Until(()=>Title(h).Contains(target),"F12 from " + source + " to " + target,p,h,65000);
            if (Title(h).Contains("●")) throw new Exception("Reading changed " + target);
            Console.WriteLine("Passed F12 from {0} to {1} in {2}ms",source,target,timer.ElapsedMilliseconds);
            WithKeys(h,desktop,process,()=>{
                var state = new byte[256];
                try {
                    state[0x12] = state[0xa4] = 128;
                    if(!SetKeyboardState(state))throw new Win32Exception();
                    Press(h,0x12,false);
                    Press(h,0x25,false);
                    Press(h,0x25,true);
                } finally {
                    if(!SetKeyboardState(new byte[256]))throw new Win32Exception();
                    Press(h,0x12,true);
                }
            });
            Until(()=>Title(h).Contains(source),"Alt+Left to " + source,p,h);
            if (Title(h).Contains("●")) throw new Exception("Reading changed " + source);
        }
        Jump("outline.ts","types.ts",2);
        Jump("read.js","values.js",2);
        Jump("read.py","source.py",3);
        Jump("main.blood","types.blood",3);
        Jump("lib.rs","source.rs",2);
        // Return to the first language after all four processes are warm.
        Jump("outline.ts","types.ts",2);
    }
    static void GrabReading(IntPtr h, IntPtr desktop, Process p, uint process, string root, Action<IntPtr,string> capture) {
        double dpi = GetDpiForWindow(h)/96.0;
        var trust = Path.Combine(Environment.GetEnvironmentVariable("BLOODEDIT_HOME"),"workspace-trust.json");
        bool Decision(string list) {
            if (!File.Exists(trust)) return false;
            using var json = System.Text.Json.JsonDocument.Parse(File.ReadAllText(trust));
            return json.RootElement.TryGetProperty(list,out var entries) && entries.GetArrayLength()==1 &&
                String.Equals(Path.GetFullPath(entries[0].GetString()),root,StringComparison.OrdinalIgnoreCase);
        }
        capture(h,"reading-trust");
        Key(h,0x0d); // Restricted is the default.
        Until(()=>Decision("restrictedFolders"),"declined trust",p,h);
        Thread.Sleep(520);
        capture(h,"reading-restricted");
        Click(h,dpi,85,787);
        Thread.Sleep(400);
        Key(h,0x09);
        Thread.Sleep(300);
        Key(h,0x0d);
        Until(()=>Decision("trustedFolders"),"accepted trust",p,h);
        Thread.Sleep(320);
        capture(h,"reading-startup");
        Thread.Sleep(6000);
        Click(h,dpi,1156,788);
        Thread.Sleep(420);
        capture(h,"reading-status");
        Key(h,0x1b);
        Thread.Sleep(300);
        Click(h,dpi,563,249);
        Thread.Sleep(260);
        WithKeys(h,desktop,process,()=>{ Ctrl(h,'K'); Ctrl(h,'I'); });
        Thread.Sleep(580);
        capture(h,"reading-hover");
        Key(h,0x1b);
        Thread.Sleep(270);
        WithKeys(h,desktop,process,()=>Ctrl(h,'T'));
        Thread.Sleep(300);
        Text(h,"outline");
        Thread.Sleep(760);
        capture(h,"reading-symbols");
        Key(h,0x1b);
        Thread.Sleep(250);
        // Only the loop-local binding of "items" should be highlighted.
        Click(h,dpi,552,361);
        Thread.Sleep(810);
        capture(h,"reading-highlights");
        Key(h,0x76);
        Thread.Sleep(510);
        capture(h,"reading-next");
        WithKeys(h,desktop,process,()=>ShiftKey(h,0x76));
        Thread.Sleep(300);
        // F12 on "archived" navigates via its inferred type to types.ts.
        Click(h,dpi,577,327);
        Thread.Sleep(220);
        Key(h,0x7b);
        Until(()=>Title(h).Contains("types.ts"),"F12 across TypeScript files",p,h);
        Thread.Sleep(470);
        capture(h,"reading-definition");
        Click(h,dpi,528,99);
        Thread.Sleep(260);
        WithKeys(h,desktop,process,()=>ShiftKey(h,0x7b));
        Thread.Sleep(1400);
        capture(h,"reading-references");
        Key(h,0x1b);
        if (Title(h).Contains("●")) throw new Exception("Reading changed source files");
        Console.WriteLine("Passed folder trust, automatic startup, F12 across files and reading without editing.");
    }
    static void GrabDiagnostics(IntPtr h, IntPtr desktop, uint process, Action<IntPtr,string> capture) {
        StartServer(h);
        void Snap(string name) { Thread.Sleep(520); capture(h,name); }
        Snap("diagnostics");
        Key(h,0x77);
        Snap("problem-first");
        Key(h,0x77);
        Snap("problem-next");
        WithKeys(h,desktop,process,()=>{
            var state=new byte[256];
            try {
                state[0x10]=state[0xa0]=128;
                if(!SetKeyboardState(state))throw new Win32Exception();
                Press(h,0x10,false);
                Press(h,0x77,false);
                Press(h,0x77,true);
            } finally {
                if(!SetKeyboardState(new byte[256]))throw new Win32Exception();
                Press(h,0x10,true);
            }
        });
        Snap("problem-previous");
        Key(h,0x1b);
        Thread.Sleep(300);
        double dpi = GetDpiForWindow(h)/96.0;
        Post(h,0x201,1,Pack((int)(822*dpi),(int)(52*dpi)));
        Post(h,0x200,1,Pack((int)(597*dpi),(int)(328*dpi)));
        Thread.Sleep(650);
        Snap("problem-hover");
        Post(h,0x202,0,Pack((int)(597*dpi),(int)(328*dpi)));
        Post(h,0x200,0,Pack((int)(90*dpi),(int)(610*dpi)));
        Thread.Sleep(350);
        Key(h,0x1b);
        WithKeys(h,desktop,process,()=>Ctrl(h,0xbe));
        Thread.Sleep(450);
        Snap("problem-fix");
        Key(h,0x1b);
        Thread.Sleep(230);
        WithKeys(h,desktop,process,()=>Ctrl(h,'M',true));
        Snap("problem-panel");
        if (Title(h).Contains("●")) throw new Exception("Problem navigation edited the file");
    }
    static void GrabFolding(IntPtr h, IntPtr desktop, uint process, Action<IntPtr,string> capture) {
        StartServer(h);
        void Shortcut(uint vk, bool shift=false) { WithKeys(h,desktop,process,()=>Ctrl(h,vk,shift)); Thread.Sleep(260); }
        void Chord(uint vk) { Shortcut('K'); Shortcut(vk); }
        void Go(int line) { Shortcut('G'); Text(h,line.ToString()); Thread.Sleep(260); Key(h,0x0d); Thread.Sleep(310); }
        void Snap(string name) { Thread.Sleep(160); capture(h,"fold-"+name); }
        Snap("gutter");
        Chord('0');
        Snap("all");
        Chord('J');
        Go(14);
        Shortcut(0xdb,true);
        Snap("inside");
        Shortcut(0xdb,true);
        Snap("parent");
        Shortcut(0xdd,true);
        Snap("children");
        Chord('J');
        Go(1);
        Chord('2');
        Snap("level");
        Chord('J');
        Go(12);
        WithKeys(h,desktop,process,()=>{
            var state=new byte[256];
            try {
                state[0x10]=state[0xa0]=128;
                if(!SetKeyboardState(state))throw new Win32Exception();
                Press(h,0x10,false);
                for(int n=0;n<3;n++) { Press(h,0x28,false); Press(h,0x28,true); }
            } finally {
                if(!SetKeyboardState(new byte[256]))throw new Win32Exception();
                Press(h,0x10,true);
            }
        });
        Thread.Sleep(280);
        Chord(0xbc);
        Snap("selection");
        if (Title(h).Contains("●")) throw new Exception("Folding unexpectedly edited the file");
    }
    static void StartServer(IntPtr h) {
        Key(h,0x70);
        Thread.Sleep(210);
        Text(h,"Language Server: Start for Current File");
        Thread.Sleep(240);
        Key(h,0x0d);
        Thread.Sleep(6200);
        Key(h,0x1b);
        Thread.Sleep(430);
    }
    static void GrabHints(IntPtr h, Action<IntPtr,string> capture, bool lenses) {
        StartServer(h);
        if (!lenses) { capture(h,"inlay-hints"); return; }
        capture(h,"code-lens");
        double dpi = GetDpiForWindow(h)/96.0;
        // The real pointer remains on the user's desktop. Keep the synthetic
        // gesture captured so a WM_MOUSELEAVE cannot clear the highlight.
        Post(h,0x201,1,Pack((int)(822*dpi),(int)(52*dpi)));
        Post(h,0x200,1,Pack((int)(448*dpi),(int)(136*dpi)));
        Thread.Sleep(260);
        capture(h,"code-lens-hover");
        Post(h,0x202,0,Pack((int)(448*dpi),(int)(136*dpi)));
        Thread.Sleep(150);
        Click(h,dpi,448,136);
        Thread.Sleep(690);
        capture(h,"code-lens-peek");
    }
    public static void Grab(string exe,string dir,string file,string mode,string vsix,Action<IntPtr,string> capture) {
        bool debug=mode=="debug";
        bool profile=mode=="providers" || mode=="reading" || mode=="vsix" || mode=="hints" || mode=="lenses" || mode=="diagnostics" || mode=="folding" || mode=="timeline" || mode=="shortcuts" || mode=="resources";
        string name = "BloodeditGrab_" + Guid.NewGuid().ToString("N");
        IntPtr desktop = CreateDesktop(name, IntPtr.Zero, IntPtr.Zero, 0, 0x01ff, IntPtr.Zero);
        if(desktop==IntPtr.Zero) throw new Win32Exception();
        var context = SetThreadDpiAwarenessContext(new IntPtr(-4));
        try {
            var si = new Startup { size=Marshal.SizeOf<Startup>(), desktop=name };
            var args = new StringBuilder("\"" + exe + "\" --size 1280x800 " + (profile?"":"--no-profile ") + "\"" + dir + "\" \"" + file + "\"");
            if (debug) args.Append(" -g \"" + Path.Combine(dir, "src", "totals.js") + ":5:1\"");
            if (!CreateProcess(exe,args,IntPtr.Zero,IntPtr.Zero,false,0x08000000,IntPtr.Zero,dir,ref si,out var child))throw new Win32Exception();
            CloseHandle(child.thread);
            using var p = Process.GetProcessById((int)child.pid);
            try {
                IntPtr h=IntPtr.Zero;
                Until(() => (h = Find(desktop,child.pid)) != IntPtr.Zero && Title(h).Contains(debug ? "totals.js" : "outline.ts"), "startup",p,h);
                WaitForEditor(h,p);
                Thread.Sleep(660);
                if (mode=="providers") { CheckProviders(h,desktop,p,child.pid,dir); }
                else if (mode=="reading") { GrabReading(h,desktop,p,child.pid,dir,capture); }
                else if (mode=="resources") { GrabResources(h,desktop,child.pid,p,dir,capture); }
                else if (mode=="merge") { GrabMerge(h,desktop,child.pid,p,file,capture); }
                else if (mode=="shortcuts") { GrabShortcuts(h,desktop,child.pid,p,file,capture); }
                else if (mode=="timeline") { GrabTimeline(h,desktop,child.pid,p,file,capture); }
                else if (mode=="diagnostics") { GrabDiagnostics(h,desktop,child.pid,capture); }
                else if (mode=="folding") { GrabFolding(h,desktop,child.pid,capture); }
                else if (mode=="hints" || mode=="lenses") { GrabHints(h,capture,mode=="lenses"); }
                else if (mode=="editing") { GrabEditing(h,desktop,child.pid,p,dir,capture); }
                else if (vsix!="") { GrabVsix(h,vsix,p,capture); }
                else if (debug) { GrabDebugger(h,desktop,child.pid,capture); }
                else {
                capture(h,"editor");
                WithKeys(h,desktop,child.pid,()=>Ctrl(h,'P',true));
                Thread.Sleep(440);
                capture(h,"commands");
                Key(h,0x1b);
                Thread.Sleep(180);
                WithKeys(h,desktop,child.pid,()=>Ctrl(h,'F'));
                Thread.Sleep(180);
                Text(h,"note");
                Thread.Sleep(440);
                capture(h,"find");
                Key(h,0x1b);
                Thread.Sleep(180);
                WithKeys(h,desktop,child.pid,()=>Ctrl(h,'F',true));
                Thread.Sleep(220);
                WithKeys(h,desktop,child.pid,()=>Ctrl(h,'A'));
                Text(h,"note");
                Thread.Sleep(730);
                capture(h,"search");
                }
                Post(h,0x10,0);
                if (!p.WaitForExit(5500) || !GetExitCodeProcess(child.process,out var status) || status!=0)
                    throw new Exception("The capture window did not close cleanly");
            } finally {
                if(!p.HasExited) { p.Kill(true); p.WaitForExit(3000); }
                CloseHandle(child.process);
            }
        }finally{
            SetThreadDpiAwarenessContext(context);
            CloseDesktop(desktop);
        }
    }
    public static void Check(string exe, string dir, bool measure, string model) {
        string name = "BloodeditTest_" + Guid.NewGuid().ToString("N");
        IntPtr desktop = CreateDesktop(name, IntPtr.Zero, IntPtr.Zero, 0, 0x01ff, IntPtr.Zero);
        if (desktop == IntPtr.Zero) throw new Win32Exception();
        var context = SetThreadDpiAwarenessContext(new IntPtr(-4));
        try {
            if (measure) { Measure(exe,dir,desktop,name,model); return; }
            var si = new Startup { size=Marshal.SizeOf<Startup>(), desktop=name };
            var file = Path.Combine(dir,"scratch.txt");
            File.WriteAllText(file,"seed",new UTF8Encoding(false));
            var args = new StringBuilder("\"" + exe + "\" \"" + dir + "\" \"" + file + "\"");
            Child child;
            if (!CreateProcess(exe,args,IntPtr.Zero,IntPtr.Zero,false,0x08000000,IntPtr.Zero,dir,ref si,out child))
                throw new Win32Exception();
            CloseHandle(child.thread);
            using(var p = Process.GetProcessById((int)child.pid)) {
                try {
                    IntPtr h = IntPtr.Zero;
                    Until(() => (h = Find(desktop, child.pid)) != IntPtr.Zero, "startup", p, h);
                    Until(() => Title(h).Contains("scratch.txt"), "file title", p, h);
                    WaitForEditor(h,p);
                    double dpi = GetDpiForWindow(h)/96.0;
                    var pt = new Point { x=(int)(43*dpi), y=(int)(17*dpi) };
                    ClientToScreen(h, ref pt);
                    IntPtr hit;
                    SendMessageTimeout(h,0x84,IntPtr.Zero,(IntPtr)Pack(pt.x,pt.y),2,2000,out hit);
                    if (hit.ToInt32() != 1) throw new Exception("File menu hit test was " + hit + " instead of HTCLIENT");
                    var extra = Path.Combine(dir,"drop Ελληνικά.md");
                    File.WriteAllText(extra,"# Test");
                    DropFiles(h, extra);
                    Until(() => Title(h).Contains("drop Ελληνικά.md"), "WM_DROPFILES Unicode path", p, h);
                    DropFiles(h, extra, file);
                    Until(() => Title(h).Contains("scratch.txt"), "WM_DROPFILES multiple paths", p, h);
                    Text(h, "abc");
                    Until(() => Title(h).Contains("●"), "initial keyboard focus and dirty marker", p, h);
                    Post(h, 0x10, 0);
                    Thread.Sleep(250);
                    if (p.HasExited || File.ReadAllText(file)!="seed") throw new Exception("Closing dirty editor lost changes");
                    Key(h,0x1b);
                    Thread.Sleep(100);
                    Key(h,0x70);
                    Thread.Sleep(120);
                    Text(h, "File: Save");
                    Thread.Sleep(180);
                    Key(h,0x0d);
                    Until(() => File.ReadAllText(file) == "abcseed", "save through F1", p, h);
                    Key(h,0x71);
                    Thread.Sleep(150);
                    Text(h, "renamed");
                    Thread.Sleep(100);
                    Key(h,0x0d);
                    Until(() => Title(h).Contains("●"), "F2 rename in editor", p, h);
                    Post(h, 0x200, 0, Pack((int)(26*dpi), (int)(95*dpi)));
                    Thread.Sleep(680);
                    Click(h,dpi,423,99);
                    Thread.Sleep(100);
                    Text(h, "Ω");
                    Until(() => Title(h).Contains("●"), "pointer caret and Unicode", p, h);
                    Post(h,0x10,0);
                    Thread.Sleep(150);
                    Key(h,0x0d);
                    uint status;
                    if (!p.WaitForExit(5500) || !GetExitCodeProcess(child.process, out status) || status!=0) throw new Exception("Clean shutdown failed");
                    if (File.ReadAllText(file)!="Ωrenamed") throw new Exception("Unexpected saved text: " + File.ReadAllText(file));
                    Console.WriteLine("Passed native Win32 startup, caption hit, file drops, focus, editing, close cancellation, palette save, F2, delayed hover, Unicode and shutdown.");
                } finally {
                    if (!p.HasExited) { p.Kill(true); p.WaitForExit(3000); }
                    CloseHandle(child.process);
                }
            }
            CheckChords(exe,dir,desktop,name);
            CheckRecovery(exe,dir,desktop,name);
            CheckProfiles(exe,dir,desktop,name);
        } finally {
            SetThreadDpiAwarenessContext(context);
            CloseDesktop(desktop);
        }
    }
}
'@
$dir = [IO.Directory]::CreateTempSubdirectory('bloodedit-smoke-').FullName
$previous = $env:BLOODEDIT_HOME
try {
    $env:BLOODEDIT_HOME = Join-Path $dir 'profile'
    if ($CheckProviders) {
        if (!$LanguageProfile) { throw 'Specify a trusted -LanguageProfile with all five providers configured.' }
        $null = [IO.Directory]::CreateDirectory($env:BLOODEDIT_HOME)
        Copy-Item -LiteralPath (Join-Path $LanguageProfile 'language-servers.json') -Destination $env:BLOODEDIT_HOME
        $samples = [IO.Directory]::CreateDirectory((Join-Path $dir 'reading')).FullName
        $files = @{
            'outline.ts'="import { answer } from './types';`nexport const result = answer();`n"
            'types.ts'="export function answer(): number { return 42; }`n"
            'read.js'="import { answer } from './values.js';`nexport const result = answer();`n"
            'values.js'="export function answer() { return 42; }`n"
            'tsconfig.json'='{"compilerOptions":{"target":"ES2022","allowJs":true},"include":["*"]}'
            'read.py'="from source import answer`n`nresult = answer()`n"
            'source.py'="def answer() -> int:`n    return 42`n"
            'package.blood'='Package { name: "sample", src: "." }'
            'main.blood'="namespace sample`n`npub fn result() -> u64 { answer() }`n"
            'types.blood'="namespace sample`n`npub fn answer() -> u64 { 42 }`n"
            'Cargo.toml'="[package]`nname='sample'`nversion='0.1.0'`nedition='2021'`n[lib]`npath='lib.rs'`n"
            'lib.rs'="mod source;`npub fn result() -> u64 { source::answer() }`n"
            'source.rs'="pub fn answer() -> u64 { 42 }`n"
        }
        foreach ($name in $files.Keys) { [IO.File]::WriteAllText((Join-Path $samples $name),$files[$name]) }
        @{ trustedFolders = @($samples) } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $env:BLOODEDIT_HOME 'workspace-trust.json') -Encoding utf8NoBOM
        [BloodeditWindowTest]::Grab($binary,$samples,(Join-Path $samples 'outline.ts'),'providers','',$null)
        foreach ($name in $files.Keys) {
            if ([IO.File]::ReadAllText((Join-Path $samples $name)) -cne $files[$name]) { throw "Unexpected edit to $name" }
        }
        Write-Output 'Passed real Windows language switching, cross-file navigation and unchanged project sources.'
        return
    }
    $model = Join-Path $PSScriptRoot '..\..\..\refs\vscode\src\vs\editor\common\model\textModel.ts'
    if ([int]$CaptureDebug.IsPresent + [int]$CaptureVsix.IsPresent + [int]$CaptureEditing.IsPresent + [int]$CaptureHints.IsPresent + [int]$CaptureTimeline.IsPresent + [int]$CaptureShortcuts.IsPresent + [int]$CaptureMerge.IsPresent + [int]$CaptureResources.IsPresent + [int]$CaptureLenses.IsPresent + [int]$CaptureFolding.IsPresent + [int]$CaptureDiagnostics.IsPresent + [int]$CaptureReading.IsPresent -gt 1) {
        throw 'Run each capture scenario in a separate disposable profile.'
    }
    $mode = if ($CaptureReading) { 'reading' } elseif ($CaptureDiagnostics) { 'diagnostics' } elseif ($CaptureFolding) { 'folding' } elseif ($CaptureLenses) { 'lenses' } elseif ($CaptureResources) { 'resources' } elseif ($CaptureMerge) { 'merge' } elseif ($CaptureShortcuts) { 'shortcuts' } elseif ($CaptureTimeline) { 'timeline' } elseif ($CaptureHints) { 'hints' } elseif ($CaptureDebug) { 'debug' } elseif ($CaptureEditing) { 'editing' } elseif ($CaptureVsix) { 'vsix' } else { 'editor' }
    if ($mode -eq 'editor') {
        foreach ($profileHome in @($env:BLOODEDIT_HOME, (Join-Path $env:BLOODEDIT_HOME 'profiles/First Profile'))) {
            $null = [IO.Directory]::CreateDirectory($profileHome)
            @{ trustedFolders = @($dir) } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $profileHome 'workspace-trust.json') -Encoding utf8NoBOM
        }
        [BloodeditWindowTest]::Check($binary, $dir, $Measure.IsPresent, $model)
    }
    if ($Capture -or $mode -ne 'editor') {
        Add-Type -AssemblyName System.Drawing
        $samples = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'visual\notes')).Path
        $pictures = [IO.Directory]::CreateDirectory((Join-Path $PSScriptRoot '..\out')).FullName
        $vsix = ''
        if ($CaptureVsix) {
            $vsix = Join-Path $dir 'samples.slate-1.2.0.vsix'
            & (Join-Path $PSScriptRoot 'visual/addon.ps1') -Destination $vsix
        }
        if ($CaptureReading -and $LanguageProfile) {
            $null = [IO.Directory]::CreateDirectory($env:BLOODEDIT_HOME)
            Copy-Item -LiteralPath (Join-Path $LanguageProfile 'language-servers.json') -Destination $env:BLOODEDIT_HOME
        } elseif ($CaptureHints -or $CaptureLenses -or $CaptureDiagnostics -or $CaptureFolding -or $CaptureReading) {
            $cli = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot 'visual/node_modules/typescript-language-server/lib/cli.mjs')).Path
            $node = node -p 'process.execPath'
            $null = [IO.Directory]::CreateDirectory($env:BLOODEDIT_HOME)
            @{
                typescript = @{
                    command = $node
                    args = @($cli,'--stdio')
                    initializationOptions = @{
                        tsserver = @{ useSyntaxServer = 'never' }
                        preferences = if ($CaptureLenses -or $CaptureDiagnostics -or $CaptureFolding) { @{} } else { @{
                            includeInlayParameterNameHints = 'all'
                            includeInlayFunctionParameterTypeHints = $true
                            includeInlayVariableTypeHints = $true
                            includeInlayVariableTypeHintsWhenTypeMatchesName = $true
                            includeInlayFunctionLikeReturnTypeHints = $true
                        } }
                    }
                }
            } | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $env:BLOODEDIT_HOME 'language-servers.json') -Encoding utf8NoBOM
        }
        if ($CaptureFolding) {
            '{"editor.showFoldingControls":"always"}' |
                Set-Content -LiteralPath (Join-Path $env:BLOODEDIT_HOME 'settings.json') -Encoding utf8NoBOM
        }
        if ($CaptureLenses) {
            '{"js/ts.referencesCodeLens.enabled":true,"js/ts.referencesCodeLens.showOnAllFunctions":true,"js/ts.implementationsCodeLens.enabled":true}' |
                Set-Content -LiteralPath (Join-Path $env:BLOODEDIT_HOME 'settings.json') -Encoding utf8NoBOM
        }
        if ($CaptureTimeline) {
            $null = [IO.Directory]::CreateDirectory($env:BLOODEDIT_HOME)
            '{"workbench.localHistory.enabled":true,"workbench.localHistory.mergeWindow":0}' |
                Set-Content -LiteralPath (Join-Path $env:BLOODEDIT_HOME 'settings.json') -Encoding utf8NoBOM
        }
        if ($CaptureMerge) {
            node (Join-Path $PSScriptRoot 'visual\repository.mjs') $dir merge
            if ($LASTEXITCODE -ne 0) { throw 'Cannot prepare temporary merge fixture.' }
            $samples = Join-Path $dir 'notes'
        }
        if ($CaptureReading -or $CaptureDebug -or $CaptureEditing -or $CaptureHints -or $CaptureLenses -or $CaptureDiagnostics -or $CaptureFolding -or $CaptureTimeline -or $CaptureShortcuts -or $CaptureResources) {
            # Run only the checked-in sample, in a clean disposable copy.
            $sandbox = Join-Path $dir 'notes'
            Copy-Item -Recurse -LiteralPath $samples -Destination $sandbox
            if ($CaptureDiagnostics) {
                Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'visual/diagnostics/outline.ts') -Destination (Join-Path $sandbox 'src/outline.ts')
            }
            if ($CaptureDebug) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'visual\debug\totals.js') -Destination (Join-Path $sandbox 'src\totals.js') }
            if ($CaptureResources) {
                node (Join-Path $PSScriptRoot 'visual\resources.mjs') $sandbox
                if ($LASTEXITCODE -ne 0) { throw 'Cannot prepare temporary resources fixture.' }
            }
            $samples = $sandbox
        }
        $null = [IO.Directory]::CreateDirectory($env:BLOODEDIT_HOME)
        if (!$CaptureReading) {
            @{ trustedFolders = @($samples) } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $env:BLOODEDIT_HOME 'workspace-trust.json') -Encoding utf8NoBOM
        }
        [BloodeditWindowTest]::Grab($binary,$samples,(Join-Path $samples 'src\outline.ts'),$mode,$vsix,{
            param([IntPtr] $Window, [string] $Name)
            $rect = [BloodeditWindowTest+Area]::new()
            if (![BloodeditWindowTest]::GetClientRect($Window,[ref]$rect)) { throw 'Cannot get the client area.' }
            $bmp = [System.Drawing.Bitmap]::new($rect.w,$rect.h,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
            $graphics = [System.Drawing.Graphics]::FromImage($bmp)
            try {
                # PW_CLIENTONLY | PW_RENDERFULLCONTENT. Read only the test process's client surface.
                $deadline = [Diagnostics.Stopwatch]::StartNew()
                do {
                    $dc = $graphics.GetHdc()
                    try { $ok = [BloodeditWindowTest]::PrintWindow($Window,$dc,3) }
                    finally { $graphics.ReleaseHdc($dc) }
                    if (!$ok) { throw "Cannot capture the $Name window." }
                    if ($Name -notin 'resource-picker','resource-choose-association') { break }
                    # The next action is a pointer click. Wait until the first picker row
                    # has actually painted at the sample's known size and theme.
                    $active = $bmp.GetPixel([int]($bmp.Width * 786 / 1280), [int]($bmp.Height * 54 / 800))
                    if (($active.ToArgb() -band 0xffffff) -eq 0x297aa0) { break }
                    if ($deadline.ElapsedMilliseconds -gt 5000) { throw "The language picker did not appear during $Name." }
                    Start-Sleep -Milliseconds 60
                } while ($true)
                $colors = [Collections.Generic.HashSet[int]]::new()
                for ($y=0; $y -lt $bmp.Height; $y+=17) {
                    for ($x=0; $x -lt $bmp.Width; $x+=17) {
                        [void]$colors.Add($bmp.GetPixel($x,$y).ToArgb())
                    }
                }
                if ($colors.Count -lt 24) { throw "The $Name window capture is blank." }
                $imagePath = Join-Path $pictures "window-$Name.png"
                $bmp.Save($imagePath,[System.Drawing.Imaging.ImageFormat]::Png)
                Write-Host "Captured $imagePath ($($rect.w)x$($rect.h))"
            } finally { $graphics.Dispose(); $bmp.Dispose() }
        })
        if ($CaptureMerge) {
            $unresolved = git -C $samples ls-files --unmerged
            if ($LASTEXITCODE -ne 0 -or $unresolved) { throw 'Merge did not clear the conflicting stages.' }
            $staged = git -C $samples diff --cached --name-only
            if ($LASTEXITCODE -ne 0 -or "$staged" -ne 'src/outline.ts') { throw 'Expected to stage only the merge result.' }
            git -C $samples diff --exit-code -- src/outline.ts
            if ($LASTEXITCODE -ne 0) { throw 'Saved and staged merge results differ.' }
        }
    }
} finally {
    $env:BLOODEDIT_HOME = $previous
    $resolved = (Resolve-Path -LiteralPath $dir).Path
    if ([IO.Path]::GetDirectoryName($resolved) -eq [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetTempPath()) -and
        [IO.Path]::GetFileName($resolved).StartsWith('bloodedit-smoke-')) {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
