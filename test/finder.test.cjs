"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const F = require("../assets/finder.js");
const D = F.DATA;

const top = (q) => F.search(q).results[0];
const repoFile = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

test("dataset is well-formed: 6-digit codes, unique, known chapter, keywords, deciding hint", () => {
  const seen = new Set();
  for (const ln of D.LINES) {
    assert.match(ln.hs, /^\d{6}$/, ln.hs);
    assert.ok(!seen.has(ln.hs), "duplicate " + ln.hs);
    seen.add(ln.hs);
    assert.ok(D.CHAPTERS[ln.hs.slice(0, 2)], "chapter missing for " + ln.hs);
    assert.ok(ln.k.length && ln.d && ln.p && ln.a, "incomplete " + ln.hs);
  }
  for (const ch of Object.keys(D.CHAPTERS)) assert.match(ch, /^\d{2}$/);
});

test("coverage is counted from the data file", () => {
  const cov = F.coverage();
  assert.equal(cov.subheadings, D.LINES.length);
  assert.equal(cov.chapters, new Set(D.LINES.map((l) => l.hs.slice(0, 2))).size);
  assert.equal(cov.headings, new Set(D.LINES.map((l) => l.hs.slice(0, 4))).size);
  assert.ok(cov.chapters <= Object.keys(D.CHAPTERS).length);
});

// The whole point of the scope fix: a user must be told the real coverage on the page, not only in
// the README. Both state it as text, so these assertions fail the moment the dataset grows or shrinks.
test("the page and the README state the real coverage, in the UI and not only in docs", () => {
  const cov = F.coverage();
  const claims = (txt, re) => [...txt.matchAll(re)].map((m) => Number(m[1]));
  for (const name of ["index.html", "README.md"]) {
    const txt = repoFile(name);
    const subs = claims(txt, /(\d+) HS 2022 six-digit subheadings/g);
    const chs = claims(txt, /(\d+) chapters/g);
    assert.ok(subs.length, name + " states no subheading count");
    assert.ok(chs.length, name + " states no chapter count");
    for (const n of subs) assert.equal(n, cov.subheadings, name + " claims " + n + " subheadings");
    for (const n of chs) assert.equal(n, cov.chapters, name + " claims " + n + " chapters");
  }
  const html = repoFile("index.html");
  assert.match(html, /class="note scope"/);                      // coverage banner is in the hero, above the fold
  assert.match(html, /id="sources"/);                            // official sources the no-match note links to
  assert.match(html, /wcoomd\.org[^"]*hs-nomenclature-2022/);    // WCO HS nomenclature
  assert.match(html, /atr\.asean\.org/);                         // ASEAN AHTN / member tariff schedules
  assert.match(html, /finder\.tariffcommission\.gov\.ph/);       // Philippine tariff schedule
  assert.match(html, /dgft\.gov\.in[^"]*itchs/);                 // India ITC-HS
  assert.match(html, /cbic\.gov\.in/);                           // India customs tariff
  const app = repoFile("assets/app.js");
  assert.match(app, /Not in this tool's subset/);                // no-match renders a note, never an empty list
  assert.match(app, /official sources/);
});

test("stem and tokens normalise plurals, punctuation and stop words", () => {
  assert.equal(F.stem("cashews"), "cashew");
  assert.equal(F.stem("berries"), "berry");
  assert.equal(F.stem("brushes"), "brush");
  assert.equal(F.stem("glass"), "glass");
  assert.deepEqual(F.tokens("Cotton T-shirts, for export"), ["cotton", "tshirt"]);
});

test("keyword search finds the right subheading, including local-language names", () => {
  assert.equal(top("frozen prawns").hs, "030617");
  assert.equal(top("kaju shelled").hs, "080132");
  assert.equal(top("kasoy in shell").hs, "080131");
  assert.equal(top("haldi").hs, "091030");
  assert.equal(top("cotton t-shirt").hs, "610910");
  assert.equal(top("polyester tshirt").hs, "610990");
  assert.equal(top("walis tambo").hs, "960310");
  assert.equal(top("dried mangoes").hs, "080450");
  assert.equal(top("rattan furniture").hs, "940383");
  assert.equal(top("solar panels").hs, "854143");
  assert.equal(top("basmati rice").hs, "100630");
  assert.equal(top("virgin coconut oil").hs, "151319");
});

test("results carry chapter note and the deciding question", () => {
  const r = top("cotton t-shirt");
  assert.equal(r.code, "6109.10");
  assert.equal(r.chapter, "61");
  assert.match(r.chapterNote, /knitted/i);
  assert.match(r.a, /Chapter 62/);
});

test("ranking prefers lines matching more query words", () => {
  const res = F.search("leather handbag").results;
  assert.equal(res[0].hs, "420221");
  assert.deepEqual(res[0].matched.sort(), ["handbag", "leather"]);
});

test("prefix matching helps partial words; unmatched words are reported", () => {
  assert.equal(top("cardam").hs, "090831");
  const r = F.search("zzqx turmeric");
  assert.equal(r.results[0].hs, "091030");
  assert.deepEqual(r.unmatched, ["zzqx"]);
  assert.equal(F.search("").mode, "empty");
  assert.equal(F.search("the of and").mode, "empty");
});

test("numeric queries browse by code prefix", () => {
  const r = F.search("0801");
  assert.equal(r.mode, "code");
  assert.deepEqual(r.results.map((x) => x.hs), ["080111", "080112", "080131", "080132"]);
  assert.deepEqual(F.search("6109.10.00").results.map((x) => x.hs), ["610910"]);
  assert.equal(F.search("09").results.length, D.LINES.filter((l) => l.hs.startsWith("09")).length);
});

// Was "words" / "code" with an empty results array, which the page rendered as nothing at all.
test("a search with no hits is a reported subset miss, not a silent empty list", () => {
  const miss = F.search("titanium centrifuge rotor");
  assert.equal(miss.mode, "nomatch");
  assert.deepEqual(miss.results, []);
  assert.deepEqual(miss.unmatched, ["titanium", "centrifuge", "rotor"]);
  const code = F.search("2915");
  assert.equal(code.mode, "nocode");
  assert.deepEqual(code.results, []);
  assert.equal(F.search("0801").mode, "code");    // real hits keep the browse mode
  assert.equal(F.search("turmeric").mode, "words");
});

test("formatCode renders AHTN-style dotted codes", () => {
  assert.equal(F.formatCode("61091000"), "6109.10.00");
  assert.equal(F.formatCode("6109 10"), "6109.10");
  assert.equal(F.formatCode("0901"), "0901");
});

test("checkCode validates length and chapter range and explains the levels", () => {
  assert.equal(F.checkCode("").ok, false);
  assert.equal(F.checkCode("61AB").ok, false);
  assert.equal(F.checkCode("61091").ok, false);
  assert.match(F.checkCode("7701").errors[0], /reserved/);
  assert.match(F.checkCode("9801").errors[0], /national use/);
  const c = F.checkCode("6109.10.00");
  assert.equal(c.ok, true);
  assert.deepEqual(c.levels.map((l) => l.level), ["Chapter", "Heading", "HS subheading", "National tariff line"]);
  assert.equal(c.line.hs, "610910");
  assert.equal(c.itchs, "61091000");
  assert.equal(c.ahtn, "6109.10.00");
  const unknown = F.checkCode("2915");
  assert.equal(unknown.ok, true);
  assert.match(unknown.levels[0].text, /Not in this tool/);
});

test("parseMoney / parseRate / parseQty are exact and reject bad input", () => {
  assert.equal(F.parseMoney("1,23,456.78"), 12345678n);
  assert.equal(F.parseMoney("₱ 1,000"), 100000n);
  assert.equal(F.parseMoney("10.005"), 1001n);
  assert.equal(F.parseMoney("10.004"), 1000n);
  assert.equal(F.parseMoney(".5"), 50n);
  assert.equal(F.parseMoney(""), 0n);
  assert.equal(F.parseMoney("-1"), null);
  assert.equal(F.parseMoney("1e3"), null);
  assert.equal(F.parseMoney("."), null);
  assert.equal(F.parseRate("2.5"), 250n);
  assert.equal(F.parseRate("0.15%"), 15n);
  assert.equal(F.parseRate("100"), 10000n);
  assert.equal(F.parseRate("100.01"), null);
  assert.equal(F.parseRate("1.234"), null);
  assert.equal(F.parseQty("1,000"), 1000n);
  assert.equal(F.parseQty("1.5"), null);
});

test("pct rounds half-up to the minor unit with no float error", () => {
  assert.equal(F.pct(10n, 500n), 1n);       // 0.5 paise -> 1
  assert.equal(F.pct(9n, 500n), 0n);        // 0.45 -> 0
  assert.equal(F.pct(1000000000000n, 1n), 100000000n);
  assert.equal(F.pct(33333n, 3333n), 11110n); // 11109.8889 -> 11110
});

test("rodtep applies the rate on FOB and enforces the per-unit cap", () => {
  // FOB ₹10,00,000 at 0.9% = ₹9,000; cap ₹2/unit × 1,000 units = ₹2,000 -> capped.
  const a = F.rodtep(100000000n, 90n, 200n, 1000n);
  assert.equal(a.byRate, 900000n);
  assert.equal(a.capTotal, 200000n);
  assert.equal(a.capped, true);
  assert.equal(a.benefit, 200000n);
  const b = F.rodtep(100000000n, 90n, 200n, 10000n); // cap ₹20,000 > ₹9,000
  assert.equal(b.capped, false);
  assert.equal(b.benefit, 900000n);
  const c = F.rodtep(100000000n, 90n, 0n, 0n);       // no cap entered
  assert.equal(c.capTotal, null);
  assert.equal(c.benefit, 900000n);
});

test("ftaSaving compares MFN and preferential duty on the same value", () => {
  const s = F.ftaSaving(5000000n, 1000n, 0n); // ₱50,000 at 10% vs 0%
  assert.equal(s.mfn, 500000n);
  assert.equal(s.pref, 0n);
  assert.equal(s.saving, 500000n);
  assert.equal(F.ftaSaving(5000000n, 500n, 800n).saving, -150000n); // preference can be worse; shown negative
});

test("formatMinor uses Indian grouping for INR and western for PHP", () => {
  assert.equal(F.formatMinor(12345678n, "INR"), "₹1,23,456.78");
  assert.equal(F.formatMinor(1234567890n, "INR"), "₹1,23,45,678.90");
  assert.equal(F.formatMinor(12345678n, "PHP"), "₱123,456.78");
  assert.equal(F.formatMinor(5n, "INR"), "₹0.05");
  assert.equal(F.formatMinor(-150000n, "PHP"), "-₱1,500.00");
});

test("shortlistCSV escapes quotes/commas and neutralises formula injection", () => {
  const csv = F.shortlistCSV([
    { code: "6109.10", line: "61091000", p: "Cotton T-shirts, knitted", chapter: "61", note: 'buyer says "tee"' },
    { code: "0904.22", p: "Chilli powder", chapter: "09", note: "=HYPERLINK(1)" }
  ]);
  const rows = csv.trim().split("\r\n");
  assert.equal(rows.length, 3);
  assert.equal(rows[1], '6109.10,61091000,"Cotton T-shirts, knitted",61,"buyer says ""tee"""');
  assert.equal(rows[2], "0904.22,,Chilli powder,09,'=HYPERLINK(1)");
});

test("agreements list per origin market", () => {
  assert.ok(F.agreements("IN").some((a) => /AITIGA/.test(a.fta)));
  assert.ok(F.agreements("PH").some((a) => /ATIGA/.test(a.fta) && /Form D/.test(a.proof)));
  assert.deepEqual(F.agreements("XX"), []);
});

test("India's 2026 agreements are listed with their start dates, and the EU one is not", () => {
  const byDest = Object.fromEntries(F.agreements("IN").map((a) => [a.dest, a]));
  assert.equal(byDest["Oman"].from, "2026-06-01");
  assert.equal(byDest["United Kingdom"].from, "2026-07-15");
  assert.equal(byDest["New Zealand"].from, "2026-10-20");
  for (const d of ["Oman", "United Kingdom", "New Zealand"]) assert.match(byDest[d].proof, /product rule/);
  assert.ok(!F.agreements("IN").some((a) => /European Union/.test(a.dest)), "India-EU is not in force");
});

test("RoDTEP is confirmed only for a Let Export Order up to 31 December 2026", () => {
  assert.equal(F.rodtepValidity("2026-12-31", "2027-03-01").confirmed, true);  // last notified day
  assert.equal(F.rodtepValidity("2027-01-01", "2026-12-29").confirmed, false); // first day after
  // No LEO entered: judged by today, taken at the moment of entry.
  assert.equal(F.rodtepValidity("", "2026-12-31").confirmed, true);
  const v = F.rodtepValidity("", "2027-01-01");
  assert.equal(v.confirmed, false);
  assert.equal(v.byToday, true);
  assert.match(v.source, /41\/2026-27/);
  assert.equal(F.isoDay(new Date(2027, 0, 1)), "2027-01-01");
});
