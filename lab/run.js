/* Code Lab: ส่งทุกแท็บไปคอมไพล์พร้อมกันที่ Wandbox หรือ Compiler Explorer (ตัวแรกใช้ไม่ได้ก็สลับไปอีกตัว)
   ทดสอบกับบริการจริง ม.ค. 2027: หลายไฟล์, package/import, .h, ไฟล์ข้อมูล .txt, stdin, ข้อความไทย */
(function(g){
"use strict";
var JAVA = {main:"Main.java"};
/* ตัวเปิดโปรแกรม Java: ให้ชื่อไฟล์ใน error ตรงกับแท็บ พิมพ์ภาษาไทยได้ และตัดบรรทัดของตัวเปิดเองออกจาก stack trace */
function launcher(main){ return 'import java.io.*;\nclass CodeLabLauncher {\n  public static void main(String[] a) throws Throwable {\n    System.setOut(new PrintStream(new FileOutputStream(FileDescriptor.out), true, "UTF-8"));\n    System.setErr(new PrintStream(new FileOutputStream(FileDescriptor.err), true, "UTF-8"));\n    try { var m = Class.forName("' + main + '").getDeclaredMethod("main", String[].class); m.setAccessible(true); m.invoke(null, (Object) a); }\n    catch (java.lang.reflect.InvocationTargetException e) {\n      Throwable t = e.getCause();\n      for (Throwable c = t; c != null; c = c.getCause()) c.setStackTrace(java.util.Arrays.stream(c.getStackTrace()).filter(s -> !s.getClassName().startsWith("java.lang.reflect") && !s.getClassName().startsWith("jdk.internal.reflect") && !s.getClassName().equals("CodeLabLauncher")).toArray(StackTraceElement[]::new));\n      System.out.flush(); System.err.print("Exception in thread \\"main\\" "); t.printStackTrace(); System.exit(1);\n    }\n  }\n}\n'; }
/* ตัด comment และข้อความในเครื่องหมายคำพูดออก (คงความยาว) เพื่อหาชื่อ class โดยไม่หลงกับข้อความ */
function bare(s){ return s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, function(m){ return m.replace(/[^\n]/g, " "); }); }
function javaMain(files){
  for(var i=0;i<files.length;i++){
    if(!/\.java$/.test(files[i].name)) continue;
    var s = bare(files[i].code), m = /\bstatic\s+(?:public\s+|final\s+)*void\s+main\s*\(/.exec(s); if(!m) continue;
    var depth = 0, name = "", re = /[{}]|\b(?:class|record|enum|interface)\s+([A-Za-z_$][\w$]*)/g, x, pend = "", stack = [];
    while((x = re.exec(s)) && x.index < m.index){ if(x[1]) pend = x[1]; else if(x[0] === "{"){ stack.push(pend); pend = ""; } else stack.pop(); }
    name = stack.filter(Boolean).join("$"); if(!name) continue;
    var pk = /^\s*package\s+([\w.]+)\s*;/m.exec(s); return {cls:(pk ? pk[1] + "." : "") + name, file:files[i].name};
  }
  return null;
}
/* โค้ดตัวอย่างในบทเรียนมักเป็นท่อนสั้น ๆ ไม่มี class Main: ห่อให้รันได้ */
function wrapJava(code){
  var b = bare(code), imps = "import java.util.*;\nimport java.util.function.*;\nimport java.util.stream.*;\n";
  if(/\b(?:Files|Path|Paths|NoSuchFileException|StandardOpenOption)\b/.test(b)) imps += "import java.nio.file.*;\n";
  if(/\b(?:IO\w*Exception|FileNotFoundException|File|Buffered\w+|InputStream\w*|PrintWriter|FileReader|FileWriter|Serializable|Closeable)\b/.test(b)) imps += "import java.io.*;\n";
  if(/\bvoid\s+main\s*\(/.test(b)) return [{name:fileOf(b), code:/^\s*(import|package)\b/m.test(b) ? code : imps + "\n" + code}];
  var lines = code.split("\n"), bl = b.split("\n"), types = [], body = [], im = [], d = 0, inT = false;
  lines.forEach(function(l, i){ var t = bl[i];
    if(d === 0 && /^\s*import\s/.test(t)){ im.push(l); return; }
    if(d === 0 && !inT && /^\s*(?:@\w+\s*)*(?:public |abstract |final |sealed |non-sealed |static )*(?:class|interface|enum|record)\s+\w+/.test(t)) inT = true;
    (inT ? types : body).push(l); d += (t.match(/\{/g) || []).length - (t.match(/\}/g) || []).length; if(d === 0 && inT && /[}]\s*$/.test(t)) inT = false; });
  var out = [{name:"Main.java", code:imps + im.map(function(x){ return x.trim() + "\n"; }).join("") + "\nclass Main {\n    public static void main(String[] args) throws Exception {\n" + body.join("\n").trim().split("\n").map(function(l){ return l ? "        " + l : l; }).join("\n") + "\n    }\n}\n" + (types.length ? "\n" + types.join("\n").trim().replace(/^public (?=(?:\w+ )*(?:class|interface|enum|record)\b)/gm, "") + "\n" : "")}];
  return out;
}
function fileOf(b){ var m = /\bpublic\s+(?:abstract\s+|final\s+|sealed\s+)*(?:class|record|enum|interface)\s+(\w+)/.exec(b); return (m ? m[1] : "Main") + ".java"; }

var WB = "https://wandbox.org/api/", CE = "https://godbolt.org/api/compiler/";
var LANGS = {
  java:{n:"Java 21", ext:".java", wb:["openjdk-jdk-21", "Java"], ce:"java2102", order:"wc"},
  c:{n:"C", ext:".c", wb:["gcc-13.2.0-c", "C"], ce:"cg132", order:"cw", flags:"-std=gnu17 -Wall -pthread -lm"},
  cpp:{n:"C++", ext:".cpp", wb:["gcc-13.2.0", "C++"], ce:"g132", celang:"c++", order:"cw", flags:"-std=c++20 -Wall -pthread"},
  python:{n:"Python", ext:".py", wb:["cpython-3.13", "Python"], ce:"python313", order:"wc"},
  js:{n:"JavaScript", ext:".js", wb:["nodejs-20", "JavaScript"], order:"w"},
  sql:{n:"SQL (SQLite)", ext:".sql", wb:["sqlite-3.4", "SQL"], order:"w"}
};
function post(u, b){ var ac = new AbortController(), t = setTimeout(function(){ ac.abort(); }, 45000);
  return fetch(u, {method:"POST", headers:{"Content-Type":"application/json", Accept:"application/json"}, body:JSON.stringify(b), signal:ac.signal}).then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); }).finally(function(){ clearTimeout(t); }); }
var list = null;
function wbName(L){ /* ชื่อรุ่นของ Wandbox เปลี่ยนได้ จึงถามรายการปัจจุบันแล้วเลือกตัวที่ขึ้นต้นตรงกัน */
  list = list || fetch(WB + "list.json").then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); list.catch(function(){ list = null; });
  return list.then(function(a){ var s = a.filter(function(x){ return x.language === L.wb[1]; }), h = s.filter(function(x){ return x.name.indexOf(L.wb[0]) === 0; })[0] || s.filter(function(x){ return !/head/.test(x.name); })[0]; if(!h) throw new Error("ไม่มี " + L.n); return h.name; }); }
var ansi = function(s){ return String(s || "").replace(/\x1b\[[0-9;]*[A-Za-z]/g, ""); };

/* แปลงแท็บเป็นคำขอ: {entry, files, opts} */
function plan(lang, files, active){
  var L = LANGS[lang], src = files.filter(function(f){ return f.name.slice(-L.ext.length) === L.ext; });
  if(!src.length) throw new Error("ไม่มีแท็บที่ลงท้ายด้วย " + L.ext);
  if(lang === "java"){ var m = javaMain([active].concat(files).filter(Boolean)); if(!m) throw new Error("ไม่พบ public static void main(String[] args) ในแท็บใดเลย"); return {entry:launcher(m.cls), files:files, opts:src.map(function(f){ return f.name; }), main:m.file}; }
  if(lang === "c" || lang === "cpp") return {entry:"typedef int codelab_unused_t;\n", files:files, opts:src.map(function(f){ return f.name; }), main:src[0].name};
  var main = src.find(function(f){ return /^(main|index)\./.test(f.name); }) || active && src.indexOf(active) >= 0 && active || src[0];
  return {entry:main.code, files:files.filter(function(f){ return f !== main; }), opts:[], main:main.name, rename:true};
}
function fix(s, p){ s = ansi(s); return p.rename ? s.replace(/(?:\/home\/\w+\/|\/app\/|\.\/)?\b(?:prog|example)\.(py|js|sql)\b/g, p.main) : s.replace(/\/app\/(?=[\w.\/-]+:\d)/g, ""); }
function runWB(lang, p, io){ var L = LANGS[lang];
  return wbName(L).then(function(name){ var flags = (io.flags !== undefined ? io.flags : L.flags || "").split(/\s+/).filter(Boolean);
    return post(WB + "compile.json", {compiler:name, code:p.entry, codes:p.files.map(function(f){ return {file:f.name, code:f.code}; }), stdin:io.stdin || "", "compiler-option-raw":p.opts.concat(flags).join("\n"), "runtime-option-raw":(io.args || []).join("\n"), save:false}).then(function(j){
      if(j.status === undefined) throw new Error("คำตอบไม่ครบ");
      var code = +j.status, build = fix(j.compiler_error || j.compiler_message, p), ran = !!(j.program_output || j.program_error || code === 0);
      return {via:"Wandbox (" + name + ")", ok:ran && code === 0, built:ran || !/error/i.test(build), build:build, out:j.program_output || "", err:fix(j.program_error, p) + (j.signal ? "\nโปรแกรมถูกหยุด: " + j.signal : ""), code:code, slow:/kill|alarm|xcpu/i.test(j.signal || "")}; }); }); }
function runCE(lang, p, io){ var L = LANGS[lang], tx = function(a){ return fix((a || []).map(function(x){ return x.text; }).join("\n"), p); };
  return post(CE + L.ce + "/compile", {source:p.entry, compiler:L.ce, lang:L.celang || lang, allowStoreCodeDebug:false, files:p.files.map(function(f){ return {filename:f.name, contents:f.code}; }), options:{userArguments:p.opts.concat(io.flags !== undefined ? io.flags : L.flags || "").join(" ").trim(), executeParameters:{args:io.args || [], stdin:io.stdin || ""}, compilerOptions:{executorRequest:true}, filters:{execute:true}, tools:[], libraries:[]}}).then(function(j){
    var b = j.buildResult || {}, out = tx(j.stdout);
    if(!j.didExecute) return {via:"Compiler Explorer", ok:false, built:false, build:tx(b.stderr) || tx(j.stderr) || tx(b.stdout) || "คอมไพล์ไม่สำเร็จ", out:"", err:"", code:j.code};
    return {via:"Compiler Explorer", ok:j.code === 0, built:true, build:tx(b.stderr), out:out + (out ? "\n" : ""), err:tx(j.stderr), code:j.code, slow:!!j.timedOut}; }); }
function run(lang, files, active, io, note){
  var p = plan(lang, files, active), o = LANGS[lang].order.split("").map(function(x){ return x === "w" ? runWB : runCE; });
  return o[0](lang, p, io).catch(function(e){ if(!o[1]) throw e; if(note) note(); return o[1](lang, p, io); });
}
/* error → แท็บและบรรทัด */
function errors(t){ var out = [], re = /^\s*(?:File ")?([\w.\/-]+\.\w+)"?(?::|, line )(\d+)(?::\d+)?:?\s*(?:(?:fatal )?(error|warning):\s*(.*))?/gm, m; while((m = re.exec(t))) out.push({file:m[1], line:+m[2], kind:m[3] || "", msg:m[4] || ""}); return out; }
var api = {LANGS:LANGS, run:run, plan:plan, wrapJava:wrapJava, javaMain:javaMain, errors:errors, launcher:launcher};
if(typeof module !== "undefined") module.exports = api; else g.CodeRun = api;
})(typeof window !== "undefined" ? window : this);
