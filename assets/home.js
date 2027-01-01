/* หน้าแรก: แถบหมวด อ่านต่อ และรายการหน้าของแต่ละหมวด · สร้างจากหัวข้อ .ds-group-title ที่มีในหน้า หมวดใหม่จึงขึ้นเอง */
(function(){
"use strict";
if(!window.LIB) return;
var el = LIB.el, wrap = document.querySelector(".wrap"), grid = wrap && wrap.querySelector(".book-grid"); if(!grid) return;
var groups = [], cur = null;
[].forEach.call(grid.children, function(n){ if(n.classList.contains("ds-group-title")){ cur = {name:n.textContent.trim(), head:n, cards:[]}; groups.push(cur); } else if(cur) cur.cards.push(n); });
function slug(s){ return s === "รายวิชาที่เรียน" ? "courses" : s.toLowerCase().replace(/[^a-z0-9\u0e00-\u0e7f]+/g, "-"); }
var side = el("nav", {"class":"home-side", "aria-label":"หมวด"}), body = el("div", {"class":"home-body"}), view = el("section", {"class":"home-view", "aria-live":"polite"}), cont = el("div", {});
document.body.classList.add("has-side"); wrap.insertBefore(side, grid); wrap.insertBefore(body, grid);
body.appendChild(cont); body.appendChild(view); body.appendChild(grid);
function btn(id, t, n){ return el("a", {href:"#" + id, "data-id":id}, [el("span", {text:t}), el("small", {text:String(n)})]); }
var total = groups.reduce(function(a, g){ return a + g.cards.length; }, 0);
side.appendChild(btn("all", "ทั้งหมด", total)); groups.forEach(function(g){ g.id = slug(g.name); side.appendChild(btn(g.id, g.name, g.cards.length)); });

/* อ่านต่อ */
var last = LIB.get("lib-last", [])[0];
if(last) cont.appendChild(el("a", {"class":"home-cont", href:encodeURI(last.u)}, [el("span", {}, [el("small", {text:"อ่านต่อ · " + ago(last.at)}), el("b", {text:last.t})]), el("span", {"class":"home-go", text:"เปิดต่อ"})]));
function ago(t){ var m = Math.round((Date.now() - t) / 60000); return m < 60 ? (m < 2 ? "เมื่อครู่" : m + " นาทีก่อน") : m < 1440 ? Math.round(m/60) + " ชั่วโมงก่อน" : Math.round(m/1440) + " วันก่อน"; }

/* รายการหน้าในหมวด */
var kind = "";
function list(g){
  view.innerHTML = ""; if(!window.LIB_CATALOG) return;
  var books = LIB_CATALOG.books.filter(function(b){ return b.g === g.name; }), P = LIB_CATALOG.pages;
  var kinds = ["สรุป","ข้อสอบ","ทวนความจำ"].filter(function(k){ return P.some(function(p){ return p.k === k && books.some(function(b){ return b.id === p.b; }); }); });
  if(kinds.length > 1) view.appendChild(el("div", {"class":"home-kinds", role:"group", "aria-label":"ชนิดของหน้า"}, [["","ทุกชนิด"]].concat(kinds.map(function(k){ return [k, k]; })).map(function(k){ return el("button", {type:"button", "aria-pressed":String(k[0] === kind), text:k[1], onclick:function(){ kind = k[0]; list(g); }}); })));
  books.forEach(function(b){
    var ps = P.filter(function(p){ return p.b === b.id && (!kind || p.k === kind); }); if(!ps.length) return;
    var rows = [], by = {};
    ps.forEach(function(p){ var key = p.w || p.d && !p.w && b.id === "statistics" ? p.w || p.d : p.w || "อื่น ๆ"; if(!by[key]){ by[key] = []; rows.push(key); } by[key].push(p); });
    var num = function(k){ var m = /(\d+)$/.exec(k); return k === "ภาพรวม" ? -1 : m ? +m[1] : 999; };
    if(ps.some(function(p){ return p.w; })) rows.sort(function(a, c){ return num(a) - num(c); });
    var box = el("details", {"class":"home-book"}, [el("summary", {}, [el("span", {"class":"home-ic", "aria-hidden":"true", text:b.icon}), el("b", {text:b.t}), el("small", {text:ps.length + " หน้า"})])]);
    if(books.length <= 2) box.open = true;
    rows.forEach(function(k){ box.appendChild(el("div", {"class":"home-row"}, [el("span", {"class":"home-wk", text:k}), el("ul", {}, by[k].map(function(p){ return el("li", {}, [el("a", {href:encodeURI(p.u), text:p.t}), el("small", {text:p.k})]); }))])); });
    box.appendChild(el("a", {"class":"home-hub", href:b.id + "/index.html", text:"เปิดสมุด " + b.t}));
    view.appendChild(box);
  });
}
function show(){
  var id = decodeURIComponent(location.hash.slice(1)) || "all", g = groups.find(function(x){ return x.id === id; }); if(!g) id = "all";
  [].forEach.call(side.children, function(a){ if(a.dataset.id === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  groups.forEach(function(x){ var on = !g || x === g; x.head.hidden = !on; x.cards.forEach(function(c){ c.hidden = !on; }); });
  cont.hidden = !!g; view.innerHTML = ""; kind = "";
  if(g){ LIB.catalog().then(function(){ list(g); }); body.appendChild(view); } 
}
window.addEventListener("hashchange", show); show();
})();
