// 入門文章的清單（唯一來源）：首頁頭條與文章卡、文章結尾的「延伸閱讀」都讀這裡。
// 新增一篇：這裡加一行、read.html 加一張卡（寫在 HTML，沒有 JS 也看得到）、scripts/build_banners.mjs 加一個場景，其餘見 docs/development.md 10-1。
(() => {
  const SEASON = ["", "錢怎麼會長大", "看懂股價貴不貴", "欸，這是什麼意思？", "認真讀"];   // 4＝深入篇，接在短篇後面；3＝生活裡會遇到的問題，每篇獨立、1 分鐘、不編號
  const R = [
    ["compound", 1, "2026-12-20", "複利：雪球為什麼越滾越快", "存 10 萬、每年賺 6%，30 年後變 57 萬。"],
    ["inflation", 1, "2026-12-20", "通膨：你的錢在偷偷變小", "30 年後一個便當要 243 元，看物價怎麼吃掉你的錢。"],
    ["diversify", 1, "2026-12-21", "分散：別把雞蛋放同一個籃子", "全押一家可能歸零，8 家都買變 14.1 萬。"],
    ["dca", 1, "2026-12-21", "定期定額：跌的時候反而買得多", "股價跌了又回到原點，6 萬卻變 8.5 萬。"],
    ["hold", 1, "2026-12-21", "抱著還是進進出出：錯過最好的幾週", "抱 10 年變 4 倍，只錯過 10 週就連本金都不到。"],
    ["emergency", 1, "2026-12-21", "先存緊急預備金再投資", "意外和大跌常常一起來，抽張意外卡看看夠不夠。"],
    ["share", 2, "2026-12-21", "股票：買下一小塊公司", "花 1 萬就能當早餐店 1% 的老闆。"],
    ["eps", 2, "2026-12-21", "EPS：每一股賺多少", "店賺 10 萬、切成 1,000 股，每股賺 100 元。"],
    ["pe", 2, "2026-12-21", "本益比：幾年賺回股價", "一股 1,000 元、一年賺 100 元，要 10 年才回本。"],
    ["yield", 2, "2026-12-21", "殖利率：每年領回多少", "股價腰斬，殖利率反而從 4% 變 8%。"],
    ["growth", 2, "2026-12-21", "成長：為什麼貴的也有人買", "公司越賺越多，抱 10 年卻賠 46%。"],
    ["ruler", 2, "2026-12-22", "合理價量尺：把幾種算法合起來", "四種算法、四個答案，該信哪個？"],
    ["compound-deep", 4, "2026-12-30", "複利的 6%，真的每年都有嗎？", "平均每年賺 11%，可是 37 年裡只有 3 年真的接近。"],
    ["inflation-deep", 4, "2026-12-31", "錢放定存，追得上物價嗎？", "過去 25 年小贏，最近五年輸了 4%。"],
    ["etf-deep", 4, "2026-12-31", "0050 真的分散嗎？", "裝了 50 家公司，一家就占六成。"],
    ["dca-deep", 4, "2026-12-31", "一次買進，還是分 12 個月買？", "試了 455 次，一次買贏了 81%。"],
    ["rate", 3, "2026-12-29", "廣告說存款 10%，我怎麼只拿到 250 元？", "戶頭有 5 萬，10% 不是 5,000 元嗎？"],
    ["minpay", 3, "2026-12-30", "帳單寫最低繳 3,000，那我繳 3,000 就好？", "刷了 3 萬，每期只繳最低，最後會多付多少？"],
    ["etf", 3, "2026-12-30", "同學都在買 0050，那是什麼？", "一個裝了 50 家公司的便當，裡面誰最多？"],
    ["oddlot", 3, "2026-12-30", "一張股票要上百萬，學生怎麼買？", "台積電一張 214 萬，其實可以只買 1 股。"],
    ["fx", 3, "2026-12-30", "去日本玩，現在換錢划算嗎？", "換 10 萬日圓，最便宜和最貴差多少？"],
  ];
  const list = R.map(([id, season, date, title, dek]) => ({ id, season, series: SEASON[season], date, title, dek, mins: [0, 2, 2, 1, 5][season], href: `read-${id}.html`, img: `banner/${id}.svg` }));
  const read = () => { try { return JSON.parse(localStorage.getItem("sv.read") || "{}"); } catch { return {}; } };
  /** 一張文章卡。lazy=false 用在第一眼就看得到的圖 */
  const card = (a, { cls = "", h = "h3", lazy = true, done = read()[a.id] } = {}) => `<a class="ac ${cls}${done ? " done" : ""}" href="${a.href}" data-id="${a.id}">
    <span class="ac-img"><img src="${a.img}" alt="" width="1200" height="675"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></span>
    <span class="ac-tags">${a.season < 3 ? "<i>入門</i>" : ""}<i>${a.series}</i></span><${h}>${a.title}</${h}><p>${a.dek}</p>
    <span class="ac-meta"><time datetime="${a.date}">${a.date.replaceAll("-", "/")}</time><span>約 ${a.mins} 分鐘</span><em>讀過了</em></span></a>`;
  /** 接著該讀的順序：從第一篇沒讀過的開始往後排，讀過的放最後；全部讀過就從最新一篇開始 */
  const queue = () => {
    const r = read(), i = list.findIndex((a) => !r[a.id]);
    if (i < 0) return [...list].reverse();
    const rest = [...list.slice(i), ...list.slice(0, i)];
    return [...rest.filter((a) => !r[a.id]), ...rest.filter((a) => r[a.id])];
  };
  window.SVArticles = { list, card, queue, read };
})();
