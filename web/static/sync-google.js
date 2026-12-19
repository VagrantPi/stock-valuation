// 跨裝置同步（選用）：把「我關注的股票」存進使用者自己 Google 雲端硬碟的「應用程式資料夾」（appDataFolder）。
// - 那個資料夾使用者在雲端硬碟看不到、別的 App 讀不到；我們沒有伺服器，也看不到任何人的資料。
// - 權限只要 drive.appdata（Google 歸類為非敏感權限）；Drive API 的 Standard 方案不會產生費用。
// - 沒有後端：網頁直接向 Google 取 access token（Google Identity Services 的 token client），token 只放記憶體，約一小時失效。
// - Google 規定取 token 必須由使用者點擊觸發 → 不做背景同步：token 有效時按星號會自動上傳；失效後設定裡顯示「有未同步的變更」。
// - Google 的登入程式只在打開設定時才載入，平常不載入；入口在設定面板（settings.js 建立的 dialog），這支只往裡面加一段。
// - CLIENT_ID 是公開值（本來就會出現在網頁原始碼，不是密鑰）；空字串時整個功能不顯示。
(() => {
  const CLIENT_ID = "648357085355-tcgfur0auv1uvjk2eds6likgl04hna5g.apps.googleusercontent.com";
  const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
  const FILE = "sv-fav.json", META = "sv.sync", API = "https://www.googleapis.com";
  if (!CLIENT_ID || !window.FAV) return;
  const form = document.querySelector("dialog.settings form"); if (!form) return;

  const box = document.createElement("fieldset");
  box.innerHTML = `<legend>跨裝置同步關注清單</legend><div class="st-sync" id="st-sync"></div>`;
  form.lastElementChild.before(box);   // 放在最後的「完成」按鈕上面

  let meta = (() => { try { return JSON.parse(localStorage.getItem(META) || "{}"); } catch { return {}; } })();
  const saveMeta = () => { try { localStorage.setItem(META, JSON.stringify(meta)); } catch {} };
  let token = null, exp = 0, tc = null, gis = null, busy = false, err = "", timer = 0;
  const inApp = /\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(navigator.userAgent);   // App 內建瀏覽器：Google 不允許在裡面登入
  const fresh = () => token && Date.now() < exp - 60e3;
  const when = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

  function render() {
    const el = box.querySelector("#st-sync");
    if (inApp) {
      el.innerHTML = `<p>在 LINE、Facebook 等 App 裡無法登入 Google。請用 Safari 或 Chrome 開啟這個網址再同步。</p>
        <button type="button" class="st-done" data-s="copy">複製網址</button>`;
      return;
    }
    const why = `<p class="muted" style="margin:0 0 8px">存在你自己的 Google 雲端硬碟（隱藏的應用程式資料夾，只放關注清單，我們看不到）。<a href="privacy.html">隱私權說明</a></p>`;
    if (!meta.on) {
      el.innerHTML = `<p>換手機或電腦也能看到你關注的股票。</p>${why}
        <button type="button" class="st-done" data-s="go"${busy ? " disabled" : ""}>${busy ? "同步中…" : "用 Google 帳號同步"}</button>${err ? `<p class="alert">${err}</p>` : ""}`;
      return;
    }
    el.innerHTML = `<p>${busy ? "同步中…" : `已開啟同步${meta.at ? `，上次 ${when(meta.at)}` : ""}${meta.dirty ? `。<b class="alert">有未同步的變更</b>` : ""}`}</p>${why}
      <button type="button" class="st-done" data-s="go"${busy ? " disabled" : ""}>立即同步</button>
      <button type="button" class="st-off" data-s="off">中斷同步</button>${err ? `<p class="alert">${err}</p>` : ""}`;
  }

  const loadGIS = () => (gis ||= new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = ok; s.onerror = () => { gis = null; no(new Error("無法載入 Google 登入，請確認網路後再試")); };
    document.head.append(s);
  }));

  /** 取 token：一定要在使用者點擊裡呼叫（Google 規定）。第一次要同意；之後 prompt:"" 不再問。 */
  function getToken() {
    if (fresh()) return Promise.resolve(token);
    return loadGIS().then(() => new Promise((ok, no) => {
      tc ||= google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPE, callback: () => {} });
      tc.callback = (r) => {
        if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return no(new Error("沒有取得雲端硬碟的權限，未同步"));
        token = r.access_token; exp = Date.now() + (+r.expires_in || 3600) * 1000; ok(token);
      };
      tc.error_callback = (e) => no(new Error(e?.type === "popup_closed" ? "登入視窗被關掉了，未同步" : "登入視窗被擋下來了，請再按一次"));
      tc.requestAccessToken({ prompt: meta.on ? "" : "consent" });
    }));
  }

  async function api(path, opt = {}) {
    const r = await fetch(API + path, { ...opt, headers: { Authorization: `Bearer ${token}`, ...(opt.headers || {}) } });
    if (r.status === 401) { token = null; throw new Error("登入已過期，請再按一次同步"); }
    if (!r.ok) throw new Error(`同步失敗（${r.status}），請稍後再試`);
    return r;
  }

  /** 下載 → 合併（每檔取時間較新的）→ 上傳。 */
  async function sync() {
    const q = encodeURIComponent(`name='${FILE}'`);
    const id = (await (await api(`/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)&pageSize=1`)).json()).files?.[0]?.id;
    if (id) { try { FAV.merge(await (await api(`/drive/v3/files/${id}?alt=media`)).json()); } catch (e) { if (/過期/.test(e.message)) throw e; } }
    const body = JSON.stringify(FAV.snapshot());
    if (id) await api(`/upload/drive/v3/files/${id}?uploadType=media`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body });
    else {
      const b = "sv" + Math.random().toString(36).slice(2);
      await api(`/upload/drive/v3/files?uploadType=multipart`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${b}` },
        body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ["appDataFolder"] })}\r\n` +
              `--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--` });
    }
    meta = { on: true, at: Date.now(), dirty: false }; saveMeta();
  }

  async function run(interactive) {
    if (busy) return;
    busy = true; err = ""; render();
    try { if (interactive) await getToken(); else if (!fresh()) throw new Error(""); await sync(); }
    catch (e) { err = e.message; if (meta.on) { meta.dirty = true; saveMeta(); } }
    busy = false; render();
  }

  box.addEventListener("click", (e) => {
    const s = e.target.dataset.s; if (!s) return;
    if (s === "go") run(true);
    else if (s === "copy") navigator.clipboard?.writeText(location.href).then(() => { e.target.textContent = "已複製"; });
    else if (s === "off") {
      if (token) google.accounts.oauth2.revoke(token, () => {});
      token = null; meta = { on: false }; saveMeta(); err = ""; render();   // 這台裝置上的關注清單保留
    }
  });
  // 這台裝置按了星號：token 還有效就自動上傳（等 1.5 秒合併連按）；否則記成「有未同步的變更」
  FAV.onchange((d) => {
    if (!d.local || !meta.on) return;
    if (fresh()) { clearTimeout(timer); timer = setTimeout(() => run(false), 1500); }
    else { meta.dirty = true; saveMeta(); render(); }
  });
  // 打開設定時先載入 Google 登入程式：之後按「同步」時才能在同一次點擊裡直接跳出登入視窗（否則可能被瀏覽器擋）
  document.querySelectorAll("[data-settings]").forEach((b) => b.addEventListener("click", () => { if (!inApp) loadGIS().catch(() => {}); }));
  render();
})();
