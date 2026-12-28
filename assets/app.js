/* HS & AHTN code finder — DOM wiring. Logic lives in finder.js. All text set via textContent. */
(function () {
  "use strict";
  var F = window.HSFinder;
  var KEY = "omsme-hsfinder-v1";
  var $ = function (id) { return document.getElementById(id); };

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY) || "{}"); return { market: s.market === "PH" ? "PH" : "IN", short: Array.isArray(s.short) ? s.short : [] }; }
    catch (e) { return { market: "IN", short: [] }; }
  }
  var state = load();
  var COV = F.coverage();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode: keep in memory */ } }

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function cur() { return state.market === "PH" ? "PHP" : "INR"; }
  function schedule() { return state.market === "PH" ? "AHTN" : "ITC-HS"; }

  // The page states the coverage counts as static text; re-assert them from the data so they cannot drift.
  function setAll(cls, text) { document.querySelectorAll("." + cls).forEach(function (n) { n.textContent = text; }); }
  setAll("cov-sub", COV.subheadings + " HS 2022 six-digit subheadings");
  setAll("cov-ch", COV.chapters + " chapters");

  // ---- market ----
  var segs = document.querySelectorAll("[data-market]");
  function paintMarket() {
    segs.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-market") === state.market)); });
    $("rodtep-card").hidden = state.market !== "IN";
    $("short-line-h").textContent = schedule() + " line";
    document.querySelectorAll(".cursym").forEach(function (n) { n.textContent = state.market === "PH" ? "₱" : "₹"; });
    var sel = $("f-dest"); sel.textContent = "";
    F.agreements(state.market).forEach(function (a, i) { var o = el("option", null, a.dest); o.value = String(i); sel.appendChild(o); });
    renderFta(); renderShort(); runSearch();
  }
  segs.forEach(function (b) { b.addEventListener("click", function () { state.market = b.getAttribute("data-market"); save(); paintMarket(); }); });

  // ---- search ----
  function resultItem(r) {
    var li = el("li", "result");
    var top = el("div", "rtop");
    top.appendChild(el("span", "code", r.code));
    top.appendChild(el("span", "rp", r.p));
    li.appendChild(top);
    li.appendChild(el("div", "rd", r.d));
    li.appendChild(el("div", "rch", "Chapter " + r.chapter + " · " + r.chapterTitle));
    var ask = el("p", "ask"); ask.appendChild(el("strong", null, "Decides it: ")); ask.appendChild(document.createTextNode(r.a)); li.appendChild(ask);
    var det = el("details", "chnote"); det.appendChild(el("summary", null, "Chapter " + r.chapter + " note")); det.appendChild(el("p", null, r.chapterNote)); li.appendChild(det);
    li.appendChild(el("p", "fine", "8-digit line: pick it under " + r.code + " in the current " + schedule() + " schedule."));
    var btn = el("button", "btn ghost small", inShort(r.hs) ? "In shortlist" : "Add to shortlist");
    btn.type = "button"; btn.disabled = inShort(r.hs);
    btn.addEventListener("click", function () {
      if (inShort(r.hs)) return;
      state.short.push({ hs: r.hs, code: r.code, p: r.p, chapter: r.chapter, line: "", note: "" });
      save(); renderShort(); btn.textContent = "In shortlist"; btn.disabled = true;
    });
    li.appendChild(btn);
    return li;
  }

  // A no-match has to say so in the list itself: an empty list reads as "your product has no code".
  function noMatchItem(res, q) {
    var li = el("li", "note nomatch");
    var p = el("p");
    p.appendChild(el("strong", null, "Not in this tool's subset. "));
    p.appendChild(document.createTextNode(res.mode === "nocode"
      ? "No subheading beginning " + F.formatCode(q) + " is among the " + COV.subheadings + " subheadings described here. The code may still be a valid one."
      : "None of the " + COV.subheadings + " subheadings described here matches those words. That does not mean your product has no HS code — every traded good has one, and most of the HS is outside this subset."));
    li.appendChild(p);
    var p2 = el("p", null, res.mode === "nocode"
      ? "Confirm it in the official nomenclature: "
      : "Try simpler words first — the material (cotton, steel, bamboo) or the product type (shirt, basket, oil). If it is still not here, consult the official nomenclature rather than the nearest code that looks close: ");
    var a = el("a", null, "official sources"); a.href = "#sources";
    p2.appendChild(a); p2.appendChild(document.createTextNode("."));
    li.appendChild(p2);
    return li;
  }

  function runSearch() {
    var q = $("q").value, res = F.search(q), list = $("results"), st = $("find-status");
    list.textContent = "";
    if (res.mode === "empty") { st.textContent = "Type what the product is, what it is made of, and how it is processed."; return; }
    res.results.forEach(function (r) { list.appendChild(resultItem(r)); });
    if (!res.results.length) {
      list.appendChild(noMatchItem(res, q));
      st.textContent = "No match in this tool's subset of " + COV.subheadings + " subheadings — see the note below.";
    } else st.textContent = res.results.length + " candidate" + (res.results.length > 1 ? "s" : "") + (res.mode === "code" ? " under " + F.formatCode(q) : ", best match first") + "." + (res.unmatched.length ? " No match for: " + res.unmatched.join(", ") + "." : "");
  }
  $("find-form").addEventListener("submit", function (e) { e.preventDefault(); runSearch(); });
  var tmr; $("q").addEventListener("input", function () { clearTimeout(tmr); tmr = setTimeout(runSearch, 150); });

  // ---- check ----
  $("check-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var c = F.checkCode($("code").value), body = $("check-body");
    $("check-error").textContent = c.errors.join(" ");
    body.textContent = "";
    $("check-table").hidden = !c.ok;
    c.levels.forEach(function (lv) {
      var tr = el("tr"); var th = el("td"); th.appendChild(el("strong", null, lv.level)); th.appendChild(el("div", "fine", lv.code));
      tr.appendChild(th); tr.appendChild(el("td", null, lv.text)); body.appendChild(tr);
    });
    $("check-hint").textContent = c.line ? "Decides it: " + c.line.a : (c.ok ? "" : "");
  });

  // ---- shortlist ----
  function inShort(hs) { return state.short.some(function (s) { return s.hs === hs; }); }
  function renderShort() {
    var body = $("short-body"); body.textContent = "";
    $("short-table").hidden = !state.short.length;
    $("short-empty").hidden = !!state.short.length;
    state.short.forEach(function (s, i) {
      var tr = el("tr");
      tr.appendChild(el("td", "code", s.code));
      var lineIn = el("input"); lineIn.type = "text"; lineIn.value = s.line; lineIn.inputMode = "numeric";
      lineIn.setAttribute("aria-label", schedule() + " 8-digit line for " + s.code); lineIn.placeholder = s.code + ".__";
      lineIn.addEventListener("change", function () { s.line = lineIn.value.trim(); save(); });
      var td1 = el("td"); td1.appendChild(lineIn); tr.appendChild(td1);
      tr.appendChild(el("td", null, s.p));
      var noteIn = el("input"); noteIn.type = "text"; noteIn.value = s.note; noteIn.setAttribute("aria-label", "Note for " + s.code);
      noteIn.addEventListener("change", function () { s.note = noteIn.value; save(); });
      var td2 = el("td"); td2.appendChild(noteIn); tr.appendChild(td2);
      var rm = el("button", "btn ghost small", "Remove"); rm.type = "button"; rm.setAttribute("aria-label", "Remove " + s.code);
      rm.addEventListener("click", function () { state.short.splice(i, 1); save(); renderShort(); runSearch(); });
      var td3 = el("td"); td3.appendChild(rm); tr.appendChild(td3);
      body.appendChild(tr);
    });
  }
  $("short-csv").addEventListener("click", function () {
    if (!state.short.length) return;
    var blob = new Blob([F.shortlistCSV(state.short)], { type: "text/csv;charset=utf-8" });
    var a = el("a"); a.href = URL.createObjectURL(blob); a.download = "hs-shortlist.csv";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $("short-clear").addEventListener("click", function () {
    if (state.short.length && window.confirm("Remove all shortlisted codes?")) { state.short = []; save(); renderShort(); runSearch(); }
  });

  // ---- RoDTEP ----
  function renderRodtep() {
    var fob = F.parseMoney($("r-fob").value), rate = F.parseRate($("r-rate").value),
        cap = F.parseMoney($("r-cap").value), qty = F.parseQty($("r-qty").value);
    var bad = [];
    if (fob === null) bad.push("FOB value must be a positive amount.");
    if (rate === null) bad.push("Rate must be 0–100% with up to 2 decimals.");
    if (cap === null) bad.push("Cap must be a positive amount or blank.");
    if (qty === null) bad.push("Quantity must be a whole number.");
    if (!bad.length && cap > 0n && qty === 0n) bad.push("Enter the quantity so the cap can be applied.");
    $("r-error").textContent = bad.join(" ");
    // "today" is taken now, not when the page loaded, so a tab left open past the cut-off is judged afresh.
    var v = F.rodtepValidity($("r-leo").value, F.isoDay(new Date()));
    $("r-validity").textContent = v.confirmed
      ? "RoDTEP is notified for a Let Export Order up to " + v.notifiedTo + " (" + v.source + "); the LEO date decides. " +
        (v.byToday ? "If this shipment's LEO falls after that day, its validity is not confirmed." : "")
      : "Scheme validity not confirmed: RoDTEP is notified only for a Let Export Order up to " + v.notifiedTo + " (" + v.source +
        "), and " + (v.byToday ? "today is later — enter the LEO date if the goods were let for export by then." : "this LEO is later. No extension had been found on 29 December 2026.");
    $("r-validity").className = v.confirmed ? "fine" : "fine bad";
    if (bad.length) { ["r-byrate", "r-captotal", "r-benefit"].forEach(function (id) { $(id).textContent = "—"; }); return; }
    var r = F.rodtep(fob, rate, cap, qty);
    $("r-byrate").textContent = F.formatMinor(r.byRate, "INR");
    $("r-captotal").textContent = r.capTotal === null ? "no cap" : F.formatMinor(r.capTotal, "INR");
    $("r-benefit").textContent = v.confirmed ? F.formatMinor(r.benefit, "INR") + (r.capped ? " (capped)" : "") : "scheme validity not confirmed";
  }
  ["r-fob", "r-rate", "r-cap", "r-qty", "r-leo"].forEach(function (id) { $(id).addEventListener("input", renderRodtep); });
  $("r-leo").addEventListener("change", renderRodtep);

  // ---- FTA ----
  function renderFta() {
    var a = F.agreements(state.market)[Number($("f-dest").value) || 0], info = $("f-info");
    info.textContent = "";
    if (a) {
      info.appendChild(el("dt", null, "Agreement")); info.appendChild(el("dd", null, a.fta));
      if (a.from) { info.appendChild(el("dt", null, "In force from")); info.appendChild(el("dd", null, a.from + " — no preference under it for goods imported before that day")); }
      info.appendChild(el("dt", null, "Proof of origin")); info.appendChild(el("dd", null, a.proof));
    }
    var v = F.parseMoney($("f-value").value), m = F.parseRate($("f-mfn").value), p = F.parseRate($("f-pref").value);
    var bad = [];
    if (v === null) bad.push("Value must be a positive amount.");
    if (m === null || p === null) bad.push("Rates must be 0–100% with up to 2 decimals.");
    $("f-error").textContent = bad.join(" ");
    if (bad.length) { ["f-mfnduty", "f-prefduty", "f-saving"].forEach(function (id) { $(id).textContent = "—"; }); return; }
    var s = F.ftaSaving(v, m, p);
    $("f-mfnduty").textContent = F.formatMinor(s.mfn, cur());
    $("f-prefduty").textContent = F.formatMinor(s.pref, cur());
    $("f-saving").textContent = F.formatMinor(s.saving, cur()) + (s.saving < 0n ? " (preference is worse — ship at MFN)" : "");
  }
  ["f-value", "f-mfn", "f-pref"].forEach(function (id) { $(id).addEventListener("input", renderFta); });
  $("f-dest").addEventListener("change", renderFta);

  paintMarket();
  renderRodtep();
})();
