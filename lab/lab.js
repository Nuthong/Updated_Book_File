(function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, R = window.CodeRun, L = window.LIB, el = L.el;
var START = {
  java:[["Main.java",'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        List<Dog> dogs = List.of(new Dog("Toto"), new Dog("Milo"));\n        for (Dog d : dogs) d.bark();\n    }\n}\n'],["Dog.java",'public class Dog {\n    private final String name;\n\n    public Dog(String name) {\n        this.name = name;\n    }\n\n    public void bark() {\n        System.out.println(name + ": โฮ่ง");\n    }\n}\n']],
  c:[["main.c",'#include <stdio.h>\n#include "add.h"\n\nint main(void) {\n    printf("2 + 3 = %d\\n", add(2, 3));\n    return 0;\n}\n'],["add.h",'#ifndef ADD_H\n#define ADD_H\nint add(int a, int b);\n#endif\n'],["add.c",'#include "add.h"\n\nint add(int a, int b) {\n    return a + b;\n}\n']],
  cpp:[["main.cpp",'#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> v{3, 1, 2};\n    int sum = 0;\n    for (int x : v) sum += x;\n    std::cout << "sum = " << sum << "\\n";\n}\n']],
  python:[["main.py",'from shapes import area\n\nprint("พื้นที่ =", area(3, 4))\n'],["shapes.py",'def area(w, h):\n    return w * h\n']],
  js:[["main.js",'const { greet } = require("./greet.js");\n\nconsole.log(greet("Toto"));\n'],["greet.js",'exports.greet = (name) => `สวัสดี ${name}`;\n']],
  sql:[["main.sql","CREATE TABLE student (id INTEGER PRIMARY KEY, name TEXT, score INTEGER);\nINSERT INTO student (name, score) VALUES ('Ann', 90), ('Ben', 70), ('Cat', 85);\n\nSELECT name, score FROM student WHERE score >= 80 ORDER BY score DESC;\n"]]
};
var KW = {java:"abstract boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public record return sealed short static super switch this throw throws true false try var void while yield permits",
  c:"auto break case char const continue default do double else enum extern float for goto if inline int long return short signed sizeof static struct switch typedef union unsigned void volatile while NULL",
  python:"and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield",
  js:"async await break case catch class const continue default delete do else export extends false finally for from function if import in instanceof let new null of return super switch this throw true try typeof undefined var void while yield",
  sql:"SELECT FROM WHERE INSERT INTO VALUES CREATE TABLE PRIMARY KEY FOREIGN REFERENCES INTEGER TEXT REAL UPDATE SET DELETE DROP ALTER JOIN LEFT INNER ON AS GROUP BY ORDER HAVING LIMIT AND OR NOT NULL IN DISTINCT DESC ASC UNIQUE INDEX VIEW"};
KW.cpp = KW.c + " class public private protected virtual override template typename using namespace new delete try catch throw true false nullptr bool constexpr auto this friend operator";
var st = {lang:"java", files:[], cur:0, stdin:""}, bad = {}, busy = false, last = "";
function key(l){ return "lab-" + l; }
function fresh(l){ return START[l].map(function(x){ return {name:x[0], code:x[1]}; }); }
function save(){ L.put(key(st.lang), JSON.stringify({files:st.files, cur:st.cur, stdin:st.stdin})); L.put("lab-lang", st.lang); }
function load(l){ var d = L.get(key(l), null); st.lang = l; st.files = d && d.files && d.files.length ? d.files : fresh(l); st.cur = d && st.files[d.cur] ? d.cur : 0; st.stdin = d && d.stdin || ""; bad = {}; paint(); }
function esc(s){ return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
function color(s){
  var l = st.lang, kw = {}; (KW[l] || "").split(" ").forEach(function(x){ kw[l === "sql" ? x.toLowerCase() : x] = 1; });
  var re = l === "python" ? /("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#[^\n]*)|(\b\d[\w.]*)|([A-Za-z_]\w*)/g
    : l === "sql" ? /('(?:''|[^'])*'?)|(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(\b\d[\w.]*)|([A-Za-z_]\w*)/g
    : /("""[\s\S]*?(?:"""|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(\b\d[\w.]*)|([A-Za-z_$][\w$]*)/g;
  var out = "", i = 0, m; while((m = re.exec(s))){ out += esc(s.slice(i, m.index)); var c = m[1] ? "s" : m[2] ? "c" : m[3] ? "n" : kw[l === "sql" ? m[4].toLowerCase() : m[4]] ? "k" : ""; out += c ? '<span class="' + c + '">' + esc(m[0]) + "</span>" : esc(m[0]); i = m.index + m[0].length; }
  return out + esc(s.slice(i)) + "\n";
}
function cur(){ return st.files[st.cur]; }
function lines(){ var n = cur().code.split("\n").length, b = bad[cur().name] || {}, h = ""; for(var i=1;i<=n;i++) h += (b[i] ? '<span class="bad">' + i + "</span>" : i) + "\n"; $("gut").innerHTML = h + "\n"; $("hl").innerHTML = color(cur().code); sync(); }
function sync(){ var t = $("src"); $("hl").scrollTop = $("gut").scrollTop = t.scrollTop; $("hl").scrollLeft = t.scrollLeft; }
function paint(){
  $("lang").value = st.lang; $("stdin").value = st.stdin; var T = $("tabs"); T.innerHTML = "";
  st.files.forEach(function(f, i){
    var t = el("div", {"class":"tab notranslate" + (i === st.cur ? " on" : ""), translate:"no"}, [el("button", {type:"button", "aria-pressed":String(i === st.cur), title:"ดับเบิลคลิกเพื่อเปลี่ยนชื่อ", text:f.name, onclick:function(){ if(st.cur !== i){ st.cur = i; paint(); save(); } }, ondblclick:function(){ rename(i); }}), st.files.length > 1 ? el("button", {type:"button", "class":"x", "aria-label":"ลบแท็บ " + f.name, text:"×", onclick:function(){ del(i); }}) : el("span", {style:"width:8px"})]); T.appendChild(t); });
  T.appendChild(el("button", {type:"button", "class":"b add", text:"+ แท็บ", onclick:add})); T.appendChild(el("button", {type:"button", "class":"b add", text:"เปลี่ยนชื่อ", onclick:function(){ rename(st.cur); }}));
  $("src").value = cur().code; $("src").setAttribute("aria-label", "โค้ดในไฟล์ " + cur().name); lines();
}
function okName(n, skip){ n = (n || "").trim().replace(/\\/g, "/").replace(/^\/+/, ""); if(!n) return ""; if(!/^[\w.-]+(\/[\w.-]+)*$/.test(n) || /(^|\/)\.\.?(\/|$)/.test(n)){ L.toast("ชื่อไฟล์ใช้ได้เฉพาะ a-z 0-9 . _ - และ /"); return ""; } if(!/\.\w+$/.test(n)) n += R.LANGS[st.lang].ext; if(st.files.some(function(f, i){ return i !== skip && f.name === n; })){ L.toast("มีแท็บชื่อ " + n + " แล้ว"); return ""; } return n; }
function add(){ var e = R.LANGS[st.lang].ext, i = 2, d = st.lang === "java" ? "Cat.java" : "file" + e; while(st.files.some(function(f){ return f.name === d; })) d = (st.lang === "java" ? "File" : "file") + (i++) + e; var n = okName(prompt("ชื่อไฟล์ใหม่ เช่น " + d + " หรือ data.txt", d), -1); if(!n) return; var c = ""; if(/\.java$/.test(n)){ var p = n.split("/"), k = p.pop().replace(/\.java$/, ""); c = (p.length ? "package " + p.join(".") + ";\n\n" : "") + "public class " + k + " {\n\n}\n"; } st.files.push({name:n, code:c}); st.cur = st.files.length - 1; paint(); save(); $("src").focus(); }
function rename(i){ var n = okName(prompt("เปลี่ยนชื่อไฟล์", st.files[i].name), i); if(n){ st.files[i].name = n; paint(); save(); } }
function del(i){ if(st.files[i].code.trim() && !confirm("ลบแท็บ " + st.files[i].name + " ไหม โค้ดในแท็บนี้จะหายไป")) return; st.files.splice(i, 1); if(st.cur >= i && st.cur > 0) st.cur--; paint(); save(); }
function goto(file, line){ var i = st.files.findIndex(function(f){ return f.name === file || f.name.slice(-file.length - 1) === "/" + file || file.slice(-f.name.length - 1) === "/" + f.name; }); if(i < 0) return; st.cur = i; paint(); var t = $("src"), a = cur().code.split("\n"), p = a.slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0); t.focus(); t.setSelectionRange(p, p + (a[line - 1] || "").length); t.scrollTop = Math.max(0, (line - 6) * 23); sync(); }
function name(file){ var f = st.files.find(function(x){ return x.name === file || x.name.slice(-file.length - 1) === "/" + file || file.slice(-x.name.length - 1) === "/" + x.name; }); return f && f.name; }
function show(r){
  var box = $("res"); box.innerHTML = ""; bad = {};
  var txt = r.built ? r.err : r.build, E = R.errors(r.build + "\n" + r.err).map(function(e){ e.file = name(e.file); return e; }).filter(function(e){ return e.file && e.kind !== "warning"; });
  (r.err.match(/\(([\w.]+\.java):(\d+)\)/g) || []).slice(0, 1).forEach(function(s){ var m = /\((.+):(\d+)\)/.exec(s), f = name(m[1]); if(f) E.push({file:f, line:+m[2], msg:""}); });
  E.forEach(function(e){ (bad[e.file] = bad[e.file] || {})[e.line] = 1; });
  if(r.out || r.ok) box.appendChild(el("pre", {"class":"out notranslate", translate:"no", text:r.out || "(โปรแกรมไม่ได้พิมพ์อะไร)"}));
  if(r.ok && r.build.trim()) box.appendChild(el("details", {style:"margin-top:8px"}, [el("summary", {text:"คำเตือนจาก compiler"}), el("pre", {"class":"out", text:r.build})]));
  if(!r.ok || r.err.trim()){ var d = el("div", {"class":"err", style:"margin-top:8px"}, [el("b", {text:r.slow ? "โปรแกรมใช้เวลานานเกินไป" : !r.built ? "คอมไพล์ไม่ผ่าน" : r.ok ? "ข้อความทาง stderr" : "โปรแกรมหยุดด้วยข้อผิดพลาด"}), el("pre", {"class":"notranslate", translate:"no", text:txt || "exit code " + r.code})]), seen = {};
    E.slice(0, 4).forEach(function(e){ var k = e.file + e.line; if(seen[k]) return; seen[k] = 1; d.appendChild(el("button", {type:"button", "class":"b", text:"ไปที่ " + e.file + " บรรทัด " + e.line, onclick:function(){ goto(e.file, e.line); }})); }); box.appendChild(d); }
  box.appendChild(el("p", {"class":"st", text:(r.ok ? "สำเร็จ" : "ไม่สำเร็จ") + " · exit code " + r.code + " · รันโดย " + r.via}));
  if(last){ $("prevBox").hidden = false; $("prev").textContent = last; } last = (r.out + (r.ok ? "" : "\n" + txt)).trim() || "(ไม่มีผล)"; lines();
}
function run(){
  if(busy) return; busy = true; save(); var b = $("run"), box = $("res"); b.disabled = true; b.textContent = "กำลังรัน…"; box.innerHTML = ""; var s = el("div", {"class":"out st", text:"กำลังส่งโค้ดไปคอมไพล์…"}); box.appendChild(s);
  var p; try{ p = R.run(st.lang, st.files, cur(), {stdin:st.stdin}, function(){ s.textContent = "บริการแรกไม่ตอบ กำลังลองบริการที่สอง…"; }); }catch(e){ p = Promise.reject(Object.assign(e, {mine:true})); }
  p.then(show, function(e){ box.innerHTML = ""; box.appendChild(el("div", {"class":"err"}, [el("b", {text:e.mine ? "ยังรันไม่ได้" : navigator.onLine === false ? "ไม่ได้ต่ออินเทอร์เน็ต" : "บริการรันโค้ดไม่ตอบในตอนนี้"}), el("p", {style:"margin:4px 0 0", text:e.mine ? e.message : "โค้ดไม่หาย ลองใหม่ได้ภายหลัง (" + e.message + ")"}), e.mine ? null : el("button", {type:"button", "class":"b", text:"ลองใหม่", onclick:run})])); }).then(function(){ busy = false; b.disabled = false; b.textContent = "▶ รัน"; });
}
/* ลิงก์แชร์: โค้ดอยู่ในลิงก์เอง ไม่มีการเก็บที่ไหน */
function b64(u){ var s = ""; u.forEach(function(c){ s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function pipe(u, T){ return new Response(new Blob([u]).stream().pipeThrough(T)).arrayBuffer().then(function(a){ return new Uint8Array(a); }); }
function share(){ var d = JSON.stringify({l:st.lang, f:st.files.map(function(f){ return [f.name, f.code]; }), i:st.stdin}); if(!window.CompressionStream) return L.toast("เบราว์เซอร์นี้สร้างลิงก์ไม่ได้"); pipe(new TextEncoder().encode(d), new CompressionStream("deflate-raw")).then(function(u){ var x = location.href.split("#")[0] + "#s=" + b64(u); if(x.length > 30000) return L.toast("โค้ดยาวเกินไปสำหรับลิงก์"); L.copy(x, "คัดลอกลิงก์แล้ว โค้ดอยู่ในลิงก์นี้"); }); }
function opened(files, lang, stdin, note){ var had = L.get(key(lang), null); if(had) L.put("lab-prev-" + lang, JSON.stringify(had)); st = {lang:lang, files:files, cur:0, stdin:stdin || ""}; bad = {}; save(); paint(); var f = $("from"); f.hidden = false; f.textContent = note + " "; if(had) f.appendChild(el("button", {type:"button", "class":"b", text:"กลับไปโค้ดเดิมของฉัน", onclick:function(){ L.put(key(lang), L.get("lab-prev-" + lang, null) && JSON.stringify(L.get("lab-prev-" + lang, null))); f.hidden = true; load(lang); }})); history.replaceState(null, "", location.pathname + location.search); }
function fromHash(){
  var h = location.hash;
  if(h === "#open"){ var o = L.get("lab-open", null); L.put("lab-open", null); if(!o || !START[o.lang]) return false; opened(o.lang === "java" ? R.wrapJava(o.code) : [{name:"main" + R.LANGS[o.lang].ext, code:o.code}], o.lang, "", "เปิดจาก: " + o.title); return true; }
  if(h.indexOf("#s=") === 0 && window.DecompressionStream){ try{ var s = atob(h.slice(3).replace(/-/g, "+").replace(/_/g, "/")), u = Uint8Array.from(s, function(c){ return c.charCodeAt(0); }); pipe(u, new DecompressionStream("deflate-raw")).then(function(a){ var d = JSON.parse(new TextDecoder().decode(a)); if(!START[d.l] || !Array.isArray(d.f) || !d.f.length) throw 0; opened(d.f.slice(0, 30).map(function(x){ return {name:String(x[0]), code:String(x[1])}; }), d.l, String(d.i || ""), "เปิดจากลิงก์ที่แชร์ อ่านโค้ดก่อนรัน"); }).catch(function(){ L.toast("ลิงก์นี้เสียหรือไม่ครบ"); }); }catch(e){ L.toast("ลิงก์นี้เสียหรือไม่ครบ"); } }
  return false;
}
Object.keys(R.LANGS).forEach(function(k){ $("lang").appendChild(el("option", {value:k, text:R.LANGS[k].n})); });
$("lang").onchange = function(){ save(); last = ""; $("prevBox").hidden = true; $("res").innerHTML = '<div class="out st">กด ▶ รัน หรือ Ctrl + Enter</div>'; $("from").hidden = true; load(this.value); save(); };
$("run").onclick = run; $("share").onclick = share;
$("reset").onclick = function(){ if(!confirm("ล้างทุกแท็บของภาษานี้แล้วกลับไปตัวอย่างเริ่มต้นไหม")) return; st.files = fresh(st.lang); st.cur = 0; st.stdin = ""; bad = {}; save(); paint(); };
var tm = 0; $("src").addEventListener("input", function(){ cur().code = this.value; delete bad[cur().name]; lines(); clearTimeout(tm); tm = setTimeout(save, 300); });
$("src").addEventListener("scroll", sync); $("stdin").addEventListener("input", function(){ st.stdin = this.value; save(); });
var esc1 = false; $("src").addEventListener("keydown", function(e){
  if(e.key === "Escape"){ esc1 = true; return; } /* Esc แล้ว Tab = ออกจากช่องโค้ดด้วยคีย์บอร์ด */
  if(e.key === "Tab" && !esc1 && !e.ctrlKey && !e.altKey){ e.preventDefault(); var t = this, a = t.selectionStart, b = t.selectionEnd, v = t.value, s = v.lastIndexOf("\n", a - 1) + 1;
    if(a === b && !e.shiftKey) document.execCommand("insertText", false, "    "); else { var blk = v.slice(s, b), n = e.shiftKey ? blk.replace(/^( {1,4}|\t)/gm, "") : blk.replace(/^(?=.)/gm, "    "); t.setSelectionRange(s, b); document.execCommand("insertText", false, n); t.setSelectionRange(s, s + n.length); } }
  if(e.key === "Enter" && !e.ctrlKey && !e.metaKey){ var v2 = this.value, p = this.selectionStart, ln = v2.slice(v2.lastIndexOf("\n", p - 1) + 1, p), ind = /^\s*/.exec(ln)[0] + (/[{:(]\s*$/.test(ln) ? "    " : ""); if(ind){ e.preventDefault(); document.execCommand("insertText", false, "\n" + ind); } }
  if(e.key !== "Tab" && e.key !== "Shift") esc1 = false; });
document.addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.ctrlKey || e.metaKey)){ e.preventDefault(); run(); } });
var want = new URLSearchParams(location.search).get("lang"), sv = ""; try{ sv = localStorage.getItem("lab-lang"); }catch(e){}
if(!fromHash()) load(START[want] ? want : START[sv] ? sv : "java");
window.addEventListener("hashchange", fromHash);
})();
