// Run: node --test tests/*.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const D = require("../deadline.js");

const ANCHOR = "2026-12-23", TODAY = "2026-12-23";
const st = (deadline, extra) => D.deadlineStatus({ deadline, ...extra }, ANCHOR, TODAY);

test("explicit end dates in the past are passed", () => {
  assert.equal(st("Auction ends Dec 16, 10:10 PM"), "passed");
  assert.equal(st("Auction Dec 15–17"), "passed");
  assert.equal(st("Online auction Dec 15–17, 2026"), "passed");
  assert.equal(st("Ends ~Dec 16"), "passed");
  assert.equal(st("Auction was Dec 12–14 — may have closed or missed reserve; watch for relist"), "passed");
});

test("future dates are upcoming, including next-year inference", () => {
  assert.equal(st("Tax sale Jan 5, 2027"), "upcoming");
  assert.equal(st("Auction Jan 16–20"), "upcoming");          // no year, written in Dec -> 2027
  assert.equal(st("Sheriff sale Jan 21, 2027, 10:00 AM, main lobby"), "upcoming");
});

test("ends today is not passed", () => {
  assert.equal(st("Auction ends Dec 23"), "upcoming");
});

test("start-only and vague deadlines are never hidden", () => {
  for (const s of ["Sale started Dec 13", "Auction starts TODAY Dec 19, 2026",
                   "Auction.com online auction started Dec 1, 2026", "Auction early January",
                   "Auction late December", "Auction starts Jan 3, 2027"]) {
    assert.equal(st(s), "unknown", s);
  }
});

test("no deadline -> unknown; deadlineDate overrides text", () => {
  assert.equal(D.deadlineStatus({}, ANCHOR, TODAY), "unknown");
  assert.equal(st("Auction early January", { deadlineDate: "2026-12-01" }), "passed");
  assert.equal(st("Auction Dec 15–17", { deadlineDate: "2027-02-01" }), "upcoming");
});

test("missing anchor and no year in text -> unknown (no guessing)", () => {
  assert.equal(D.deadlineStatus({ deadline: "Auction Dec 15–17" }, null, TODAY), "unknown");
});

test("every deadline in deals.json resolves without throwing", () => {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "deals.json"), "utf8"));
  for (const d of data.deals) {
    const s = D.deadlineStatus(d, data.updated);
    assert.ok(["passed", "upcoming", "unknown"].includes(s));
    if (!d.deadline && !d.deadlineDate) assert.equal(s, "unknown");
  }
});
