// Read-only presentation shared by the maintained overview and detail pages.
// No authorization, report submission or private evidence request happens here.
"use strict";
window.PTStatus = (() => {
  const esc = value => window.PT.esc(value);
  const labels = {
    runner: "הפעלת הריצה", simulation: "סימולציה", market: "עדכניות מחירים",
    persistence: "שמירה מקומית", state_push: "שמירה במאגר", dashboard: "יצירת נתוני הדשבורד",
    rendering: "תצוגה בדפדפן", publication: "פרסום נתונים", report: "יצירת הדוח",
    telegram: "מסירה בטלגרם", screener: "סקרינר", social: "מקור חברתי", news: "חדשות"
  };
  const meanings = {
    not_observed: "לא תועד", started: "התחילה", exited: "התהליך הסתיים",
    completed: "הושלמה", failed_before_cycle: "כשל בהפעלה", interrupted: "נקטעה",
    code_error: "שגיאת קוד", failed: "כשל", skipped: "דילוג", running: "בתהליך",
    no_new_bar: "אין יום מסחר חדש", first_scan: "סריקה ראשונה", maintenance: "תחזוקה",
    fetching: "בטעינה", writing: "בשמירה", rendering: "בהכנה",
    observed: "נמצאו פריטים", no_verified_items: "אין פריטים מאומתים",
    available: "זמינים למועד זה", degraded: "חלקי", saved: "נשמר",
    metadata_saved: "נשמר עדכון מצב", verified: "אומת", unverified: "לא אומת",
    generated: "נוצרו", rendered: "הוצגה", verified_data: "נתונים אומתו במאגר",
    partial_or_unverified: "חלקי או לא מאומת", skipped_no_token: "הפרסום דולג",
    preview: "תצוגה מקדימה", sent: "התקבל אישור", pending: "ממתין",
    partial: "אישור חלקי", uncertain: "מסירה לא ודאית", not_requested: "לא התבקשה",
    blocked: "חסום", frozen: "מוקפא", authorized: "אומת למועד זה", disabled: "מושבת"
  };
  const warning = new Set(["not_observed", "failed", "failed_before_cycle", "code_error",
    "interrupted", "degraded", "unverified", "partial_or_unverified", "skipped_no_token",
    "partial", "uncertain", "pending", "blocked", "frozen", "disabled"]);
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;

  async function read(name) {
    const response = await fetch(name, {cache: "no-store"});
    if (!response.ok) throw new Error("HTTP " + response.status);
    const bytes = await response.arrayBuffer();
    return {name, bytes, text: new TextDecoder().decode(bytes),
      cached: response.headers.get("X-Paper-Cache") === "offline"};
  }

  // Both the dated audit and the post-delivery update belong to exact bytes.
  // A session alone would mix revisions, partial releases or stale caches.
  async function matchingRecord(name, files, session) {
    if (!window.crypto?.subtle || files.some(f => !f)) return null;
    const record = await read(name);
    const audit = JSON.parse(record.text);
    if (audit.session !== session || !audit.stages ||
        (record.cached && name === "operations.json")) return null;
    for (const {name, bytes} of files) {
      const digest = await window.crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
      if (hex !== audit.sha256?.[name]) return null;
    }
    return audit;
  }

  async function load(files, parseCSV) {
    const parts = await Promise.all([read(files.state),
      read(files.closes).catch(() => null), read(files.trades).catch(() => null)]);
    const state = JSON.parse(parts[0].text);
    const {portfolios, last_processed_date: last} = state;
    if (!datePattern.test(last) || !portfolios || !Object.keys(portfolios).length)
      throw new Error("Missing portfolio snapshot");
    const cached = parts.some(f => f?.cached);
    let incomplete = parts.some(f => !f);
    let closes = {}, trades = [];
    try {
      if (parts[1]) {
        closes = JSON.parse(parts[1].text);
        if (!closes || typeof closes !== "object" || Array.isArray(closes)) {
          incomplete = true;
          closes = {};
        }
      }
      if (parts[2]) trades = parseCSV(parts[2].text);
    } catch { incomplete = true; }
    const audit = !state.operations &&
      await matchingRecord("archived-status.json", parts, last).catch(() => null);
    // This optional record can only refine the run tied to the loaded publication.
    const preview = state.operations?.session === last && state.operations.preview === true;
    const final = state.operations?.session === last && !preview && !cached && !incomplete &&
      await matchingRecord("operations.json", parts, last).catch(() => null);
    const ops = final || audit || state.operations;
    const matched = !!ops?.stages && ops.session === last;
    const preliminary = !!state.operations && !preview && !final;
    const unverified = !matched || cached || incomplete || preliminary;
    const stages = matched ? {...ops.stages} : {};
    if (unverified) {
      if (stages.publication?.status === "verified_data") delete stages.publication;
      if (stages.telegram?.status === "sent") delete stages.telegram;
    }
    const absent = tk => !Number.isFinite(closes[tk]) || closes[tk] <= 0;
    const unavailable = new Map();
    for (const [id, p] of Object.entries(portfolios)) {
      if (audit) {
        const metadata = audit.portfolios?.[id] || {};
        for (const key of ["history_status", "regime_status", "screener_status", "social_status",
                           "valuation_unavailable", "execution_block", "missing_session_mark"])
          if (Object.hasOwn(metadata, key)) p[key] = metadata[key];
      }
      p.unverified_snapshot = unverified;
      const mark = p.equity_history?.at(-1);
      if (p.history_status?.missing_equity?.includes(last) || mark?.[0] !== last ||
          !Number.isFinite(mark[1])) p.missing_session_mark = true;
      const held = Object.keys(p.positions || {});
      if (p.position?.ticker) held.push(p.position.ticker);
      const missing = new Set([...(p.valuation_unavailable || []), ...held.filter(absent)]);
      if (missing.size) {
        p.valuation_unavailable = [...missing];
        if (p.strategy !== "combined") unavailable.set(p.account_size,
          [...(unavailable.get(p.account_size) || []), ...missing]);
      }
      p.missing_order_prices = (p.pending_orders || []).map(o => o.ticker).filter(absent);
    }
    for (const p of Object.values(portfolios)) {
      if (p.strategy === "combined" && unavailable.has(p.account_size))
        p.valuation_unavailable = [...new Set([...(p.valuation_unavailable || []),
          ...unavailable.get(p.account_size)])];
    }
    return {portfolios, closes, trades, last, stages, cached, incomplete, matched,
            archive: !!audit, preview, preliminary, unverified};
  }

  const historical = p => !!(p.unverified_snapshot || p.valuation_unavailable?.length ||
                              p.missing_session_mark);
  const blend = p => p.derived === true || p.strategy === "combined";
  const benchmark = tag => tag === "100" ? "SPYM" : "SPY";

  function daily(p) {
    const h = p.history_status;
    const [previous, latest] = (p.equity_history || []).slice(-2);
    if (blend(p) || historical(p) || !h || h.calendar_unknown || h.invalid_history ||
        !latest || previous[0] >= latest[0] || !Number.isFinite(previous[1]) || previous[1] <= 0)
      return false;
    return ![...(h.missing_equity || []), ...(h.missing_cash || [])]
      .some(day => day > previous[0] && day <= latest[0]);
  }

  function matchedReference(p, reference) {
    if (!reference || blend(p) || historical(p) || historical(reference) ||
        p.account_size !== reference.account_size) return null;
    const first = p.equity_history?.[0], last = p.equity_history?.at(-1);
    if (!first || !last || first[0] >= last[0]) return null;
    const marks = new Map(reference.equity_history);
    const start = marks.get(first[0]), end = marks.get(last[0]);
    if (![first[1], last[1], start, end].every(n => Number.isFinite(n) && n > 0)) return null;
    const inPeriod = date => date >= first[0] && date <= last[0];
    return {...reference, account_size:start,
      equity_history:reference.equity_history.filter(([day]) => inPeriod(day)),
      history_status:{...reference.history_status,
        missing_equity:(reference.history_status?.missing_equity || []).filter(inPeriod)}};
  }

  function excess(p, reference) {
    const comparison = matchedReference(p, reference);
    if (!comparison) return null;
    const series = p.equity_history;
    return series.at(-1)[1] / series[0][1] -
      comparison.equity_history.at(-1)[1] / comparison.account_size;
  }

  function comparisons(p, cumulative, excess) {
    // Combined snapshots are allocations rebuilt at fixed NAV, with no return.
    if (blend(p)) return "";
    const P = window.PT;
    const symbol = benchmark(P.sizeTag(p.account_size));
    const row = (label, value, text) => '<div class="row"><span class="lbl">' + label +
      '</span><span class="num ' + P.cls(value) + '">' + esc(text) + '</span></div>';
    return row("תשואה מצטברת", cumulative, P.pct(cumulative)) +
      row("עודף מול " + symbol + " לאותה תקופה", excess,
          excess == null ? "—" : (excess > 0 ? "+" : "") + (excess * 100).toFixed(2) + " נק׳");
  }

  function frozen(p, state) {
    const s = p.screener_status;
    const now = Date.now();
    return historical(p) || !!p.execution_block || !!p.missing_order_prices?.length ||
      state.unverified || state.archive ||
      state.stages.screener?.status !== "authorized" || s?.as_of !== state.last ||
      s.status !== "VALIDATED" || s.verified !== true || s.frozen !== false ||
      !(Date.parse(s.generated_at) <= now && now < Date.parse(s.expires_at));
  }

  function blocked(p, state) {
    return historical(p) || !!p.execution_block || !!p.missing_order_prices?.length ||
      state.unverified || state.archive || p.strategy === "twitter_track" ||
      (p.strategy === "screener_track" && frozen(p, state));
  }

  // Expiry is exclusive. A suspended tab may miss its timer, so check again
  // on restore or visibility change. Repaint in memory without requesting data.
  let stopWatching;
  function watch(state, redraw) {
    stopWatching?.();
    const due = Math.min(...Object.values(state.portfolios)
      .filter(p => p.screener_status && !frozen(p, state))
      .map(p => Date.parse(p.screener_status.expires_at)));
    if (!Number.isFinite(due)) return;
    let timer;
    const check = () => {
      clearTimeout(timer);
      const remaining = due - Date.now();
      if (remaining > 0) {
        timer = setTimeout(check, Math.min(remaining, 2147483647));
        return;
      }
      stopWatching();
      if (window.PT.state() === state) redraw();
    };
    stopWatching = () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", check);
      document.removeEventListener("visibilitychange", check);
    };
    window.addEventListener("pageshow", check);
    document.addEventListener("visibilitychange", check);
    check();
  }

  function history(portfolios) {
    const accounts = Object.values(portfolios);
    const missing = new Set();
    let affected = 0, unknown = 0;
    for (const {history_status: h} of accounts) {
      if (!h || h.calendar_unknown) unknown++;
      if (h?.complete === false) affected++;
      for (const day of [...(h?.missing_equity || []), ...(h?.missing_cash || [])])
        if (datePattern.test(day)) missing.add(day);
    }
    const dates = [...missing].sort().map(day => '<time>' + esc(day) + '</time>');
    const group = rows => '<div class="ops-dates">' + rows.join("") + '</div>';
    const summary = affected || missing.size
      ? "⚠ היסטוריית ביצועים חלקית · תיקים מושפעים " + affected +
        (missing.size ? " · ימי מסחר חסרים " + missing.size : "")
      : unknown ? "" : "היסטוריית הביצועים נבדקה לתקופה המתועדת";
    return '<div class="ops-status">' + summary +
      (unknown ? " · שלמות ההיסטוריה לא ידועה עבור " + unknown + " תיקים" : "") +
      (dates.length ? group(dates.slice(-6)) : "") +
      (dates.length > 6 ? '<details><summary>תאריכים מוקדמים יותר (' + (dates.length - 6) +
        ')</summary>' + group(dates.slice(0, -6)) + '</details>' : "") + '</div>';
  }

  function render(state, rendering) {
    const entries = {...state?.stages, rendering: {status: rendering}, social: {status: "disabled"}};
    const screeners = Object.values(state?.portfolios || {}).filter(p => p.strategy === "screener_track");
    if (entries.screener?.status === "authorized" && (!screeners.length ||
        screeners.some(p => frozen(p, state)))) entries.screener = {status: "frozen"};
    const cells = Object.entries(labels).map(([key, title]) => {
      const item = entries[key];
      const status = item?.status || "not_observed";
      const label = Object.hasOwn(meanings, status) ? meanings[status] : status;
      const counts = key === "telegram" && Number.isInteger(item?.confirmed) &&
        Number.isInteger(item?.total) ? " · " + item.confirmed + "/" + item.total : "";
      return '<div data-stage="' + key + '" data-status="' + esc(status) + '"><dt>' + title +
        '</dt><dd class="' + (warning.has(status) ? "warn" : "") + '">' +
        esc(label) + counts + '</dd></div>';
    });
    const prior = state?.last < new Date().toISOString().slice(0, 10);
    const source = !state ? "טעינת הנתונים נכשלה" :
      state.archive ? "ארכיון היסטורי · בדיקה בדיעבד" :
      (state.preview ? "תצוגה מקדימה · " : "") +
      (prior ? "תצלום היסטורי ליום המסחר" : "מצב ליום המסחר");
    const notes = [];
    if (state?.preliminary) notes.push("מצב ראשוני · לא התקבל עדכון סופי תואם לקובצי הפרסום");
    if (state?.cached) notes.push("עותק שמור במכשיר · העדכניות לא אומתה");
    if (state?.incomplete) notes.push("לא כל קובצי הנתונים זמינים");
    if (state && !state.matched) notes.push("אין עדות תואמת לריצה · השווי והפקודות אינם מוצגים כעדכניים");
    document.getElementById("operations").innerHTML =
      '<h2>' + source + (state ? ' · <bdi dir="ltr" style="white-space:nowrap">' + esc(state.last) + '</bdi>'  : "") + '</h2>' +
      notes.map(text => '<div class="warn">' + text + '</div>').join("") +
      '<dl class="ops-grid">' + cells.join("") + '</dl>' +
      (state ? history(state.portfolios) : "");
  }

  function regime(r, last) {
    const quote = n => Number.isFinite(n) && n > 0 ? n.toFixed(2) : "—";
    const aligned = r?.ticker === "QQQ" && r.period === 200 && r.session === last;
    const valid = aligned && r.valid === true && r.observed === last &&
      quote(r.price) !== "—" && quote(r.sma) !== "—" && ["ON", "OFF"].includes(r.decision);
    const numbers = aligned ? r : {};
    const reason = !valid ? "UNKNOWN · סדרה לא מאומתת · " + (r?.reason || "חסרה עדות תואמת") :
      r.decision === "OFF" ? "OFF · סדרה תקינה · המחיר מתחת לסף ולכן המסנן משבית כניסות" :
      "ON · סדרה תקינה · המחיר בסף או מעליו";
    return ["מחיר סגירה QQQ " + quote(numbers.price) + " · SMA200 " + quote(numbers.sma),
      "יום מסחר " + last + " · תצפית " + (r?.observed || "—") + " · מקור " + (r?.source || "—"),
      reason];
  }

  function evidence(p, state) {
    const lines = [];
    const social = p.strategy === "twitter_track";
    const derived = blend(p);
    const screener = p.strategy === "screener_track";
    if (p.history_status?.complete === false) lines.push("⚠ היסטוריה חלקית");
    if (p.valuation_unavailable?.length)
      lines.push("שווי היסטורי בלבד · חסר מחיר " + p.valuation_unavailable.join(", "));
    else if (p.missing_session_mark) lines.push("שווי היסטורי בלבד · חסר רישום ליום זה");
    else if (p.unverified_snapshot) lines.push("שווי היסטורי בלבד · הנתונים לא אומתו");
    if (social || derived) lines.push("מקור חברתי מושבת לבקשת הבעלים · DISABLED · owner_cancelled");
    if (p.execution_block) lines.push("מוקפא · " + p.execution_block);
    if (p.missing_order_prices?.length)
      lines.push("אין מחיר מאומת לפקודה · " + p.missing_order_prices.join(", "));
    if (["momentum_scan", "leveraged_momentum"].includes(p.strategy))
      lines.push(...regime(state.unverified ? null : p.regime_status, state.last));
    if (!derived && blocked(p, state)) {
      const orders = p.frozen_orders?.length ? p.frozen_orders : (p.pending_orders || []);
      if (orders.length || social || screener || p.execution_block) {
        lines.push("פקודות מוקפאות " + orders.length +
          (orders.length ? " · " + orders.map(o => o.side + " " + o.ticker).join(", ") : ""));
      }
    }
    const html = lines.map(text => '<div class="ops-status">' + esc(text) + '</div>').join("");
    if (!screener && !derived) return html;
    const s = p.screener_status || {};
    const age = (Date.now() - Date.parse(s.generated_at)) / 3600000;
    const expired = Date.parse(s.expires_at) <= Date.now();
    const status = expired ? "EXPIRED" : s.status || "UNVERIFIED";
    const mode = frozen(p, state) ? "מוקפא" : s.rebalance ? "איזון" : "החזקה";
    const text = ["סקרינר", status, mode, expired ? "פג תוקף" : s.freeze_reason,
      "גיל " + (Number.isFinite(age) && age >= 0 ? age.toFixed(1) + "h" : "—"),
      s.source, s.verified === true ? "" : "מקור לא מאומת", s.source_commit?.slice(0, 12),
      "run_id " + (s.run_id || "—"), derived ? "תיק נגזר ללא פקודות" : ""];
    return html + '<div class="screener-status">' + esc(text.filter(Boolean).join(" · ")) + '</div>';
  }

  return {excess, matchedReference, load, render, historical, blend, benchmark, comparisons, daily, watch, frozen, blocked, evidence};
})();
