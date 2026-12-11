#!/usr/bin/env node
// 總覽卡片資料：用詳情頁同一份 web/static/engine.js 算每檔的綜合合理價等，輸出 data/summary.json。
// 設定與詳情頁預設相同：區間 10 年、綜合、長期持有檢查 5 年。
// 用法：node scripts/build_summary.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = fs.readFileSync(path.join(ROOT, "web/static/engine.js"), "utf8");
const ctx = vm.createContext({ console });
// engine.js 的 const 宣告不會掛到 global，附一行把要用的東西匯出
vm.runInContext(src + "\nglobalThis.E = { state, enrich, peerMedians, compute, threePrices, holdChecks, verdict, isTrap, TYPES };", ctx);
const E = ctx.E;

const watch = JSON.parse(fs.readFileSync(path.join(ROOT, "config/watchlist.json"), "utf8"));
const LEVEL = { "明顯低於合理價": -2, "偏便宜": -1, "落在合理區間（±10%）": 0, "偏貴": 1, "明顯高於合理價": 2 };
// 公司 logo：scripts/build_logos.py 抓到 data/logos/，有檔案才給相對路徑（網頁沒有時顯示代號首字）
const logoOf = (tk) => ["png", "svg", "jpg", "ico"].map((e) => `data/logos/${tk}.${e}`).find((f) => fs.existsSync(path.join(ROOT, f))) || null;
const r2 = (x) => (x == null || !isFinite(x) ? null : Math.round(x * 100) / 100);

const stocks = [];
for (const s of watch.stocks) {
  const fp = path.join(ROOT, "data/history", `${s.ticker}.json`);
  if (!fs.existsSync(fp)) { console.error(`[summary] 缺 ${s.ticker} 歷史資料，略過`); continue; }
  const data = JSON.parse(fs.readFileSync(fp, "utf8"));
  Object.assign(E.state, { t: s.ticker, m: "mix", range: 10, mos: 0.9, holdN: 5, data });
  E.state.qs = E.enrich(data.quarters);
  E.state.peerMed = E.peerMedians(data);
  const res = E.compute();
  const last = res.rows.at(-1), q = last.q, t = E.threePrices(res);
  const prem = t ? last.price / t.fair - 1 : null;
  const [, vtext] = E.verdict(prem);
  const hold = E.holdChecks(5);
  const prev = data.prices.at(-2);
  stocks.push({
    ticker: s.ticker, name: data.name, market: s.market, group: s.group,
    date: last.date, price: r2(last.price), prevClose: prev ? r2(prev[1]) : null,
    fair: r2(t?.fair), cheap: r2(t?.cheap), exp: r2(t?.exp), prem: prem == null ? null : Math.round(prem * 1e4) / 1e4,
    verdict: vtext, level: prem == null ? null : LEVEL[vtext],
    type: q ? E.TYPES[q.type].name : null,
    hold: { score: hold.score, n: hold.n },
    f: q ? { score: q.f.score, n: q.f.n } : null,
    yield: q && q.dps > 0 ? Math.round((q.dps / last.price) * 1e4) / 1e4 : 0,
    trap: E.isTrap(last), peak: !!q?.peak, est: !!q?.est,  // est：最新一季是年化暫估（剛上市、尚無年報）
    spark: res.rows.slice(-52).map((r) => [r2(r.price), r2(r.v.mix)]),
    built: data.built,
    logo: logoOf(s.ticker),
    priceDate: data.price_date || null,  // 最近一個交易日（美東）；舊資料沒有時網頁退回「當週」寫法
  });
}

const out = { built: new Date().toLocaleString("sv-SE").slice(0, 16)  /* 本機時間 */,
              priceDate: stocks.map((s) => s.priceDate).filter(Boolean).sort().at(-1) || null,
              markets: watch.markets, groups: watch.groups, stocks };
const dst = path.join(ROOT, "data/summary.json");
fs.writeFileSync(dst + ".tmp", JSON.stringify(out));
fs.renameSync(dst + ".tmp", dst);
console.log(`summary: ${stocks.length} 檔 → data/summary.json`);
for (const x of stocks) console.log(`  ${x.ticker} $${x.price} 合理 ${x.fair} (${x.verdict}) 持有 ${x.hold.score}/${x.hold.n} F ${x.f?.score}/${x.f?.n}${x.trap ? " 陷阱" : ""}`);
