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

  /** 說法：白話（預設，給新手）／專業（原始數字＋美債殖利率＋合理價變化）。開關在 settings.js，存 sv.mode */
  const pro = () => document.documentElement.dataset.mode === "pro";
  const amt = (x) => `<span class="${x > 0 ? "up" : x < 0 ? "down" : ""}">${Math.abs(x * 100).toFixed(1)}%</span>`;  // 不帶正負號的漲跌幅
  const mkt = (x) => (x == null ? "" : Math.abs(x) < 0.002 ? "美股大盤當天持平" : `美股大盤當天${x > 0 ? "漲" : "跌"} ${amt(x)}`);
  const bp = (x) => (x == null ? "" : `10 年期美債殖利率 ${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(1)}bp`);
  const px = (x) => (x >= 100 ? x.toFixed(0) : x.toFixed(2));
  /** 人數：6000 → 6 千、144000 → 14 萬 */
  const ppl = (n) => (n < 1e4 ? `${Math.round(n / 1e3)} 千` : `${Math.round(n / 1e4)} 萬`);
  /** 總經事件的白話寫法：{ t: 標籤, h: 一句話, why: 對你的影響 }；欄位由 scripts/build_events.py 固定產生，對不上就回 null 改用專業寫法 */
  function plainMacro(e, ex) {
    let m;
    if (e.type === "cpi" && (m = e.result.match(/(\d+) 月 CPI 年增 (-?[\d.]+)%/))) {
      const v = +m[2];
      return { t: "物價", h: `${m[1]} 月東西比去年${v >= 0 ? "貴了" : "便宜了"} ${Math.abs(v)}%`,
        why: v >= 2.5 ? "比美國央行想要的 2% 高，市場擔心利率降不下來" : "已經接近美國央行想要的 2%，利率比較有機會往下" };
    }
    if (e.type === "cpi" && (m = e.result.match(/(\d+) 月 CPI 月增 ([+-][\d.]+)%/))) {
      const v = +m[2];
      return { t: "物價", h: `${m[1]} 月東西比上個月${v >= 0 ? "貴了" : "便宜了"} ${Math.abs(v)}%`,
        why: v > 0 ? "物價還在漲，美國央行會看著這個數字決定利率" : "物價小幅回落，美國央行比較不用急著升息" };
    }
    if (e.type === "fomc" && e.bp != null) {
      const p = (Math.abs(e.bp) / 100).toFixed(2).replace(/0$/, "");
      return e.bp > 0 ? { t: "利率", h: `美國央行把利率調高 ${p}%`, why: "借錢變貴，通常對股市不利" }
        : e.bp < 0 ? { t: "利率", h: `美國央行把利率調低 ${p}%`, why: "借錢變便宜，通常對股市有利" }
        : { t: "利率", h: "美國央行利率維持不變", why: "和大家預期的一樣時，股市通常反應不大" };
    }
    if (e.type === "nfp" && (m = e.result.match(/(\d+) 月非農新增 ([+-][\d,]+)K/))) {
      const n = +m[2].replace(/,/g, "") * 1000;
      return { t: "工作", h: `${m[1]} 月美國工作${n >= 0 ? "多了" : "少了"} ${ppl(Math.abs(n))}個`,
        why: n < 5e4 ? "新工作很少，景氣可能在降溫" : n > 2e5 ? "工作機會很多，景氣還很熱" : "工作機會穩定增加，景氣還算穩" };
    }
    if (e.type === "gdp") return { t: "景氣", h: "美國經濟成長的數字公布了", why: "反映整體景氣和企業賺錢的大環境" };
    if (e.type === "pce") return { t: "物價", h: "美國人花錢和物價的數字公布了", why: "美國央行最看重的物價指標，會影響利率走向" };
    return null;
  }
  /** 財報的白話寫法：「賺得比預期多 8.3%」 */
  const plainEarn = (e) => { const m = e.result.match(/(超出|低於) ([\d.]+)%/); return m ? `賺得比分析師預期${m[1] === "超出" ? "多" : "少"} ${m[2]}%` : ""; };

  /** 市場快訊：一則一則，{ d: 日期, t: 分類, h: 標題 HTML, r: 補充, href: 行事曆連結 } */
  function wire(S, E) {
    const out = [], d = S.priceDate || today, xs = S.stocks, P = pro();
    const mv = xs.filter((s) => wk(s) != null).sort((a, b) => wk(b) - wk(a));
    if (mv.length) {
      const up = mv.filter((s) => wk(s) > 0).length, top = mv[0], bot = mv.at(-1);
      if (wk(top) > 0) out.push({ d, t: "漲跌", h: `${stk(top)} 這週漲最多，${ud(wk(top))}`, r: `追蹤的 ${mv.length} 檔裡 ${up} 檔上漲、${mv.length - up} 檔下跌` });
      if (wk(bot) < 0) out.push({ d, t: "漲跌", h: `${stk(bot)} 這週跌最多，${ud(wk(bot))}`, r: wk(top) > 0 ? "" : `追蹤的 ${mv.length} 檔全部下跌` });
    }
    // 換區間：上週收盤（spark 倒數第二點的股價與合理價）vs 現在
    const moved = new Set();
    for (const s of xs.filter((s) => s.fair > 0 && s.spark?.length >= 2)) {
      const [p, f] = s.spark.at(-2), a = p > 0 && f > 0 ? zone(p / f - 1) : "", b = zone(s.prem);
      if (!(a && b && a !== b)) continue;
      moved.add(s.ticker);
      out.push({ d, t: "估值", h: `${stk(s)} 從${zt(a)}變成${zt(b)}`,
        r: P ? `合理價 ${px(f)} → ${px(s.fair)}（${pc(s.fair / f - 1)}）、股價 ${px(p)} → ${px(s.price)}` : "股價和合理價的距離這週有明顯變化" });
    }
    // 專業：這週合理價變動 3% 以上（只有數字，資料裡沒有變動原因）
    if (P) for (const s of xs.filter((s) => s.fair > 0 && s.spark?.length >= 2 && !moved.has(s.ticker))) {
      const f = s.spark.at(-2)[1], c = f > 0 ? s.fair / f - 1 : 0;
      if (Math.abs(c) >= 0.03) out.push({ d, t: "估值", h: `${stk(s)} 合理價 ${px(f)} → ${px(s.fair)}（${pc(c)}）`, r: `股價 ${px(s.price)}，距離合理價 ${pc(s.prem, 0)}` });
    }
    for (const s of xs.filter((s) => s.trap))
      out.push({ d, t: "估值", h: `${stk(s)} 比合理價低 ${pc(-s.prem, 0).replace("+", "")}，但被標成價值陷阱${Q("trap")}`, r: "體質正在轉弱，便宜不一定是撿到寶" });
    if (E) {
      const ex = E.explain || {}, MAIN = new Set(["fomc", "cpi", "nfp", "pce", "gdp", "earnings"]);
      const name = (e) => e.scope === "macro" ? (e.label || ex[e.type]?.name || e.type).replace(/（.*?）/g, "")
        : `${e.scope} ${e.type === "earnings" ? "公布財報" : ex[e.type]?.name || e.type}`;
      for (const e of E.events.filter((e) => e.date <= d && e.result && MAIN.has(e.type)).slice(-4)) {
        const href = `calendar.html#${e.date}`, macro = e.scope === "macro";
        const pm = !P && macro ? plainMacro(e, ex) : null;
        if (pm) { out.push({ d: e.date, t: pm.t, h: esc(pm.h), r: `${pm.why}${e.spx != null ? `，${mkt(e.spx)}` : ""}`, href, more: "為什麼重要" }); continue; }
        if (!P && !macro) {
          const pe = plainEarn(e);
          out.push({ d: e.date, t: "財報", h: `${esc(e.scope)} 公布財報${pe ? `：${pe}` : ""}`, r: e.stock != null ? `股價當天${e.stock > 0 ? "漲" : e.stock < 0 ? "跌" : "持平"}${e.stock ? ` ${amt(e.stock)}` : ""}` : "", href, more: "為什麼重要" });
          continue;
        }
        const res = e.result.startsWith(name(e)) ? "" : e.result.replace(/（.*?）/g, "");
        const react = macro ? [e.spx != null ? `當天 S&P 500 ${ud(e.spx)}` : "", P ? bp(e.tnx_bp) : ""].filter(Boolean).join("・")
          : e.stock != null ? `股價 ${ud(e.stock)}` : "";
        out.push({ d: e.date, t: macro ? "總經" : "財報", h: `${esc(name(e))}${res ? `：${esc(res)}` : ""}`, r: react, href, more: "看說明" });
      }
    }
    out.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
    $("wire").innerHTML = out.slice(0, P ? 9 : 7).map((w) => `<li><time datetime="${w.d}">${md(w.d)}</time><span class="t">${w.t}</span>`
      + `<span class="h">${w.h}</span>${w.r || w.href ? `<span class="r">${w.r}${w.href ? `${w.r ? "　" : ""}<a href="${w.href}">${w.more}</a>` : ""}</span>` : ""}</li>`).join("")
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
  /** 「接下來」的白話名稱：不用 GDP、PCE、非農、除息這些詞；對不上就回 null 用原名 */
  function plainName(e) {
    const m = (re) => (e.label || "").match(re)?.[1];
    switch (e.type) {
      case "cpi": return "美國公布上個月物價漲多少";
      case "nfp": return "美國公布上個月多了幾個工作";
      case "fomc": return "美國央行決定利率要不要調";
      case "minutes": return "美國央行公布上次開會的紀錄";
      case "gdp": return m(/第 (\d) 季/) ? `第 ${m(/第 (\d) 季/)} 季美國經濟成長多少` : "美國經濟成長多少";
      case "pce": return m(/(\d+) 月/) ? `${m(/(\d+) 月/)} 月美國人花多少錢、物價漲多少` : "美國人花多少錢、物價漲多少";
      case "earnings": return `${e.scope} 公布上一季賺多少`;
      case "exdiv": return `${e.scope} 發股利`;
    }
    return null;
  }
  const moveTxt = (x) => (Math.abs(x) < 0.002 ? "持平" : `${x > 0 ? "漲" : "跌"} ${amt(x)}`);
  function next(E) {
    const ev = E.events, ex = E.explain || {}, P = pro();
    const name = (e) => (!P && plainName(e)) || (e.scope === "macro" ? (e.label || ex[e.type]?.name || e.type) : `${e.scope} ${e.type === "earnings" ? "公布財報" : ex[e.type]?.name || e.type}`);
    const react = (e) => P ? (e.scope === "macro" ? (e.spx != null ? `當天 S&P 500 ${ud(e.spx)}` : "") : e.stock != null ? `股價 ${ud(e.stock)}` : "")
      : e.scope === "macro" ? (e.spx != null ? `美股大盤當天${moveTxt(e.spx)}` : "") : e.stock != null ? `股價當天${moveTxt(e.stock)}` : "";
    const lastWord = (e) => (P ? `上次${e.type === "exdiv" ? "除息" : "公布"}：` : e.type === "exdiv" ? "上次發股利，" : "上次公布，");
    const up = ev.filter((e) => e.date >= today && e.type !== "split").slice(0, 5);
    $("ev-next").innerHTML = up.map((e) => {
      const last = ev.filter((x) => x.date < today && x.type === e.type && x.scope === e.scope && (x.spx != null || x.stock != null)).at(-1);
      return `<li><a href="calendar.html#${e.date}"><b>${esc(name(e))}</b><time datetime="${e.date}">${mdw(e.date)}</time>${last ? `<span class="r">${lastWord(e)}${react(last)}</span>` : ""}</a></li>`;
    }).join("") || `<li class="muted">近期沒有排定的事件</li>`;
  }

  /** 入口封面（文章上線前先用學習、合理價頂替頭條；桌遊用 index.html 裡的海報圖） */
  function covers(q) {
    const C = window.SVCover?.cover; if (!C) return;
    const set = (id, o) => { const el = $(id)?.querySelector(".cv"); if (el) el.innerHTML = C(o); };
    set("cv-learn", { term: "理財入門", en: "START HERE", big: "6 章", sub: "一章 5～7 分鐘", at: 0.2, tone: "blue", label: "深夜股海猜謎王", h: 420 });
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
      addEventListener("sv:mode", () => { wire(S, E); if (E) next(E); });
    } else $("wire").innerHTML = `<li class="muted">資料暫時讀不到，請稍後再試。</li>`;
    if (E) next(E);
  }
  init();
})();
