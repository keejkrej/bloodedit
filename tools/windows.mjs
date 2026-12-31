// Blood 0.0.26 refuses the __asm__ in Clang's x86 headers for external C.
// Build the pinned native UI packages as workspace members on Windows.
// Never patch the compiler, its package cache or the source checkout.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const stage = path.join(root, 'out', 'windows');
const cache = process.env.BLOOD_PKG_CACHE ?? path.join(process.env.LOCALAPPDATA, 'blood', 'cache', 'v1', 'pkgs');
const sdk = path.join(root, '.ref', 'sdk');
const llvm = path.join(root, '.ref', 'llvm', 'bin');
if (fs.existsSync(path.join(sdk, 'bin', 'blood.exe'))) {
  process.env.PATH = path.join(sdk, 'bin') + path.delimiter + process.env.PATH;
  process.env.BLOOD_STD_STORE = path.join(sdk, 'share', 'blood', 'std-store');
}
if (fs.existsSync(path.join(llvm, 'clang.exe'))) {
  process.env.PATH = llvm + path.delimiter + process.env.PATH;
  process.env.BLOOD_CC ??= path.join(llvm, 'clang.exe');
}
process.env.BLOOD_CPU ??= 'generic';
process.env.BLOOD_TOOLCHAIN ??= 'local';
function blood(cwd, ...args) {
  const result = spawnSync('blood', args, { cwd, windowsHide: true, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
function put(file, content) {
  if (fs.existsSync(file) && Buffer.compare(fs.readFileSync(file), Buffer.from(content)) === 0) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
// The generated workspace may outlive source renames. Only prune its copies,
// and never follow a directory junction or symlink into the source tree.
function ensureDirectory(dir) {
  const part = path.relative(root, dir);
  if (!part || part.startsWith('..') || path.isAbsolute(part)) throw new Error('Bad stage directory ' + dir);
  let current = root;
  for (const component of part.split(path.sep)) {
    current = path.join(current, component);
    if (!fs.existsSync(current)) fs.mkdirSync(current);
    const st = fs.lstatSync(current);
    if (!st.isDirectory() || st.isSymbolicLink()) throw new Error('Unsafe stage directory ' + current);
  }
}
function removeGenerated(file) {
  const base = fs.realpathSync(stage);
  const target = fs.realpathSync(file);
  const rel = path.relative(base, target);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || fs.lstatSync(file).isSymbolicLink()) {
    throw new Error('Unexpected generated path ' + file);
  }
  fs.rmSync(file, {recursive:true,force:false});
}
function copyTree(from, to, change, external = false) {
  ensureDirectory(to);
  const wanted = new Set(fs.readdirSync(from));
  for (const name of fs.readdirSync(to)) {
    if (!wanted.has(name)) removeGenerated(path.join(to, name));
  }
  for (const name of wanted) {
    const source = path.join(from, name), dest = path.join(to, name);
    const stat = fs.lstatSync(source);
    if (fs.existsSync(dest) && fs.lstatSync(dest).isSymbolicLink()) throw new Error('Unexpected link in workspace ' + dest);
    if (stat.isDirectory()) copyTree(source, dest, change, external);
    else if (external && /(?:_tests|_spec|^tests)\.blood$/.test(name)) {
      if (fs.existsSync(dest)) fs.unlinkSync(dest);
    }
    else if (!stat.isFile()) throw new Error('Unexpected non-file ' + source);
    else if (name === 'package.blood') put(dest, change(fs.readFileSync(source, 'utf8')));
    else put(dest, fs.readFileSync(source));
  }
}

const args = process.argv.slice(2);
if (args[0] === 'pkg' || args[0] === '--version' || args[0] === 'lint' || args[0] === 'check' ||
    ['editor','textmate','inspector','tools/parity','tools/scopes'].includes(args[1])) {
  blood(root, ...args);
  process.exit(0);
}
const lock = fs.readFileSync(path.join(root, 'package.lock'), 'utf8');
const parts = [...lock.matchAll(/LockedDep\s*\{[^}]+\}/g)].map(([block]) => ({
  block, name: block.match(/name: "([^"]+)"/)[1], hash: block.match(/hash: "blake3:([a-f0-9]{64})"/)[1],
}));
const local = new Set(parts.filter(p => /^ui(\.|$)/.test(p.name) || p.name === 'vt').map(p => p.name));
if (parts.some(dep => !fs.existsSync(path.join(cache, dep.hash)))) blood(root, 'pkg', 'fetch');

const members = ['editor', 'textmate', 'inspector', 'desktop'];
const ws = fs.readFileSync(path.join(root, 'workspace.blood'), 'utf8');
for (const name of members) {
  copyTree(path.join(root, name), path.join(stage, name), source =>
    source.replace(/(Dep \{ name: "([^"]+)"), source: \.Blood/g, (decl, before, key) => local.has(key) ? before : decl)
      .replace(', allow_callbacks: ["blood_ui_live_relayout_cb"]', ''));
}
const direct = new Set();
for (const dep of parts.filter(p => local.has(p.name))) {
  if (!dep.block.includes('commit: "5e39bf1df33b6f948a10ad29dc8060682bf0233d"')) throw new Error('Review Blood release');
  const folder = 'native/' + dep.name;
  members.push(folder);
  copyTree(path.join(cache, dep.hash), path.join(stage, folder), source =>
    source.replace(/^\s*test_deps: \[.*\]$/gm, '').replace(/Dep \{ name: "([^"]+)"/g, (decl, key) => {
      if (local.has(key)) return decl;
      direct.add(key);
      return decl + ', source: .Blood';
    }), true);
}
for (const p of parts) {
  if (direct.has(p.name) && !p.block.includes('ref: ')) p.block = p.block.replace('commit: ', 'ref: "refs/tags/v0.0.26"\n      commit: ');
}
put(path.join(stage, 'workspace.blood'), ws.replace(/members: \[[^\]]+\]/, 'members: ' + JSON.stringify(members)));
put(path.join(stage, 'package.lock'), 'Lock {\n  deps: [\n' + parts.filter(p => !local.has(p.name)).map(p => '    ' + p.block).join('\n') + '\n  ]\n}\n');
if (args.length === 0) args.push('build', 'desktop', '-o', path.join(root, 'out', 'bloodedit.exe'));
blood(stage, ...args);
if (args[0] === 'build') {
  const pos = args.indexOf('-o');
  const target = pos < 0 ? path.join(root, 'out') : path.dirname(path.resolve(stage, args[pos + 1]));
  // DirectWrite can hold a mapping to a font even after the compiler has
  // finished. Avoid rewriting identical assets during incremental builds.
  fs.cpSync(path.join(root, 'desktop', 'assets'), path.join(target, 'assets'), {
    recursive: true,
    filter(source, destination) {
      if (!fs.existsSync(destination)) return true;
      const previous = fs.lstatSync(destination);
      if (previous.isSymbolicLink()) throw new Error('Unexpected asset link ' + destination);
      if (!previous.isFile() || !fs.statSync(source).isFile()) return true;
      return !fs.readFileSync(source).equals(fs.readFileSync(destination));
    },
  });
}
