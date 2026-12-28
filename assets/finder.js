/* HS & AHTN code finder — pure logic (search, code parsing, benefit maths). No DOM, no network.
   Money is BigInt minor units (paise / centavos); rates are BigInt basis points (1% = 100). */
(function (root) {
  "use strict";
  var D = (typeof module !== "undefined" && module.exports) ? require("./data.js") : root.HSDATA;

  var STOP = { a: 1, an: 1, the: 1, of: 1, and: 1, or: 1, for: 1, with: 1, in: 1, to: 1, made: 1, from: 1, my: 1, our: 1, export: 1, exports: 1, product: 1, products: 1 };

  // shortcut: naive English plural stripping, enough for product nouns; swap for a real stemmer if recall suffers.
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }

  function tokens(text) {
    return String(text || "").toLowerCase()
      .replace(/t-shirt/g, "tshirt").replace(/[^a-z0-9]+/g, " ").trim().split(" ")
      .filter(function (w) { return w && !STOP[w]; }).map(stem);
  }

  function digitsOf(s) { return String(s || "").replace(/[\s.\-]/g, ""); }

  // Weighted token index per line: keywords 3, plain words 2, legal text 1, chapter title 0.5.
  function buildIndex(lines, chapters) {
    return lines.map(function (ln) {
      var w = {};
      function add(list, weight) { list.forEach(function (t) { if (!w[t] || w[t] < weight) w[t] = weight; }); }
      var ch = chapters[ln.hs.slice(0, 2)];
      add(tokens(ch ? ch.t : ""), 0.5);
      add(tokens(ln.d), 1);
      add(tokens(ln.p), 2);
      add(tokens(ln.k.join(" ")), 3);
      return { line: ln, w: w, keys: Object.keys(w) };
    });
  }

  var INDEX = buildIndex(D.LINES, D.CHAPTERS);

  // What the shipped subset actually covers — counted from data.js, never written down by hand,
  // so the UI and the README can be checked against it instead of drifting.
  function coverage() {
    var ch = {}, hd = {};
    D.LINES.forEach(function (ln) { ch[ln.hs.slice(0, 2)] = 1; hd[ln.hs.slice(0, 4)] = 1; });
    return { subheadings: D.LINES.length, chapters: Object.keys(ch).length, headings: Object.keys(hd).length };
  }

  function enrich(ln, score, matched) {
    var ch = D.CHAPTERS[ln.hs.slice(0, 2)] || null;
    return { hs: ln.hs, code: formatCode(ln.hs), d: ln.d, p: ln.p, a: ln.a, chapter: ln.hs.slice(0, 2), chapterTitle: ch ? ch.t : "", chapterNote: ch ? ch.n : "", score: score, matched: matched };
  }

  // Returns { results, unmatched, mode }. Results ranked by query words matched, then weight.
  // mode "nomatch" / "nocode" mean nothing in this tool's subset matched — not that no HS code exists.
  function search(query, limit) {
    limit = limit || 12;
    var q = String(query || "").trim();
    if (!q) return { results: [], unmatched: [], mode: "empty" };
    var dg = digitsOf(q);
    if (/^\d{2,10}$/.test(dg)) {
      var pre = dg.slice(0, 6);
      var hits = D.LINES.filter(function (ln) { return ln.hs.indexOf(pre) === 0; });
      return { results: hits.slice(0, limit).map(function (ln) { return enrich(ln, 0, []); }), unmatched: [], mode: hits.length ? "code" : "nocode" };
    }
    var qt = tokens(q).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (!qt.length) return { results: [], unmatched: [], mode: "empty" };
    var seen = {};
    var scored = [];
    INDEX.forEach(function (ix) {
      var score = 0, matched = [];
      qt.forEach(function (t) {
        var best = ix.w[t] || 0;
        if (!best && t.length >= 3) {
          ix.keys.forEach(function (k) { if (k.indexOf(t) === 0 && ix.w[k] * 0.6 > best) best = ix.w[k] * 0.6; });
        }
        if (best) { score += best; matched.push(t); seen[t] = 1; }
      });
      if (matched.length) scored.push({ ix: ix, score: score, matched: matched });
    });
    scored.sort(function (x, y) { return (y.matched.length - x.matched.length) || (y.score - x.score) || (x.ix.line.hs < y.ix.line.hs ? -1 : 1); });
    return {
      results: scored.slice(0, limit).map(function (s) { return enrich(s.ix.line, Math.round(s.score * 10) / 10, s.matched); }),
      unmatched: qt.filter(function (t) { return !seen[t]; }),
      mode: scored.length ? "words" : "nomatch"
    };
  }

  // "6109.10.00" / "6109 10 00" / "61091000" -> "6109.10.00" (AHTN-style dots). Chapter "61", heading "6109".
  function formatCode(d) {
    d = digitsOf(d);
    if (d.length <= 4) return d;
    var parts = [d.slice(0, 4), d.slice(4, 6)];
    if (d.length > 6) parts.push(d.slice(6));
    return parts.join(".");
  }

  // Validates a user-entered code and explains each level we know about.
  function checkCode(input) {
    var raw = String(input || "").trim();
    var d = digitsOf(raw);
    var out = { input: raw, digits: d, ok: false, errors: [], levels: [], itchs: "", ahtn: "" };
    if (!raw) { out.errors.push("Enter a code."); return out; }
    if (!/^\d+$/.test(d)) { out.errors.push("A tariff code has digits only (dots and spaces are fine)."); return out; }
    if ([2, 4, 6, 8].indexOf(d.length) < 0) { out.errors.push("Use 2, 4, 6 or 8 digits — chapter, heading, HS subheading, or national tariff line."); return out; }
    var chn = Number(d.slice(0, 2));
    if (chn < 1 || chn > 97 || chn === 77) {
      out.errors.push(chn === 77 ? "Chapter 77 is reserved in the HS and has no goods." : "Chapters 98–99 are reserved for national use; HS goods chapters run 01–97.");
      return out;
    }
    out.ok = true;
    var ch = D.CHAPTERS[d.slice(0, 2)];
    out.levels.push({ level: "Chapter", code: d.slice(0, 2), text: ch ? ch.t : "Not in this tool's starter list — read the chapter title in the official schedule." });
    if (d.length >= 4) {
      var inHeading = D.LINES.filter(function (ln) { return ln.hs.slice(0, 4) === d.slice(0, 4); });
      out.levels.push({ level: "Heading", code: d.slice(0, 4), text: inHeading.length ? inHeading.length + " starter subheading(s) known under this heading." : "No starter entries under this heading — confirm in the official schedule." });
    }
    if (d.length >= 6) {
      var sub = D.LINES.filter(function (ln) { return ln.hs === d.slice(0, 6); })[0];
      out.levels.push({ level: "HS subheading", code: formatCode(d.slice(0, 6)), text: sub ? sub.d : "Not in this tool's starter list — confirm the subheading exists in HS 2022." });
      if (sub) out.line = enrich(sub, 0, []);
    }
    if (d.length === 8) {
      out.levels.push({ level: "National tariff line", code: formatCode(d), text: "8-digit lines differ between ITC-HS (India) and AHTN (ASEAN). Confirm this exact line in the current schedule of the country that applies it." });
      out.itchs = d;
      out.ahtn = formatCode(d);
    }
    return out;
  }

  // "1,23,456.78" -> 12345678n minor units. Half-up beyond 2 decimals. null when not a non-negative number.
  function parseMoney(s) {
    var t = String(s == null ? "" : s).replace(/[,\s₹₱]/g, "");
    if (t === "") return 0n;
    var m = /^(\d*)(?:\.(\d*))?$/.exec(t);
    if (!m || (m[1] === "" && !m[2])) return null;
    var frac = (m[2] || "") + "000";
    var v = BigInt(m[1] || "0") * 100n + BigInt(frac.slice(0, 2));
    if (Number(frac[2]) >= 5) v += 1n;
    return v;
  }

  // "2.5" (%) -> 250n basis points. Up to 2 decimals of a percent; capped at 100%.
  function parseRate(s) {
    var t = String(s == null ? "" : s).replace(/[%\s]/g, "");
    if (t === "") return 0n;
    var m = /^(\d*)(?:\.(\d{0,2}))?$/.exec(t);
    if (!m || (m[1] === "" && !m[2])) return null;
    var v = BigInt(m[1] || "0") * 100n + BigInt(((m[2] || "") + "00").slice(0, 2));
    return v > 10000n ? null : v;
  }

  function parseQty(s) {
    var t = String(s == null ? "" : s).replace(/[,\s]/g, "");
    if (t === "") return 0n;
    return /^\d+$/.test(t) ? BigInt(t) : null;
  }

  // amount × bp / 10000, rounded half-up to the minor unit.
  function pct(amount, bp) { return (amount * bp + 5000n) / 10000n; }

  // RoDTEP-style remission: rate% of FOB, limited by an optional per-unit cap × quantity.
  // capPerUnit null/0n means "no cap entered". All inputs come from the user's reading of Appendix 4R.
  function rodtep(fob, rateBp, capPerUnit, qty) {
    var byRate = pct(fob, rateBp);
    var capTotal = (capPerUnit && capPerUnit > 0n) ? capPerUnit * qty : null;
    var capped = capTotal !== null && capTotal < byRate;
    return { byRate: byRate, capTotal: capTotal, capped: capped, benefit: capped ? capTotal : byRate };
  }

  // Duty at destination at MFN vs preferential rate, both ad valorem on the same customs value.
  function ftaSaving(value, mfnBp, prefBp) {
    var mfn = pct(value, mfnBp), pref = pct(value, prefBp);
    return { mfn: mfn, pref: pref, saving: mfn - pref };
  }

  // 12345678n -> "1,23,456.78" (INR, Indian grouping) or "123,456.78" (PHP).
  function formatMinor(v, cur) {
    var neg = v < 0n; if (neg) v = -v;
    var whole = (v / 100n).toString(), frac = (v % 100n).toString().padStart(2, "0");
    var g;
    if (cur === "INR" && whole.length > 3) {
      var head = whole.slice(0, -3), tail = whole.slice(-3);
      g = head.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + tail;
    } else {
      g = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    return (neg ? "-" : "") + (cur === "PHP" ? "₱" : "₹") + g + "." + frac;
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // keep spreadsheet apps from running it as a formula
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function shortlistCSV(rows) {
    var head = ["HS subheading", "National line (8-digit)", "Description", "Chapter", "Your note"];
    var body = rows.map(function (r) { return [r.code, r.line || "", r.p, r.chapter, r.note || ""].map(csvCell).join(","); });
    return [head.join(",")].concat(body).join("\r\n") + "\r\n";
  }

  function agreements(origin) { return D.AGREEMENTS[origin] || []; }

  // Whether RoDTEP is notified for a Let Export Order on `leo` (YYYY-MM-DD). With no LEO entered the
  // estimate is judged by `today`, since a shipment not yet let for export cannot get an earlier LEO.
  function rodtepValidity(leo, today) {
    var day = leo || today, to = D.RODTEP.notifiedTo;
    return { confirmed: day <= to, on: day, byToday: !leo, notifiedTo: to, source: D.RODTEP.source };
  }

  // YYYY-MM-DD for a Date, in local time.
  function isoDay(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  var api = {
    stem: stem, tokens: tokens, search: search, coverage: coverage, formatCode: formatCode, checkCode: checkCode,
    parseMoney: parseMoney, parseRate: parseRate, parseQty: parseQty, pct: pct, rodtep: rodtep,
    ftaSaving: ftaSaving, formatMinor: formatMinor, csvCell: csvCell, shortlistCSV: shortlistCSV,
    agreements: agreements, rodtepValidity: rodtepValidity, isoDay: isoDay, DATA: D
  };
  root.HSFinder = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
