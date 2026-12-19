// 首頁（報紙頭版）：把每天的 data/summary.json、data/events.json 自動寫成一則一則的「市場快訊」（沒有外部新聞來源）。
// 估值區間一律用 engine.js 的 verdict()（和合理價頁、個股頁同一個門檻），這裡不另寫算法。
// 用詞維持中性描述：只說發生什麼、落在哪一區，不寫「該買／該賣」。
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? "—" : (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x * 100).toFixed(d) + "%");
  const ud = (x) => `<span class="${x > 0 ? "up" : x < 0 ? "down" : ""}">${pc(x)}</span>`;   // 漲跌色（隨設定）
  /** "2026-12-10" → "12/10" ／ "12/10（三）" */
  const md = (d) => { const t = new Date(d + "T00:00:00Z"); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}`; };
  const mdw = (d) => `${md(d)}（${"日一二三四五六"[new Date(d + "T00:00:00Z").getUTCDay()]}）`;
  const ZN = { pos: "便宜", mid: "合理", neg: "偏貴" };
  const zone = (prem) => (prem == null || !isFinite(prem) ? "" : verdict(prem)[0]);   // engine.js
  const zt = (z) => `<b class="${z}">${ZN[z]}</b>`;                                      // 估值色
  const stk = (s) => `<a class="hm-stk" href="stock.html#/${encodeURIComponent(s.ticker)}">${LOGO(s)}<b>${esc(s.ticker)}</b></a>`;
  const today = (() => { const t = new Date(); return new Date(t.getTime() - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); })();
  const wk = (s) => (s.prevClose > 0 ? s.price / s.prevClose - 1 : null);
  /** 合理價量尺的位置：−60%～0 佔左 45%，0～+150% 用對數壓縮佔右 55%（偏貴的股票常常差很多） */
  const pos = (p) => { const v = Math.max(-0.6, Math.min(1.5, p)); return v < 0 ? ((v + 0.6) / 0.6) * 45 : 45 + (Math.log1p(v) / Math.log1p(1.5)) * 55; };

  /** 市場快訊：一則一則，{ d: 日期, t: 分類, h: 標題 HTML, r: 補充 } */
  function wire(S, E) {
    const out = [], d = S.priceDate || today, xs = S.stocks;
    const mv = xs.filter((s) => wk(s) != null).sort((a, b) => wk(b) - wk(a));
    if (mv.length) {
      const up = mv.filter((s) => wk(s) > 0).length, top = mv[0], bot = mv.at(-1);
      if (wk(top) > 0) out.push({ d, t: "漲跌", h: `${stk(top)} 這週漲最多，${ud(wk(top))}`, r: `追蹤的 ${mv.length} 檔裡 ${up} 檔上漲、${mv.length - up} 檔下跌` });
      if (wk(bot) < 0) out.push({ d, t: "漲跌", h: `${stk(bot)} 這週跌最多，${ud(wk(bot))}`, r: wk(top) > 0 ? "" : `追蹤的 ${mv.length} 檔全部下跌` });
    }
    // 換區間：上週收盤（spark 倒數第二點的股價與合理價）vs 現在
    for (const s of xs.filter((s) => s.fair > 0 && s.spark?.length >= 2)) {
      const [p, f] = s.spark.at(-2), a = p > 0 && f > 0 ? zone(p / f - 1) : "", b = zone(s.prem);
      if (a && b && a !== b) out.push({ d, t: "估值", h: `${stk(s)} 從${zt(a)}變成${zt(b)}`, r: "股價和合理價的距離這週有明顯變化" });
    }
    for (const s of xs.filter((s) => s.trap))
      out.push({ d, t: "估值", h: `${stk(s)} 比合理價低 ${pc(-s.prem, 0).replace("+", "")}，但被標成價值陷阱${Q("trap")}`, r: "體質正在轉弱，便宜不一定是撿到寶" });
    if (E) {
      const ex = E.explain || {}, MAIN = new Set(["fomc", "cpi", "nfp", "pce", "gdp", "earnings"]);
      const name = (e) => e.scope === "macro" ? (e.label || ex[e.type]?.name || e.type).replace(/（.*?）/g, "")
        : `${e.scope} ${e.type === "earnings" ? "公布財報" : ex[e.type]?.name || e.type}`;
      for (const e of E.events.filter((e) => e.date <= d && e.result && MAIN.has(e.type)).slice(-4)) {
        const res = e.result.startsWith(name(e)) ? "" : e.result.replace(/（.*?）/g, "");
        const react = e.scope === "macro" ? (e.spx != null ? `當天 S&P 500 ${ud(e.spx)}` : "") : e.stock != null ? `股價 ${ud(e.stock)}` : "";
        out.push({ d: e.date, t: e.scope === "macro" ? "總經" : "財報", h: `${esc(name(e))}${res ? `：${esc(res)}` : ""}`, r: react, href: `calendar.html#${e.date}` });
      }
    }
    out.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
    $("wire").innerHTML = out.slice(0, 7).map((w) => `<li><time datetime="${w.d}">${md(w.d)}</time><span class="t">${w.t}</span>`
      + `<span class="h">${w.h}</span>${w.r ? `<span class="r">${w.r}${w.href ? `　<a href="${w.href}">看說明</a>` : ""}</span>` : ""}</li>`).join("")
      || `<li class="muted">這週沒有新的快訊</li>`;
  }

  /** 合理價速覽：三區各幾檔＋每檔一根指針（公司標誌） */
  function quick(S) {
    const n = { pos: 0, mid: 0, neg: 0 }, ok = S.stocks.filter((s) => s.fair > 0 && zone(s.prem));
    for (const s of ok) n[zone(s.prem)]++;
    $("qk-n").innerHTML = ["pos", "mid", "neg"].map((z) => `<span class="${z}"><b>${n[z]}</b>檔${ZN[z]}</span>`).join("");
    const none = S.stocks.length - ok.length;
    $("qk-more").textContent = `看全部 ${S.stocks.length} 檔${none ? `（${none} 檔算不出合理價）` : ""} →`;
    let prev = null;
    const pins = ok.slice().sort((a, b) => a.prem - b.prem).map((s) => {
      const x = pos(s.prem), l = prev && x - prev.x < 3.2 ? prev.l + 1 : 0; prev = { x, l };   // 太靠近就往上疊
      return `<a class="qr-pin" href="stock.html#/${encodeURIComponent(s.ticker)}" style="left:${x.toFixed(2)}%;--l:${l}" aria-label="${esc(s.ticker)}：${verdict(s.prem)[1]}，股價和合理價差 ${pc(s.prem, 0)}" title="${esc(s.ticker)} ${pc(s.prem, 0)}">${LOGO(s)}</a>`;
    });
    const lift = Math.max(0, ...pins.map((p) => +p.match(/--l:(\d+)/)[1]));
    $("qr").style.marginTop = `${lift * 28 + 26}px`;
    $("qr").innerHTML = `<div class="qr-band" aria-hidden="true"><i class="pos" style="width:${pos(-0.1)}%"></i><i class="mid" style="width:${pos(0.1) - pos(-0.1)}%"></i><i class="neg" style="flex:1"></i></div>`
      + pins.join("") + `<div class="qr-ax" aria-hidden="true">${[[-0.5, "−50%"], [0, "合理價"], [0.5, "+50%"], [1.5, "+150%"]].map(([v, t]) => `<span style="left:${pos(v)}%">${t}</span>`).join("")}</div>`;
    return { n, ok };
  }

  /** 接下來：5 件排定的大事，附上次同類事件的市場反應 */
  function next(E) {
    const ev = E.events, ex = E.explain || {};
    const name = (e) => e.scope === "macro" ? (e.label || ex[e.type]?.name || e.type) : `${e.scope} ${e.type === "earnings" ? "公布財報" : ex[e.type]?.name || e.type}`;
    const react = (e) => e.scope === "macro" ? (e.spx != null ? `當天 S&P 500 ${ud(e.spx)}` : "") : e.stock != null ? `股價 ${ud(e.stock)}` : "";
    const up = ev.filter((e) => e.date >= today && e.type !== "split").slice(0, 5);
    $("ev-next").innerHTML = up.map((e) => {
      const last = ev.filter((x) => x.date < today && x.type === e.type && x.scope === e.scope && (x.spx != null || x.stock != null)).at(-1);
      return `<li><a href="calendar.html#${e.date}"><b>${esc(name(e))}</b><time datetime="${e.date}">${mdw(e.date)}</time>${last ? `<span class="r">上次${e.type === "exdiv" ? "除息" : "公布"}：${react(last)}</span>` : ""}</a></li>`;
    }).join("") || `<li class="muted">近期沒有排定的事件</li>`;
  }

  /** 三張入口封面（文章上線前先用學習、桌遊、合理價頂替頭條） */
  function covers(q) {
    const C = window.SVCover?.cover; if (!C) return;
    const set = (id, o) => { const el = $(id)?.querySelector(".cv"); if (el) el.innerHTML = C(o); };
    set("cv-learn", { term: "理財入門", en: "START HERE", big: "5 題", sub: "一次 30 秒", at: 0.2, tone: "blue", label: "理財入門練習", h: 420 });
    set("cv-game", { term: "自由之路", en: "BOARD GAME", big: "25 歲", sub: "重新開始", at: 0.12, tone: "rust", label: "理財桌遊自由之路" });
    if (q) {
      const all = q.ok.length, mid = q.ok.map((s) => s.prem).sort((a, b) => a - b)[Math.floor(all / 2)];
      set("cv-fair", { term: "合理價", en: "FAIR VALUE", big: `${q.n.neg} / ${all}`, sub: "檔偏貴", at: pos(mid ?? 0) / 100, tone: "ink", label: "合理價" });
      $("fair-dek").textContent = `追蹤的 ${all} 檔裡，${q.n.pos} 檔便宜、${q.n.mid} 檔合理、${q.n.neg} 檔偏貴。每檔股價落在量尺哪裡，一眼看懂。`;
    } else set("cv-fair", { term: "合理價", en: "FAIR VALUE", tone: "ink" });
  }

  async function init() {
    covers(null);
    const [rs, re] = await Promise.all([
      window.SV_PRE?.summary || fetch("data/summary.json" + (window.SV_Q || ""), window.SV_OPT).catch(() => null),
      window.SV_PRE?.events || fetch("data/events.json" + (window.SV_Q || ""), window.SV_OPT).catch(() => null),
    ]);
    const S = rs?.ok ? await rs.json() : null, E = re?.ok ? await re.json() : null;
    if (S) {
      $("asof").textContent = `${S.priceDate ? `股價是美股 ${mdw(S.priceDate)}的收盤價` : "股價是最新一週的收盤價"}，不是即時報價`;
      wire(S, E); covers(quick(S));
    } else $("wire").innerHTML = `<li class="muted">資料暫時讀不到，請稍後再試。</li>`;
    if (E) next(E);
  }
  init();
})();
