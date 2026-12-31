// Optional Win32 shell integration. Blood owns the message loop and all
// editor state. The subclass retains at most one HDROP until the next frame.
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#define UNICODE
#define _UNICODE
#define COBJMACROS
#include <windows.h>
#include <commctrl.h>
#include <shlobj.h>
#include <shellapi.h>
#include <stdint.h>
#include <limits.h>
#include <string.h>

// The GUI executable needs its parent's console only for command-line output.
// Preserve redirected streams when another stream has no handle yet.
void bloodedit_win_console(void) {
    const DWORD ids[] = {STD_INPUT_HANDLE, STD_OUTPUT_HANDLE, STD_ERROR_HANDLE};
    HANDLE saved[3];
    for (unsigned i = 0; i < 3; ++i) {
        saved[i] = GetStdHandle(ids[i]);
        if (saved[i] == INVALID_HANDLE_VALUE) saved[i] = NULL;
    }
    if ((saved[1] && saved[2]) || !AttachConsole(ATTACH_PARENT_PROCESS)) return;
    for (unsigned i = 0; i < 3; ++i) {
        if (saved[i]) SetStdHandle(ids[i], saved[i]);
    }
}

typedef struct {
    HDROP handle;
    UINT count, index;
} Drop;

static const UINT_PTR subclass_id = 0x42454454;

static void reset_drop(Drop *queue) {
    if (queue->handle) DragFinish(queue->handle);
    *queue = (Drop){0};
}

static LRESULT CALLBACK accept_drop(HWND hwnd, UINT msg, WPARAM wp, LPARAM lp,
                                    UINT_PTR id, DWORD_PTR data) {
    Drop *queue = (Drop *)data;
    if (msg == WM_DROPFILES) {
        reset_drop(queue);
        queue->handle = (HDROP)wp;
        queue->count = DragQueryFileW(queue->handle, UINT_MAX, NULL, 0);
        if (!queue->count || queue->count > 128) reset_drop(queue);
        return 0;
    }
    if (msg == WM_NCDESTROY) {
        RemoveWindowSubclass(hwnd, accept_drop, id);
        reset_drop(queue);
        HeapFree(GetProcessHeap(), 0, queue);
    }
    return DefSubclassProc(hwnd, msg, wp, lp);
}

int32_t bloodedit_win_accept_drop(uint64_t window) {
    HWND hwnd = (HWND)(uintptr_t)window;
    DWORD_PTR data = 0;
    if (!hwnd) return 0;
    if (GetWindowSubclass(hwnd, accept_drop, subclass_id, &data)) return 1;
    Drop *queue = HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY, sizeof(*queue));
    if (!queue) return 0;
    if (!SetWindowSubclass(hwnd, accept_drop, subclass_id, (DWORD_PTR)queue)) {
        HeapFree(GetProcessHeap(), 0, queue);
        return 0;
    }
    DragAcceptFiles(hwnd, TRUE);
    return 1;
}

uint64_t bloodedit_win_drop_pending(uint64_t window) {
    DWORD_PTR data = 0;
    if (!GetWindowSubclass((HWND)(uintptr_t)window, accept_drop, subclass_id, &data)) return 0;
    Drop *queue = (Drop *)data;
    if (!queue->handle || queue->index >= queue->count) return 0;
    UINT len = DragQueryFileW(queue->handle, queue->index, NULL, 0);
    if (!len || len >= 32768) { reset_drop(queue); return 0; }
    return (uint64_t)len * 3;
}

uint64_t bloodedit_win_drop_path(uint64_t window, uint8_t *out, uint64_t cap) {
    DWORD_PTR data = 0;
    if (!out || !cap || cap > INT_MAX ||
        !GetWindowSubclass((HWND)(uintptr_t)window, accept_drop, subclass_id, &data)) return 0;
    Drop *queue = (Drop *)data;
    if (!queue->handle || queue->index >= queue->count) return 0;
    WCHAR path[32768];
    UINT len = DragQueryFileW(queue->handle, queue->index++, path, ARRAYSIZE(path));
    if (queue->index >= queue->count) reset_drop(queue);
    if (!len || len >= ARRAYSIZE(path)) return 0;
    return (uint64_t)WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, path, (int)len, (char *)out, (int)cap, NULL, NULL);
}

// Use the Shell so Explorer can restore the item. Retain the system's warning
// for devices without a Recycle Bin. Never fall back to DeleteFile or rmdir.
int32_t bloodedit_win_recycle(uint64_t window, const uint8_t *path, uint64_t len) {
    if (!window || !path || !len || len > 9830200 || path[len - 1] == 0) return 0;
    const HRESULT init = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
    if (FAILED(init)) return 0;
    IFileOperation *operation = NULL;
    IShellItem *item = NULL;
    BOOL aborted = TRUE;
    HRESULT hr = CoCreateInstance(&CLSID_FileOperation, NULL, CLSCTX_INPROC_SERVER, &IID_IFileOperation, (void **)&operation);
    if (SUCCEEDED(hr)) hr = IFileOperation_SetOwnerWindow(operation, (HWND)(uintptr_t)window);
    if (SUCCEEDED(hr)) hr = IFileOperation_SetOperationFlags(operation,
        FOF_ALLOWUNDO | FOF_WANTNUKEWARNING | FOFX_RECYCLEONDELETE | FOFX_ADDUNDORECORD);
    // Queue the complete, NUL-separated selection before making any change.
    unsigned count = 0;
    uint64_t start = 0;
    while (SUCCEEDED(hr) && start < len) {
        uint64_t end = start;
        while (end < len && path[end]) end++;
        if (++count > 100 || end == start || end - start > 98301) { hr = E_INVALIDARG; break; }
        WCHAR file[32768];
        int n = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)(path + start),
                                    (int)(end - start), file, ARRAYSIZE(file) - 1);
        if (n <= 0) { hr = E_INVALIDARG; break; }
        file[n] = 0;
        hr = SHCreateItemFromParsingName(file, NULL, &IID_IShellItem, (void **)&item);
        if (SUCCEEDED(hr)) hr = IFileOperation_DeleteItem(operation, item, NULL);
        if (item) { IShellItem_Release(item); item = NULL; }
        start = end + 1;
    }
    if (SUCCEEDED(hr)) hr = IFileOperation_PerformOperations(operation);
    if (SUCCEEDED(hr)) hr = IFileOperation_GetAnyOperationsAborted(operation, &aborted);
    if (operation) IFileOperation_Release(operation);
    CoUninitialize();
    if (FAILED(hr)) return 0;
    return aborted ? -1 : 1;
}

// Explorer renames must not replace a destination created between validation
// and the filesystem call. Reject cross-volume moves here as well.
int32_t bloodedit_win_move_new(const uint8_t *src, uint64_t ns, const uint8_t *dst, uint64_t nd) {
    if (!src || !dst || !ns || !nd || ns > 98301 || nd > 98301 ||
        memchr(src, 0, (size_t)ns) || memchr(dst, 0, (size_t)nd)) return 0;
    WCHAR from[32768], to[32768];
    int a = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)src, (int)ns, from, ARRAYSIZE(from) - 1);
    int b = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)dst, (int)nd, to, ARRAYSIZE(to) - 1);
    if (!a || !b) return 0;
    from[a] = to[b] = 0;
    return MoveFileExW(from, to, 0) ? 1 : 0;
}
