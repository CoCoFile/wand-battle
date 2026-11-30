// 배포용 난독화 빌드 (11/30q): index.html 의 로컬 js 를 순서대로 합쳐서
//  1) 전체를 함수 하나로 감싸고 (전역 이름도 바꿀 수 있게)
//  2) 변수·함수·매개변수 이름을 전부 짧은 이름으로 바꾸고 (객체 속성 이름은 그대로 — 동적으로 쓰는 곳이 있어서)
//  3) 주석·공백·줄바꿈 제거 → 한 줄
//  4) 문자열 덩어리 base64 + xor 로 감싸서 파일을 열면 읽을 수 없는 글자만 보이게
// 결과: dist/ (index.html + css + g.js). 원본은 비공개 저장소, 배포 저장소엔 dist 만 올림
// 실행: node tools/build-dist.mjs  (TypeScript 컴파일러 필요 — 클라우드 작업 환경에 있음)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
let ts;
for (const p of ['typescript', '/opt/node22/lib/node_modules/typescript']) { try { ts = require(p); break; } catch (_) {} }
if (!ts) { console.error('typescript 를 찾을 수 없음'); process.exit(1); }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(process.argv.filter((a) => !a.startsWith('--'))[2] || path.join(ROOT, 'dist'));
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ver = (html.match(/\?v=([\w.]+)/) || [])[1] || String(Date.now());

// 1) 로컬 스크립트 모으기 (순서 유지)
const tags = [...html.matchAll(/<script src="(js\/[^"?]+)(\?v=[^"]*)?"><\/script>\s*/g)];
const files = tags.map((m) => m[1]);
let src = files.map((f) => `// ${f}\n` + fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n;\n');
// --expose: 테스트용 — 주요 객체를 window 에 다시 걸어 둠 (배포엔 안 씀)
const EXPOSE = process.argv.includes('--expose');
const exposeTail = EXPOSE ? '\n;Object.assign(window,{$,CONFIG,SPELLS,ENGINE,NET,UI,RENDER,SFX,ACCOUNT,PROFILE,RANKING,TELEMETRY,RELICS});' : '';
src = `(function(){\n${src}${exposeTail}\n})();`;

// 2) 이름 바꾸기 (LanguageService rename)
const FILE = 'bundle.js';
const host = {
  getScriptFileNames: () => [FILE],
  getScriptVersion: () => '1',
  getScriptSnapshot: (f) => (f === FILE ? ts.ScriptSnapshot.fromString(src) : undefined),
  getCurrentDirectory: () => '/',
  getCompilationSettings: () => ({ allowJs: true, checkJs: false, noLib: true, target: ts.ScriptTarget.ES2020 }),
  getDefaultLibFileName: () => 'lib.d.ts',
  fileExists: (f) => f === FILE, readFile: (f) => (f === FILE ? src : undefined)
};
const ls = ts.createLanguageService(host, ts.createDocumentRegistry());
const sf = ls.getProgram().getSourceFile(FILE);

// 이름 붙일 선언 모으기: 변수·함수·매개변수·catch 변수 (속성 X)
const decls = [];
const visit = (n) => {
  if ((ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isFunctionDeclaration(n) || ts.isBindingElement(n) || ts.isClassDeclaration(n)) && n.name && ts.isIdentifier(n.name)) {
    if (!(ts.isBindingElement(n) && n.propertyName)) decls.push(n.name);
    else decls.push(n.name);
  }
  ts.forEachChild(n, visit);
};
visit(sf);

const RESERVED = new Set(['do', 'if', 'in', 'for', 'let', 'new', 'try', 'var', 'case', 'else', 'enum', 'eval', 'null', 'this', 'true', 'void', 'with', 'NaN', 'arguments', 'undefined', 'Infinity', 'as', 'of', 'is']);
const GLOBALS_KEEP = new Set(['Peer', 'window', 'document', 'Math', 'JSON', 'console']);
let seq = 0;
const nextName = () => {
  for (;;) {
    let n = seq++, s = '';
    const A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    s = A[n % 52]; n = Math.floor(n / 52);
    while (n > 0) { s += (A + '0123456789')[n % 62]; n = Math.floor(n / 62); }
    s = '_' + s;
    if (!RESERVED.has(s)) return s;
  }
};

const edits = []; // {start, end, text}
const done = new Set();
for (const id of decls) {
  if (GLOBALS_KEEP.has(id.text)) continue;
  const key = id.getStart();
  if (done.has(key)) continue;
  const locs = ls.findRenameLocations(FILE, key, false, false, true);
  if (!locs) continue;
  const nn = nextName();
  for (const l of locs) {
    done.add(l.textSpan.start);
    edits.push({ start: l.textSpan.start, end: l.textSpan.start + l.textSpan.length, text: (l.prefixText || '') + nn + (l.suffixText || '') });
  }
}
// 겹치는 편집 제거 후 뒤에서부터 적용
edits.sort((a, b) => b.start - a.start);
let renamed = src, last = Infinity;
for (const e of edits) {
  if (e.end > last) continue;
  renamed = renamed.slice(0, e.start) + e.text + renamed.slice(e.end);
  last = e.start;
}

// 3) 주석 빼고 한 줄로 (프린터가 세미콜론을 다 붙여 줌 → 토큰만 이어 붙임)
const printed = ts.createPrinter({ removeComments: true }).printFile(ts.createSourceFile('p.js', renamed, ts.ScriptTarget.ES2020, true, ts.ScriptKind.JS));
const psf = ts.createSourceFile('q.js', printed, ts.ScriptTarget.ES2020, true, ts.ScriptKind.JS);
const toks = [];
const leaf = (n) => {
  if (n.kind >= ts.SyntaxKind.FirstJSDocNode && n.kind <= ts.SyntaxKind.LastJSDocNode) return;
  const kids = n.getChildren(psf);
  if (!kids.length) { if (n.kind !== ts.SyntaxKind.EndOfFileToken) toks.push(n.getText(psf)); return; }
  for (const k of kids) leaf(k);
};
leaf(psf);
const word = /[\w$\u0080-￿]/;
let min = '';
for (const t of toks) {
  if (!t) continue;
  const a = min[min.length - 1], b = t[0];
  if (a && ((word.test(a) && word.test(b)) || (a === '+' && b === '+') || (a === '-' && b === '-') || (a === '/' && b === '/'))) min += ' ';
  min += t;
}

// 4) 겉 포장: base64 + xor (열면 알아볼 수 없는 글자만)
const keyN = 7 + (ver.length % 50);
const bytes = Buffer.from(min, 'utf8');
for (let i = 0; i < bytes.length; i++) bytes[i] ^= (keyN + i * 31) & 255;
const b64 = bytes.toString('base64');
const loader = `(function(){var s=atob("${b64}"),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i)^((${keyN}+i*31)&255);(0,eval)(new TextDecoder().decode(u))})();`;

// 출력
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'css'), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'css'))) fs.copyFileSync(path.join(ROOT, 'css', f), path.join(OUT, 'css', f));
fs.writeFileSync(path.join(OUT, 'g.js'), loader);
fs.writeFileSync(path.join(OUT, 'min.debug.js'), min); // (배포 안 함, 확인용)
let outHtml = html;
tags.forEach((m, i) => { outHtml = outHtml.replace(m[0], i === tags.length - 1 ? `<script src="g.js?v=${ver}"></script>\n` : ''); });
outHtml = outHtml.replace(/<!--[\s\S]*?-->/g, '');
fs.writeFileSync(path.join(OUT, 'index.html'), outHtml);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`ok: ${files.length}개 파일 → g.js ${(loader.length / 1024).toFixed(0)}KB (이름 ${seq}개 바꿈, 원본 ${(src.length / 1024).toFixed(0)}KB)`);
