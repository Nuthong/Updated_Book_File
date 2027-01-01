/* ชั้นกลางของห้องสมุด · ใส่ในทุกหน้าด้วย tools/apply_shell.py
   ทำงานสองช่วง: (1) ใน <head> ตั้งธีม/ตัวอักษรก่อนวาดหน้า (2) หลังโหลด สร้างแถบบน แผงตั้งค่า ค้นหา แจ้งปัญหา
   ไฟล์ที่ดาวน์โหลดไปเปิดเดี่ยว ๆ จะไม่มีชั้นนี้ และยังใช้งานได้ครบเหมือนเดิม */
(function(){
"use strict";
if(window.LIB) return;
var ME = document.currentScript, ASSETS = new URL(".", ME.src).href, ROOT = new URL("..", ASSETS).href;
var REPO = "https://github.com/Nuthong/Updated_Book_File";
var H = document.documentElement, FRAMED = false;
try{ FRAMED = window.self !== window.top; }catch(e){ FRAMED = true; }

/* ---------- ที่เก็บค่า ---------- */
function get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
function put(k, v){ try{ v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} }
function getJ(k, d){ try{ return JSON.parse(get(k)) || d; }catch(e){ return d; } }
var THEMES = [["white","ขาว","#ffffff","#1f2328"],["paper","กระดาษ","#f6f4ee","#2a2a26"],["sepia","ซีเปีย","#f1e7d0","#3b2f1e"],["grey","เทา","#dfe2e6","#22262b"],
              ["dark","มืด","#1b2028","#e8e5dc"],["black","มืดสนิท","#000000","#e9eaec"],["contrast","คมชัดสูง","#ffffff","#000000"],["auto","ตามเครื่อง","linear-gradient(90deg,#f6f4ee 50%,#1b2028 50%)","#8a5a00"]];
var DARK = {dark:1, black:1}, SIZES = ["xs","sm","md","lg","xl"], SIZE_TXT = ["เล็กมาก","เล็ก","ปกติ","ใหญ่","ใหญ่มาก"];
var mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : {matches:false};
var set = getJ("lib-set", null);
if(!set){ /* ครั้งแรก: รับค่าที่เคยตั้งไว้ในหน้าเดิม */
  var old = get("eab-theme") || get("book_theme");
  set = {theme: old === "dark" ? "dark" : old === "light" ? "paper" : "auto"};
}
if(!THEMES.some(function(t){ return t[0] === set.theme; })) set.theme = "auto";
var fs0 = get("eab-fontsize"); set.size = SIZES.indexOf(fs0) >= 0 ? fs0 : (SIZES.indexOf(set.size) >= 0 ? set.size : "md");
function save(){ put("lib-set", JSON.stringify(set)); }
function real(){ return set.theme === "auto" ? (mq.matches ? "dark" : "paper") : set.theme; }
var OWN_SIZE = !!document.querySelector('script[data-boot="view-prefs"]');

function applyLook(){
  var t = real(), mode = DARK[t] ? "dark" : "light";
  H.setAttribute("data-lib-theme", t);
  put("eab-theme", mode); put("book_theme", mode);
  if(H.getAttribute("data-theme") !== mode) H.setAttribute("data-theme", mode);
  H.setAttribute("data-lib-font", set.font || "default");
  H.setAttribute("data-lib-motion", set.still ? "off" : "on");
  put("eab-fontsize", set.size);
  if(OWN_SIZE) H.setAttribute("data-fontsize", set.size); else H.setAttribute("data-lib-zoom", set.size);
  var b = document.getElementById("themeToggleBtn") || document.getElementById("themeToggle");
  if(b && b.children.length === 0) b.textContent = mode === "dark" ? "☀️" : "🌙";
  ["fontDownBtn","fontUpBtn"].forEach(function(id, k){ var e = document.getElementById(id); if(e) e.disabled = set.size === SIZES[k ? 4 : 0]; });
}
applyLook();
if(mq.addEventListener) mq.addEventListener("change", function(){ if(set.theme === "auto"){ applyLook(); paintPanel(); } });
/* ปุ่ม 🌙 และ ก+/ก− เดิมของแต่ละหน้ายังใช้ได้: ตามค่าที่ปุ่มเหล่านั้นเปลี่ยน */
new MutationObserver(function(){
  var m = H.getAttribute("data-theme"), ch = false;
  if(m && m !== (DARK[real()] ? "dark" : "light")){
    if(m === "dark"){ set.light = set.theme === "auto" ? "paper" : set.theme; set.theme = "dark"; } else set.theme = set.light && !DARK[set.light] ? set.light : "paper";
    ch = true;
  }
  var z = OWN_SIZE && H.getAttribute("data-fontsize"); if(z && z !== set.size && SIZES.indexOf(z) >= 0){ set.size = z; ch = true; }
  if(ch){ save(); applyLook(); paintPanel(); }
}).observe(H, {attributes:true, attributeFilter:["data-theme","data-fontsize"]});
window.addEventListener("storage", function(e){ if(e.key === "lib-set"){ set = getJ("lib-set", set); applyLook(); paintPanel(); } });

/* ---------- เครื่องมือเล็ก ๆ ---------- */
function el(tag, attrs, kids){
  var e = document.createElement(tag);
  for(var k in (attrs || {})){ if(k === "text") e.textContent = attrs[k]; else if(k === "html") e.innerHTML = attrs[k]; else if(k.slice(0,2) === "on") e.addEventListener(k.slice(2), attrs[k]); else if(attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]); }
  (kids || []).forEach(function(c){ if(c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
  return e;
}
var ICON = {search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', lab:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>', set:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', rep:'<path d="M5 21V4h12l-2 4 2 4H5"/>', menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
function svg(n){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; }
function toast(t){ var o = document.querySelector(".lib-toast"); if(o) o.remove(); var e = el("div", {"class":"lib-ui lib-toast", role:"status", text:t}); document.body.appendChild(e); setTimeout(function(){ e.remove(); }, 3500); }
function script(src){ return new Promise(function(ok, no){ var s = el("script", {src:src}); s.onload = ok; s.onerror = function(){ s.remove(); no(new Error(src)); }; document.head.appendChild(s); }); }
var opener = null;
function shut(){ document.querySelectorAll(".lib-panel,.lib-back,.lib-search,.lib-menu").forEach(function(e){ e.remove(); }); setP = null; if(opener && opener.isConnected) opener.focus(); opener = null; }
function trap(box){ box.addEventListener("keydown", function(e){
  if(e.key !== "Tab") return; var f = [].filter.call(box.querySelectorAll("a[href],button,input,textarea"), function(x){ return !x.disabled && x.offsetParent && x.tabIndex >= 0; });
  if(!f.length) return; if(e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length-1].focus(); } else if(!e.shiftKey && document.activeElement === f[f.length-1]){ e.preventDefault(); f[0].focus(); } }); }
document.addEventListener("keydown", function(e){
  if(e.key === "Escape"){ if(pick) endPick(); else if(document.querySelector(".lib-panel,.lib-search,.lib-menu")){ e.stopPropagation(); shut(); } }
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !FRAMED){ e.preventDefault(); openSearch(); }
}, true);
function head(t){ return el("div", {"class":"lib-head"}, [el("h2", {text:t, role:"heading", "aria-level":"2"}), el("button", {type:"button", "class":"lib-btn", text:"ปิด", onclick:shut})]); }
function panel(t){ var was = document.activeElement; shut(); opener = was; var p = el("aside", {"class":"lib-ui lib-panel", role:"dialog", "aria-label":t}, [head(t)]); document.body.appendChild(p); trap(p); p.querySelector("button").focus(); return p; }

/* ---------- ตั้งค่า ---------- */
var setP = null, langBox = null;
function radio(list, cur, fn, cls){ var g = el("div", {role:"radiogroup", "class":cls || "lib-row"}); list.forEach(function(x){ g.appendChild(el("button", {type:"button", role:"radio", "class":"lib-btn", "data-v":x[0], "aria-checked":String(x[0] === cur), text:x[1], onclick:function(){ fn(x[0]); }})); }); return g; }
function openSet(){
  setP = null; var p = panel("ตั้งค่า"); setP = p;
  p.appendChild(el("h3", {text:"ธีม", role:"heading", "aria-level":"3"}));
  var g = el("div", {"class":"lib-themes", role:"radiogroup", "aria-label":"ธีม"});
  THEMES.forEach(function(t){ g.appendChild(el("button", {type:"button", role:"radio", "data-theme-v":t[0], onclick:function(){ set.theme = t[0]; save(); applyLook(); paintPanel(); }}, [el("i", {style:"background:" + t[2] + ";color:" + (t[0] === "auto" ? "transparent" : t[3]), "aria-hidden":"true", text:"กข"}), t[1]])); });
  p.appendChild(g);
  p.appendChild(el("h3", {text:"ขนาดตัวอักษร", role:"heading", "aria-level":"3"}));
  p.appendChild(el("div", {"class":"lib-row"}, [
    el("button", {type:"button", "class":"lib-btn", "data-z":"-1", "aria-label":"ลดขนาดตัวอักษร", text:"ก−", onclick:function(){ size(-1); }}),
    el("span", {"data-zt":"", role:"status", style:"min-width:80px;text-align:center"}),
    el("button", {type:"button", "class":"lib-btn", "data-z":"1", "aria-label":"เพิ่มขนาดตัวอักษร", text:"ก+", onclick:function(){ size(1); }})]));
  p.appendChild(el("h3", {text:"แบบอักษร", role:"heading", "aria-level":"3"}));
  var f = radio([["default","ค่าเริ่มต้น"],["loopless","ไม่มีหัว"],["looped","มีหัว"]], set.font || "default", function(v){ set.font = v; save(); applyLook(); paintPanel(); }); f.setAttribute("data-fonts", ""); f.setAttribute("aria-label", "แบบอักษร"); p.appendChild(f);
  p.appendChild(el("h3", {text:"การเคลื่อนไหว", role:"heading", "aria-level":"3"}));
  p.appendChild(el("button", {type:"button", "class":"lib-btn", "data-still":"", text:"ลดการเคลื่อนไหว", onclick:function(){ set.still = !set.still; save(); applyLook(); paintPanel(); }}));
  p.appendChild(el("h3", {text:"ภาษาเริ่มต้น", role:"heading", "aria-level":"3"}));
  langBox = el("div", {}); p.appendChild(langBox); paintLang();
  p.appendChild(el("h3", {text:"เริ่มใหม่", role:"heading", "aria-level":"3"}));
  p.appendChild(el("button", {type:"button", "class":"lib-btn wide", text:"กลับค่าเริ่มต้นทั้งหมด", onclick:function(){ var l = set.lang; set = {theme:"auto", size:"md"}; save(); applyLook(); paintPanel(); if(l) setLang(""); }}));
  p.appendChild(el("p", {"class":"lib-note", text:"ค่าที่ตั้งใช้กับทุกหน้าของห้องสมุด และเก็บในเบราว์เซอร์เครื่องนี้ ความคืบหน้าของบทเรียนไม่หายเมื่อกลับค่าเริ่มต้น"}));
  paintPanel();
}
function size(d){ var i = Math.max(0, Math.min(4, SIZES.indexOf(set.size) + d)); set.size = SIZES[i]; save(); applyLook(); paintPanel(); }
function paintPanel(){
  if(!setP) return;
  setP.querySelectorAll("[data-theme-v]").forEach(function(b){ b.setAttribute("aria-checked", String(b.dataset.themeV === set.theme)); });
  var i = SIZES.indexOf(set.size); setP.querySelector("[data-zt]").textContent = SIZE_TXT[i];
  setP.querySelector('[data-z="-1"]').disabled = i === 0; setP.querySelector('[data-z="1"]').disabled = i === 4;
  setP.querySelectorAll("[data-fonts] button").forEach(function(b){ b.setAttribute("aria-checked", String(b.dataset.v === (set.font || "default"))); });
  setP.querySelector("[data-still]").setAttribute("aria-pressed", String(!!set.still));
}

/* ---------- ภาษา (Google Translate) ---------- */
var NATIVE = ["en","ja","th"]; /* หน้า /makerecall บางหน้ามีฉบับอังกฤษ/ญี่ปุ่นในตัว */
function langName(c){ var l = (window.LIB_LANGS || []).find(function(x){ return x[0] === c; }); return (set.langName && set.lang === c && set.langName) || (l && (l[2] || l[1])) || c; }
function paintLang(){
  langBox.innerHTML = "";
  langBox.appendChild(el("div", {"class":"lib-spot", translate:"no", text:"ตอนนี้: " + (set.lang ? langName(set.lang) : "ไทย (ต้นฉบับ)")}));
  var inp = el("input", {"class":"lib-in", type:"search", placeholder:"ค้นหาภาษา เช่น English, 日本語, ລາວ", "aria-label":"ค้นหาภาษา", style:"margin-top:8px"}), list = el("div", {"class":"lib-list", role:"radiogroup", "aria-label":"ภาษา", translate:"no"});
  langBox.appendChild(inp); langBox.appendChild(list);
  langBox.appendChild(el("p", {"class":"lib-note", text:"ภาษาอื่นแปลด้วยเครื่องโดย Google Translate ต้องต่ออินเทอร์เน็ต ข้อความในหน้าจะถูกส่งไปที่ Google และคำแปลอาจผิด โค้ดและสูตรไม่ถูกแปล"}));
  function row(c, name, sub){ return el("button", {type:"button", role:"radio", "aria-checked":String((set.lang || "") === c), onclick:function(){ set.langName = c ? name : ""; setLang(c); }}, [name, el("span", {text:sub})]); }
  function draw(){
    var q = inp.value.trim().toLowerCase(), L = (window.LIB_LANGS || []).map(function(x){ var n = x[2]; try{ n = new Intl.DisplayNames([x[0]], {type:"language", fallback:"none"}).of(x[0]) || n; if(!Intl.DisplayNames.supportedLocalesOf(x[0]).length) n = x[2]; }catch(e){} var th = ""; try{ th = new Intl.DisplayNames(["th"], {type:"language", fallback:"none"}).of(x[0]) || ""; }catch(e){} return [x[0], n || x[1], x[1], th]; });
    var top = ["en","ja","zh-CN","ko","lo","my","km","vi"];
    L = L.filter(function(x){ return x[0] !== "th" && (!q || x.join(" ").toLowerCase().indexOf(q) >= 0); });
    if(!q) L.sort(function(a, b){ var i = top.indexOf(a[0]), j = top.indexOf(b[0]); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
    list.innerHTML = ""; if(!q || "ไทย thai".indexOf(q) >= 0) list.appendChild(row("", "ไทย (ต้นฉบับ)", "Thai"));
    L.forEach(function(x){ list.appendChild(row(x[0], x[1], x[2])); });
    if(!list.children.length) list.appendChild(el("p", {"class":"lib-note", style:"padding:10px", text:"ไม่พบภาษานี้"}));
  }
  inp.addEventListener("input", draw);
  if(window.LIB_LANGS) draw(); else script(ASSETS + "langs.js").then(draw, function(){ list.textContent = "โหลดรายชื่อภาษาไม่ได้"; });
}
function clearCookie(){ var dead = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"; document.cookie = dead; document.cookie = dead + "; domain=" + location.hostname; document.cookie = dead + "; domain=." + location.hostname; }
function setLang(c){ set.lang = c; if(!c) set.langName = ""; save(); clearCookie(); if(typeof TOPICS !== "undefined" || NATIVE.indexOf(c) >= 0) put("eab-recall-lang", NATIVE.indexOf(c) >= 0 ? c : "th"); location.reload(); }
function builtIn(){ var b = document.getElementById("langToggle"); return b && b.querySelector("[data-lang]") ? b : null; }
function startLang(){
  if(!set.lang || FRAMED) return;
  var own = builtIn(); if(own && own.querySelector('[data-lang="' + set.lang + '"]')) { var on = own.querySelector('[data-lang="' + set.lang + '"]'); if(!on.classList.contains("active") && on.getAttribute("aria-pressed") !== "true" && !sessionStorage.getItem("lib-own-lang")){ sessionStorage.setItem("lib-own-lang", "1"); on.click(); } return; }
  var bar = el("div", {"class":"lib-ui lib-trbar notranslate", translate:"no", role:"status"}, [el("span", {text:"กำลังแปลหน้านี้…"})]), b = document.querySelector(".lib-bar"); b.parentNode.insertBefore(bar, b.nextSibling);
  function say(t, retry){ bar.innerHTML = ""; bar.appendChild(el("span", {text:t})); if(retry) bar.appendChild(el("button", {type:"button", "class":"lib-btn", text:"ลองใหม่", onclick:function(){ location.reload(); }})); bar.appendChild(el("button", {type:"button", "class":"lib-btn", text:"ดูต้นฉบับภาษาไทย · Thai original", onclick:function(){ setLang(""); }})); }
  guard();
  window.libGT = function(){
    var box = el("div", {id:"libGT", "class":"lib-ui", style:"display:none"}); document.body.appendChild(box);
    new google.translate.TranslateElement({pageLanguage:H.lang && H.lang.slice(0,2) || "th", autoDisplay:false}, "libGT");
    var n = 0, t = setInterval(function(){
      var s = document.querySelector("#libGT select");
      if(s && s.options.length > 1){ if(s.value !== set.lang){ s.value = set.lang; s.dispatchEvent(new Event("change", {bubbles:true})); } }
      if(/translated-(ltr|rtl)/.test(H.className)){ clearInterval(t); H.dir = /translated-rtl/.test(H.className) ? "rtl" : "ltr"; say("แปลด้วยเครื่องโดย Google Translate อาจมีคำผิด · Machine translation, may contain errors"); if(window.scrollY < 80) scrollTo(0, 0); }
      else if(++n > 60){ clearInterval(t); say("แปลหน้านี้ไม่ได้ในตอนนี้ แสดงต้นฉบับภาษาไทย", true); }
    }, 250);
  };
  script("https://translate.google.com/translate_a/element.js?cb=libGT").catch(function(){ say("ต่อบริการแปลไม่ได้ แสดงต้นฉบับภาษาไทย", true); });
}
/* โค้ด สูตร และช่องที่ตรวจคำตอบด้วยข้อความ ต้องไม่ถูกแปล */
var KEEP = "pre,code,kbd,samp,.katex,.code-block,svg,textarea,.lib-brand-x,.calc-display,.CodeMirror";
function guard(root){ (root || document).querySelectorAll(KEEP).forEach(function(e){ if(!e.classList.contains("notranslate") && e.classList){ e.classList.add("notranslate"); e.setAttribute("translate", "no"); } }); }

/* ---------- ค้นหา ---------- */
function norm(s){ return String(s).toLowerCase().normalize("NFC"); }
function find(q, max){
  var w = norm(q).split(/\s+/).filter(Boolean), out = []; if(!w.length) return out;
  LIB_CATALOG.pages.forEach(function(p){
    var t = norm(p.t + " " + p.c + " " + p.k + " " + (p.d || "")), hit = [], sc = 0;
    for(var i=0;i<w.length;i++){ if(norm(p.t).indexOf(w[i]) >= 0) sc += 5; else if(t.indexOf(w[i]) >= 0) sc += 3; else { var h = p.h.filter(function(x){ return norm(x).indexOf(w[i]) >= 0; }); if(!h.length) return; sc += 1; hit = hit.concat(h); } }
    if(!hit.length) hit = p.h.filter(function(x){ return w.some(function(y){ return norm(x).indexOf(y) >= 0; }); });
    out.push([sc + Math.min(hit.length, 3) / 4, p, hit.slice(0, 3)]);
  });
  return out.sort(function(a, b){ return b[0] - a[0]; }).slice(0, max || 40);
}
function catalog(){ return window.LIB_CATALOG ? Promise.resolve() : script(ASSETS + "catalog.js"); }
function openSearch(){
  var was = document.activeElement; shut(); opener = was;
  var back = el("div", {"class":"lib-ui lib-back", onclick:shut}), inp = el("input", {"class":"lib-in", type:"search", placeholder:"ค้นหาบทเรียน หัวข้อ หรือวิชา", "aria-label":"ค้นหา"}), res = el("div", {"class":"lib-res", "aria-live":"polite"});
  var box = el("div", {"class":"lib-ui lib-search", role:"dialog", "aria-modal":"true", "aria-label":"ค้นหา"}, [head("ค้นหา"), inp, res]);
  document.body.appendChild(back); document.body.appendChild(box); trap(box); inp.focus();
  function draw(){
    res.innerHTML = ""; if(!window.LIB_CATALOG) return; var q = inp.value.trim();
    if(!q){ res.appendChild(el("p", {"class":"lib-note", text:"ค้นได้จากชื่อหน้าและหัวข้อย่อยของ " + LIB_CATALOG.pages.length + " หน้า"})); return; }
    var r = find(q); if(!r.length) res.appendChild(el("p", {"class":"lib-note", text:"ไม่พบ ลองใช้คำสั้นลงหรือคำภาษาอังกฤษ"}));
    r.forEach(function(x){ res.appendChild(el("a", {href:ROOT + encodeURI(x[1].u)}, [el("b", {text:x[1].t}), el("small", {text:x[1].c + " · " + x[1].k + (x[2].length ? " · หัวข้อ: " + x[2].join(", ") : "")})])); });
  }
  inp.addEventListener("input", draw); inp.addEventListener("keydown", function(e){ if(e.key === "Enter"){ var a = res.querySelector("a"); if(a) a.click(); } });
  catalog().then(draw, function(){ res.textContent = "โหลดรายการค้นหาไม่ได้"; });
}

/* ---------- แจ้งปัญหา ---------- */
var pick = null, KINDS = ["เนื้อหาไม่ถูก","บัก","ใช้งานยาก","ขอเพิ่ม"];
var SPOT = "pre,table,figure,.callout,.game-card,.sub-item,.q-prompt,.diagram-block,.image-block,.chapter-card,.book-card,.item,p,li,h1,h2,h3,h4,button,label,input,select,textarea";
function target(e){ var t = e.target; if(!(t instanceof Element) || t.closest(".lib-ui")) return null; return t.closest(SPOT) || t.closest(".q-card,.section-card,header,main") || t; }
function startPick(){
  shut(); document.querySelectorAll(".lib-hot").forEach(function(x){ x.classList.remove("lib-hot"); });
  var bar = el("div", {"class":"lib-ui lib-pickbar", role:"region", "aria-label":"เลือกจุดที่มีปัญหา"}, [el("span", {text:"แตะส่วนที่มีปัญหา"}), el("button", {type:"button", "class":"lib-btn", text:"ทั้งหน้า", onclick:function(){ endPick(); openForm(null); }}), el("button", {type:"button", "class":"lib-btn", text:"ยกเลิก", onclick:endPick})]);
  document.body.appendChild(bar); bar.querySelector("button").focus({preventScroll:true}); var hot = null;
  function over(e){ var t = target(e); if(hot) hot.classList.remove("lib-hot"); hot = t; if(t) t.classList.add("lib-hot"); }
  function stop(e){ if(target(e)){ e.preventDefault(); e.stopImmediatePropagation(); } }
  function click(e){ var t = target(e); if(!t) return; stop(e); endPick(); openForm(t); }
  function key(e){ if(e.key === "Enter" || e.key === " "){ if(target(e)) click(e); } }
  pick = {bar:bar, off:function(){ if(hot) hot.classList.remove("lib-hot"); document.removeEventListener("mouseover", over, true); document.removeEventListener("focusin", over, true); window.removeEventListener("click", click, true); window.removeEventListener("keydown", key, true); ["mousedown","pointerdown","mouseup","pointerup"].forEach(function(n){ window.removeEventListener(n, stop, true); }); }};
  document.addEventListener("mouseover", over, true); document.addEventListener("focusin", over, true); window.addEventListener("click", click, true); window.addEventListener("keydown", key, true);
  ["mousedown","pointerdown","mouseup","pointerup"].forEach(function(n){ window.addEventListener(n, stop, true); });
}
function endPick(){ if(pick){ pick.off(); pick.bar.remove(); pick = null; } }
function path(e){ var out = []; while(e && e !== document.body && out.length < 6){ if(e.id){ out.unshift("#" + e.id); break; } var t = e.tagName.toLowerCase(), n = 1, s = e; while((s = s.previousElementSibling)) if(s.tagName === e.tagName) n++; out.unshift(t + ":nth-of-type(" + n + ")"); e = e.parentElement; } return out.join(" > "); }
function words(e, n){ var t = (e.innerText || e.value || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n) + "…" : t; }
function pageName(){ return document.title.trim() || "ห้องสมุด"; }
function here(){ var u = location.href.split("#")[0]; return u.indexOf(ROOT) === 0 ? decodeURI(u.slice(ROOT.length)) || "index.html" : location.pathname; }
function spotOf(e){
  if(!e) return {where:"ทั้งหน้า", css:"", text:""};
  var card = e.closest(".q-card,.section-card"), qn = card && /^qcard_(\d+)$/.exec(card.id), h = card && !qn && card.querySelector("h2,h3,.q-number,.q-num,.q-head"), t = qn ? "ข้อ " + (+qn[1] + 1) + " (ลำดับในไฟล์)" : h ? words(h, 60) : "";
  if(!t){ var all = document.querySelectorAll("h1,h2,h3"); [].forEach.call(all, function(x){ if(!x.closest(".lib-ui") && (x.compareDocumentPosition(e) & 4 || x === e)) t = words(x, 60); }); }
  return {where:t, css:path(e), text:words(e, 180)};
}
function openForm(e){
  var s = spotOf(e), kind = "", p = panel("แจ้งปัญหา");
  p.appendChild(el("h3", {text:"จุดที่เลือก", role:"heading", "aria-level":"3"}));
  p.appendChild(el("div", {"class":"lib-spot"}, [el("b", {text:pageName()}), el("div", {text:s.where}), s.text ? el("small", {text:"“" + s.text + "”"}) : null]));
  p.appendChild(el("div", {"class":"lib-row", style:"margin-top:8px"}, [el("button", {type:"button", "class":"lib-btn", text:"เลือกจุดใหม่", onclick:startPick})]));
  p.appendChild(el("h3", {text:"เป็นปัญหาแบบไหน", role:"heading", "aria-level":"3"}));
  var k = radio(KINDS.map(function(x){ return [x, x]; }), "", function(v){ kind = v; k.querySelectorAll("button").forEach(function(b){ b.setAttribute("aria-checked", String(b.dataset.v === v)); }); ready(); }, "lib-kinds"); k.setAttribute("aria-label", "ประเภทปัญหา"); p.appendChild(k);
  p.appendChild(el("h3", {text:"เล่าสั้น ๆ", role:"heading", "aria-level":"3"}));
  var tx = el("textarea", {"class":"lib-in", "aria-label":"รายละเอียด", placeholder:"เช่น ชื่อในตารางสะกดผิด ควรเป็น…"}); tx.addEventListener("input", ready); p.appendChild(tx);
  var ck = el("input", {type:"checkbox", id:"libDev", style:"width:20px;height:20px"}); p.appendChild(el("label", {"for":"libDev", "class":"lib-row", style:"margin-top:10px;min-height:32px"}, [ck, "แนบขนาดจอและเบราว์เซอร์"]));
  var go = el("button", {type:"button", "class":"lib-btn main wide", style:"margin-top:14px", text:"ไปส่งที่ GitHub", onclick:send}); p.appendChild(go);
  p.appendChild(el("button", {type:"button", "class":"lib-btn wide", style:"margin-top:8px", text:"คัดลอกข้อความแทน", onclick:function(){ copy(title() + "\n\n" + body(), "คัดลอกแล้ว"); }}));
  p.appendChild(el("p", {"class":"lib-note", text:"ปุ่มแรกเปิดหน้า GitHub ที่กรอกข้อความให้แล้ว ต้องมีบัญชี GitHub และกดส่งอีกครั้ง คำร้องเป็นสาธารณะ อย่าใส่ข้อมูลส่วนตัว"}));
  p.appendChild(el("a", {"class":"lib-btn wide", style:"margin-top:8px", target:"_blank", rel:"noopener", href:REPO + "/issues", text:"ดูคำร้องทั้งหมด"}));
  function ready(){ go.disabled = !(kind && tx.value.trim()); }
  function title(){ return "[" + (kind || "แจ้งปัญหา") + "] " + pageName().slice(0, 90); }
  function body(){ return tx.value.trim() + "\n\n---\n- หน้า: `" + here() + "`\n- หัวข้อ: " + (s.where || "-") + (s.text ? "\n- ข้อความตรงจุด: " + s.text.replace(/[`<>@]/g, " ") : "") + (s.css ? "\n- ตำแหน่ง: `" + s.css + "`" : "") + (set.lang ? "\n- ภาษาที่แปล: " + set.lang : "") + (ck.checked ? "\n- จอ: " + innerWidth + "×" + innerHeight + " · ธีม " + real() + " · อักษร " + set.size + "\n- เบราว์เซอร์: " + navigator.userAgent : ""); }
  function send(){ var u = REPO + "/issues/new?title=" + encodeURIComponent(title()) + "&body=" + encodeURIComponent(body()); if(u.length > 7500) return copy(title() + "\n\n" + body(), "ข้อความยาวเกินไป คัดลอกไว้แล้ว นำไปวางในหน้าที่เปิดได้เลย", REPO + "/issues/new"); window.open(u, "_blank", "noopener"); }
  ready();
}
function copy(t, msg, url){ function done(){ toast(msg); if(url) window.open(url, "_blank", "noopener"); } if(navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, old); else old(); function old(){ var a = el("textarea", {style:"position:fixed;opacity:0"}); a.value = t; document.body.appendChild(a); a.select(); try{ document.execCommand("copy"); done(); }catch(e){ toast("คัดลอกไม่ได้"); } a.remove(); } }

/* ---------- ลองรันโค้ดจากบทเรียน ---------- */
function codeLang(pre, code){
  if(/springframework|jakarta\.|javax\.servlet|@RestController|@Entity/.test(code)) return "";
  if(/^\s*#include\s*[<"]/m.test(code) && /\bmain\s*\(/.test(code)) return /#include\s*<(iostream|vector|string|algorithm)>/.test(code) ? "cpp" : "c";
  if(/System\.out\.print|public static void main/.test(code)) return "java";
  return "";
}
function addRun(){
  if(/\/lab\//.test(location.pathname)) return;
  document.querySelectorAll("pre").forEach(function(pre){
    if(pre.dataset.libRun || pre.closest(".lib-ui,.q-card,.game-card,.osx,.sub-item,.rx,[id^=sitem_],.answer-block")) return;
    pre.dataset.libRun = "1"; var code = pre.textContent, L = codeLang(pre, code); if(!L) return;
    var raw = code.split("\n").filter(function(l){ return !/^\s*\/\/ [▶✗]/.test(l); }).join("\n").trim() + "\n";
    pre.parentNode.insertBefore(el("div", {"class":"lib-ui lib-run"}, [el("button", {type:"button", "class":"lib-btn", text:"คัดลอก", onclick:function(){ copy(raw, "คัดลอกโค้ดแล้ว"); }}), el("button", {type:"button", "class":"lib-btn", text:"▶ ลองรัน", onclick:function(){ put("lab-open", JSON.stringify({lang:L, code:raw, from:here(), title:pageName()})); window.open(ROOT + "lab/index.html#open", "_blank"); }})]), pre);
  });
}

/* ---------- แถบบนและอ่านต่อ ---------- */
function items(){ var lab = /\/lab\//.test(location.pathname); return [["search","ค้นหา",openSearch],["lab","Code Lab",ROOT + "lab/index.html"],["set","ตั้งค่า",openSet],["rep","แจ้งปัญหา",startPick]].map(function(x){ return typeof x[2] === "string" ? el("a", {"class":"lib-b", href:x[2], "aria-current":lab ? "page" : null, html:svg(x[0]) + "<span>" + x[1] + "</span>"}) : el("button", {type:"button", "class":"lib-b", html:svg(x[0]) + "<span>" + x[1] + "</span>", onclick:function(){ var f = x[2]; f(); }}); }); }
function remember(){
  var h = here(); if(/(^|\/)index\.html$/.test(h) && !/^(kana_quiz|7habits)\//.test(h) || /^lab\//.test(h) || !/\.html$/.test(h)) return;
  var L = getJ("lib-last", []).filter(function(x){ return x.u !== h; }); L.unshift({u:h, t:pageName(), at:Date.now()}); put("lib-last", JSON.stringify(L.slice(0, 12)));
}
function start(){
  if(FRAMED) return;
  applyLook();
  var bar = el("nav", {"class":"lib-ui lib-bar", "aria-label":"เมนูห้องสมุด"}, [el("a", {"class":"lib-brand", href:ROOT + "index.html", text:"ห้องสมุด"})].concat(items()));
  var skip = document.body.querySelector(":scope > .a11y-skip"); document.body.insertBefore(bar, skip ? skip.nextSibling : document.body.firstChild);
  var fab = el("button", {type:"button", "class":"lib-ui lib-fab", "aria-label":"เมนูห้องสมุด", html:svg("menu"), onclick:function(){ if(document.querySelector(".lib-menu")) return shut(); shut(); opener = fab; var m = el("div", {"class":"lib-ui lib-menu", role:"group", "aria-label":"เมนูห้องสมุด"}, items().concat([el("button", {type:"button", "class":"lib-b", text:"↑ บนสุด", onclick:function(){ shut(); scrollTo(0, 0); }})])); document.body.appendChild(m); m.querySelector("button").focus(); }});
  document.body.appendChild(fab);
  if(window.IntersectionObserver) new IntersectionObserver(function(r){ fab.classList.toggle("on", !r[0].isIntersecting); }).observe(bar);
  document.addEventListener("click", function(e){ var m = document.querySelector(".lib-menu"); if(m && !m.contains(e.target) && !fab.contains(e.target)) m.remove(); });
  remember(); addRun(); startLang();
  var t = 0; new MutationObserver(function(){ if(!t) t = setTimeout(function(){ t = 0; addRun(); if(set.lang) guard(); }, 250); }).observe(document.body, {childList:true, subtree:true});
}
window.LIB = {root:ROOT, assets:ASSETS, get:getJ, put:put, el:el, toast:toast, copy:copy, catalog:catalog, openSearch:openSearch, openSettings:openSet, report:startPick, settings:function(){ return set; }};
if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
