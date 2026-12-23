/* deadline.js — conservative "deadline passed" detection for the deals board.
 * Works in the browser (window.DeadlineStatus) and in Node (module.exports) for tests.
 * Rule: only report "passed" when an END date can be read unambiguously.
 * Vague text ("early January") and start-only text ("starts Dec 19") return "unknown",
 * because a started auction may still be running. An optional ISO "deadlineDate"
 * field on a deal (YYYY-MM-DD) always wins over parsing.
 */
(function (root) {
  "use strict";
  var MONTHS = { jan:0, feb:1, mar:2, apr:3, may:4, jun:5, jul:6, aug:7, sep:8, sept:8, oct:9, nov:10, dec:11 };
  var MONTH_RE = "(jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*\\.?";
  // e.g. "Dec 15–17, 2026", "Dec 16", "Jan 7, 2027", "Dec 12-14"
  var DATE_RE = new RegExp(MONTH_RE + "\\s+(\\d{1,2})(?:\\s*[–—-]\\s*(\\d{1,2}))?(?:,?\\s+(\\d{4}))?", "gi");

  function isoToUTC(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").trim());
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
  }

  // anchorISO: the date the sweep data was written (deals.json "updated"), used to infer a missing year.
  function parseDeadlineEnd(text, anchorISO) {
    if (!text) return null;
    var t = String(text);
    if (/\bstart(s|ed|ing)?\b/i.test(t)) return null;          // start dates don't tell us when it ends
    if (/\b(early|mid|late)\b/i.test(t)) return null;           // vague windows
    var anchor = isoToUTC(anchorISO);
    var anchorYear = anchor != null ? new Date(anchor).getUTCFullYear() : null;
    var best = null, m;
    DATE_RE.lastIndex = 0;
    while ((m = DATE_RE.exec(t)) !== null) {
      var mon = MONTHS[m[1].toLowerCase()];
      var day = +(m[3] || m[2]);                               // range end if present
      if (day < 1 || day > 31) continue;
      var year = m[4] ? +m[4] : null;
      if (year == null) {
        if (anchorYear == null) continue;                      // can't infer the year safely
        year = anchorYear;
        var guess = Date.UTC(year, mon, day);
        // a month far behind the anchor (e.g. "Jan 16" written in December) means next year
        if (anchor - guess > 183 * 864e5) year += 1;
      }
      var ts = Date.UTC(year, mon, day);
      if (best == null || ts > best) best = ts;                // latest date mentioned = end
    }
    return best;
  }

  // Returns "passed" | "upcoming" | "unknown". todayISO defaults to the viewer's local date.
  function deadlineStatus(deal, anchorISO, todayISO) {
    if (!deal || (!deal.deadline && !deal.deadlineDate)) return "unknown";
    var end = deal.deadlineDate ? isoToUTC(deal.deadlineDate) : parseDeadlineEnd(deal.deadline, anchorISO);
    if (end == null) return "unknown";
    var today;
    if (todayISO) today = isoToUTC(todayISO);
    else { var n = new Date(); today = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
    return end < today ? "passed" : "upcoming";                 // "ends today" is still upcoming
  }

  var api = { parseDeadlineEnd: parseDeadlineEnd, deadlineStatus: deadlineStatus };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DeadlineStatus = api;
})(this);
