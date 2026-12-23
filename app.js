const AREA_NAMES = {
  lawton: "Lawton & SW Oklahoma",
  okc: "OKC Metro & Southern Oklahoma",
  ntx: "North Texas"
};
const WARN_FLAGS = ["Cash only","Foreclosure litigation pending","Eviction on hold","Mold — waiver required to enter",
  "TX redemption rights","Fire damage","Fire damage — both homes","Slab plumbing/sewer work","No inspection contingency"];

let DEALS = [];
let LATEST = 2;
let UPDATED = null; // deals.json "updated" — anchors year inference for deadline text

// "passed" | "upcoming" | "unknown". If deadline.js failed to load, nothing is treated as passed
// (the board falls back to its original behaviour).
function deadlineStatus(d){
  return (window.DeadlineStatus && typeof window.DeadlineStatus.deadlineStatus === "function")
    ? window.DeadlineStatus.deadlineStatus(d, UPDATED) : "unknown";
}
const isPassed = d => deadlineStatus(d) === "passed";
const showPassed = () => { const el = $("showPassed"); return !!(el && el.checked); };

const $ = id => document.getElementById(id);
const money = n => n == null ? null : "$" + n.toLocaleString("en-US");

function spread(d){ return (d.value != null && d.price != null) ? d.value - d.price : null; }
function ppsf(d){ return (d.price && d.sqft) ? d.price / d.sqft : null; }

function card(d){
  const el = document.createElement("article");
  el.className = "card";
  const priceTxt = d.price != null ? money(d.price) : "Price not published";
  const sp = spread(d);
  const pp = ppsf(d);
  let meta = [];
  if (d.beds != null) meta.push(d.beds + " bd");
  if (d.baths != null) meta.push(d.baths + " ba");
  if (d.sqft) meta.push(d.sqft.toLocaleString() + " sqft");
  if (d.yearBuilt) meta.push("built " + d.yearBuilt);
  if (pp) meta.push("$" + Math.round(pp) + "/sqft");
  if (d.dom) meta.push(d.dom);
  const flags = (d.flags||[]).map(f =>
    `<span class="flag${WARN_FLAGS.includes(f) ? " warn" : ""}">${f}</span>`).join("");
  el.innerHTML = `
    <h3>${d.address}${d.sweep === LATEST ? '<span class="newbadge">NEW</span>' : ""}</h3>
    <div class="city">${d.city} · ${AREA_NAMES[d.area]||""} · ${d.type||""}</div>
    <div class="price">${priceTxt}<small>${d.priceLabel||""}</small></div>
    ${d.valueLabel ? `<div class="value">Value: <b>${d.valueLabel}</b>${sp ? ` — spread ≈ <b>${money(sp)}</b>` : ""}</div>` : ""}
    ${meta.length ? `<div class="meta">${meta.join(" · ")}</div>` : ""}
    ${d.deadline ? (isPassed(d)
        ? `<div class="deadline passed">Deadline passed — ${d.deadline}. Verify for a relist before acting.</div>`
        : `<div class="deadline">⏰ ${d.deadline}</div>`) : ""}
    ${d.priceDrop ? `<div class="drop">▼ ${d.priceDrop}</div>` : ""}
    <div class="notes">${d.notes||""}</div>
    ${flags ? `<div class="flags">${flags}</div>` : ""}
    <div class="links">${d.url ? `<a class="btn" href="${d.url}" target="_blank" rel="noopener">View listing (${d.source})</a>` : `<span class="small">Source: ${d.source} — no direct link in the sweep notes</span>`}</div>`;
  return el;
}

function render(){
  const q = $("q").value.trim().toLowerCase();
  const area = $("area").value, src = $("source").value;
  const maxp = $("maxprice").value ? +$("maxprice").value : null;
  const sort = $("sort").value;
  const hidePassed = !showPassed();
  let hiddenPassed = 0;
  let list = DEALS.filter(d => {
    if (area && d.area !== area) return false;
    if (src && d.source !== src) return false;
    if (maxp != null && (d.price == null || d.price > maxp)) return false;
    if (q){
      const hay = (d.address+" "+d.city+" "+(d.notes||"")+" "+(d.type||"")+" "+(d.flags||[]).join(" ")).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    // last, so the "hidden" note only counts auctions the other filters would have shown
    if (hidePassed && isPassed(d)) { hiddenPassed++; return false; }
    return true;
  });
  list.sort((a,b) => {
    if (sort === "priceAsc") return (a.price ?? 1e12) - (b.price ?? 1e12);
    if (sort === "priceDesc") return (b.price ?? -1) - (a.price ?? -1);
    if (sort === "sqft") return (ppsf(a) ?? 1e12) - (ppsf(b) ?? 1e12);
    return (spread(b) ?? -1) - (spread(a) ?? -1);
  });
  const grid = $("grid");
  grid.innerHTML = "";
  list.forEach(d => grid.appendChild(card(d)));
  $("count").textContent = list.length + " of " + DEALS.length + " properties shown" +
    (hiddenPassed ? " · " + hiddenPassed + " past-deadline auction" + (hiddenPassed === 1 ? "" : "s") + " hidden" : "");
}

function renderChanged(data){
  const fresh = DEALS.filter(d => d.sweep === LATEST && !isPassed(d));
  const drops = DEALS.filter(d => d.priceDrop && !isPassed(d));
  if (!fresh.length && !drops.length) return;
  let html = "";
  if (fresh.length){
    html += `<p><b>${fresh.length} new finds</b> in ${data.sweepLabel || "the latest sweep"}:</p><ul>` +
      fresh.map(d => `<li><b>${d.address}, ${d.city}</b> — ${d.price != null ? money(d.price) : "price n/a"} (${d.source})${d.priceDrop ? " · " + d.priceDrop : ""}</li>`).join("") + "</ul>";
  }
  if (drops.length){
    html += `<p style="margin-top:8px"><b>Price drops on the board:</b> ` +
      drops.map(d => `${d.address} (${d.priceDrop})`).join(" · ") + "</p>";
  }
  $("changedBody").innerHTML = html;
  $("changedStrip").hidden = false;
}

fetch("deals.json").then(r => r.json()).then(data => {
  DEALS = data.deals || [];
  LATEST = data.latestSweep || LATEST;
  UPDATED = data.updated || null;
  const sources = [...new Set(DEALS.map(d => d.source))].sort();
  sources.forEach(s => { const o = document.createElement("option"); o.value = s; o.textContent = s; $("source").appendChild(o); });
  $("updatedLine").textContent = "Board data updated " + (data.updated || "") + " · " + DEALS.length + " properties tracked.";
  renderChanged(data);
  render();
}).catch(() => { $("count").textContent = "Could not load deals.json"; });

["q","area","source","maxprice","sort","showPassed"].forEach(id => {
  if (!$(id)) return;
  $(id).addEventListener("input", render);
  $(id).addEventListener("change", render);
});
