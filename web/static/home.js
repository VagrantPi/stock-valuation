// 首頁：把每天的 data/summary.json、data/events.json 自動寫成白話重點（沒有外部新聞來源）。
// 估值區間一律用 engine.js 的 verdict()（和合理價頁、個股頁同一個門檻），這裡不另寫算法。
// 用詞維持中性描述：只說發生什麼、落在哪一區，不寫「該買／該賣」。
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? "—" : (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x * 100).toFixed(d) + "%");
  const ud = (x) => `<span class="${x > 0 ? "up" : x < 0 ? "down" : ""}">${pc(x)}</span>`;   // 漲跌色（隨設定）
  /** "2026-12-10" → "12/10（三）" */
  const mdw = (d) => { const t = new Date(d + "T00:00:00Z"); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}（${"日一二三四五六"[t.getUTCDay()]}）`; };
  const ZN = { pos: "便宜", mid: "合理", neg: "偏貴" };
  const zone = (prem) => (prem == null || !isFinite(prem) ? "" : verdict(prem)[0]);   // engine.js
  const zt = (z) => `<b class="${z}">${ZN[z]}</b>`;                                      // 估值色
  const stk = (s) => `<a class="hm-stk" href="stock.html#/${encodeURIComponent(s.ticker)}">${LOGO(s)}<b>${esc(s.ticker)}</b></a>`;
  const today = (() => { const t = new Date(); return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); })();

  /** 這週重點：漲跌、換區間、價值陷阱 */
  function news(S) {
    const xs = S.stocks, out = [];
    const wk = (s) => (s.prevClose > 0 ? s.price / s.prevClose - 1 : null);
    const mv = xs.filter((s) => wk(s) != null).sort((a, b) => wk(b) - wk(a));
    if (mv.length) {
      const up = mv.filter((s) => wk(s) > 0).length, top = mv[0], bot = mv.at(-1);
      out.push(`追蹤的 ${mv.length} 檔裡，這週 ${up} 檔上漲、${mv.length - up} 檔下跌。
        ${wk(top) > 0 ? `漲最多的是 ${stk(top)} ${ud(wk(top))}` : ""}${wk(top) > 0 && wk(bot) < 0 ? "，" : ""}${wk(bot) < 0 ? `跌最多的是 ${stk(bot)} ${ud(wk(bot))}` : ""}。`);
    }
    // 換區間：上週收盤（spark 倒數第二點的股價與合理價）vs 現在
    const moved = xs.filter((s) => s.fair > 0 && s.spark?.length >= 2).map((s) => {
      const [p, f] = s.spark.at(-2);
      return { s, a: p > 0 && f > 0 ? zone(p / f - 1) : "", b: zone(s.prem) };
    }).filter((m) => m.a && m.b && m.a !== m.b);
    out.push(moved.length
      ? moved.map((m) => `${stk(m.s)} 從${zt(m.a)}變成${zt(m.b)}：股價和合理價${Q("fair")}的距離這週有明顯變化。`).join("<br>")
      : `這週沒有股票換區間（便宜、合理、偏貴三區，以合理價${Q("fair")} ±10% 為界）。`);
    for (const s of xs.filter((s) => s.trap))
      out.push(`${stk(s)} 股價比合理價低 ${pc(-s.prem, 0).replace("+", "")}，看起來很便宜，但體質正在轉弱，被標成<b>價值陷阱</b>${Q("trap")}：便宜不一定是撿到寶。`);
    $("news").innerHTML = out.map((t) => `<li>${t}</li>`).join("");
  }

  /** 合理價速覽：三區各幾檔＋色帶 */
  function quick(S) {
    const n = { pos: 0, mid: 0, neg: 0 }; let none = 0;
    for (const s of S.stocks) { const z = s.fair > 0 ? zone(s.prem) : ""; if (z) n[z]++; else none++; }
    const all = n.pos + n.mid + n.neg || 1;
    $("qk-n").innerHTML = ["pos", "mid", "neg"].map((z) => `<span><b class="${z}">${n[z]}</b> 檔${ZN[z]}</span>`).join("");
    $("qk-band").innerHTML = ["pos", "mid", "neg"].filter((z) => n[z]).map((z) => `<i class="${z}" style="flex:${n[z] / all}"></i>`).join("");
    $("qk-more").textContent = `看全部 ${S.stocks.length} 檔的合理價${none ? `（${none} 檔算不出合理價）` : ""} →`;
  }

  /** 市場大事：最近公布（含當天市場反應）、接下來要公布（附上次同類事件的反應） */
  function events(E) {
    const ev = E.events, ex = E.explain || {};
    const name = (e) => e.scope === "macro" ? (e.label || ex[e.type]?.name || e.type)
      : `${esc(e.scope)} ${e.type === "earnings" ? "公布財報" : ex[e.type]?.name || e.type}`;
    const react = (e) => e.scope === "macro" ? (e.spx != null ? `當天 S&P 500 ${ud(e.spx)}` : "")
      : e.stock != null ? `股價 ${ud(e.stock)}` : "";
    const li = (e, body) => `<li><a href="calendar.html#${e.date}"><time>${mdw(e.date)}</time><span><b>${esc(name(e))}</b>${body ? `<br>${body}` : ""}</span></a></li>`;
    const MAIN = new Set(["fomc", "cpi", "nfp", "pce", "gdp", "earnings"]);
    const past = ev.filter((e) => e.date < today && e.result && MAIN.has(e.type)).slice(-4).reverse();
    $("ev-past").innerHTML = past.map((e) => li(e, [e.result.startsWith(name(e)) ? "已公布" : esc(e.result), react(e)].filter(Boolean).join("，"))).join("") || `<li class="muted">最近沒有公布的大事</li>`;
    const next = ev.filter((e) => e.date >= today && e.type !== "split").slice(0, 5);
    $("ev-next").innerHTML = next.map((e) => {
      const last = ev.filter((x) => x.date < today && x.type === e.type && x.scope === e.scope && (x.spx != null || x.stock != null)).at(-1);
      return li(e, last ? `上次${e.type === "exdiv" ? "除息" : "公布"}：${react(last)}` : "");
    }).join("") || `<li class="muted">近期沒有排定的事件</li>`;
  }

  async function init() {
    const [rs, re] = await Promise.all([
      window.SV_PRE?.summary || fetch("data/summary.json" + (window.SV_Q || ""), window.SV_OPT).catch(() => null),
      window.SV_PRE?.events || fetch("data/events.json" + (window.SV_Q || ""), window.SV_OPT).catch(() => null),
    ]);
    if (rs?.ok) {
      const S = await rs.json();
      $("asof").textContent = `${S.priceDate ? `股價是美股 ${mdw(S.priceDate)}的收盤價` : "股價是最新一週的收盤價"}，不是即時報價；每個交易日隔天早上 8 點前（台灣時間）更新。`;
      news(S); quick(S);
    } else $("news").innerHTML = `<li class="muted">資料暫時讀不到，請稍後再試。</li>`;
    if (re?.ok) events(await re.json());
  }
  init();
})();
