#!/usr/bin/env python3
"""股價合理性看板本機伺服器 — 唯讀提供網頁與資料檔，零第三方依賴。

- 網頁在 web/static/（遊戲在 games/*/web/，找不到時依序找）；資料在 data/（build_history.py / build_summary.mjs / build_events.py 產生），本程式只讀不寫
- 網頁用相對路徑讀 data/summary.json、data/events.json、data/history/<代號>.json，
  與 GitHub Pages（scripts/publish_pages.sh 把同樣的檔案放上去）完全相同
- /data/ 只開放上述白名單檔案；只綁 127.0.0.1，不需驗證
- 啟動：python3 web/server.py [port]（預設 8788，避開 poly5m 的 8787）
"""
import glob
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(BASE, "static")
GAMES = sorted(glob.glob(os.path.join(BASE, "..", "games", "*", "web")))  # 遊戲的前端：web/static 找不到時依序找，和發布到 Pages 時合併到根目錄的結果一樣
DATA = os.path.join(BASE, "..", "data")
DATA_OK = re.compile(r"/data/(summary\.json|events\.json|history/[A-Z.\-]{1,10}\.json|logos/[A-Z.\-]{1,10}\.(png|svg|jpg|ico))")  # 白名單，其餘 data/ 檔案不外流
CTYPE = {"html": "text/html; charset=utf-8", "js": "text/javascript", "css": "text/css",
         "json": "application/json; charset=utf-8", "png": "image/png", "svg": "image/svg+xml",
         "webmanifest": "application/manifest+json", "woff2": "font/woff2",
         "jpg": "image/jpeg", "ico": "image/x-icon"}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlparse(self.path).path
        m = DATA_OK.fullmatch(path)
        if m:
            root, rel = DATA, m.group(1)
        elif path.startswith("/data/"):
            return self._send(404, "text/plain", b"not found")
        else:
            root, rel = STATIC, "index.html" if path == "/" else path.lstrip("/")
        for r in [root] + (GAMES if root == STATIC else []):
            real_root = os.path.realpath(r)
            fp = os.path.realpath(os.path.join(r, rel))
            if fp.startswith(real_root + os.sep) and os.path.isfile(fp):
                with open(fp, "rb") as f:
                    return self._send(200, CTYPE.get(fp.rsplit(".", 1)[-1], "application/octet-stream"), f.read())
        self._send(404, "text/plain", b"not found")

    def _send(self, code, ctype, body):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8788
    print(f"股價合理性看板 http://127.0.0.1:{port}")
    ThreadingHTTPServer.request_queue_size = 64  # 預設 5：頁面一次載入多個模組時會被重設連線
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
