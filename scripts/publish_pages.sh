#!/bin/bash
# 把網頁＋資料推到 GitHub Pages（gh-pages 分支）。
# - _site/ = web/static/* ＋ data/summary.json、events.json、history/*.json（網頁用相對路徑讀 data/…）
# - gh-pages 每次只留一個 commit（force push），每天的資料不會累積在 repo 裡
# - 主 repo 沒設定 origin 時直接略過（回傳 0）
# 用法：scripts/publish_pages.sh（daily_update.sh 每天會呼叫）
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE=$(git remote get-url origin 2>/dev/null || true)
if [ -z "$REMOTE" ]; then
  echo "publish: 沒有設定 origin，略過"
  exit 0
fi

rm -rf _site
mkdir -p _site/data/history
rsync -a --exclude='.*' web/static/ _site/   # 不帶隱藏檔（例：瀏覽器測試工具寫在 web/static/.gstack/ 的紀錄）
cp data/summary.json data/events.json _site/data/
cp data/history/*.json _site/data/history/
if [ -d data/logos ]; then mkdir -p _site/data/logos && cp data/logos/* _site/data/logos/; fi
# CSS/JS 網址加版本號：Pages 讓瀏覽器快取 10 分鐘（手機 Safari 可能更久），不加的話更新後手機還看到舊樣式
V=$(date +%Y%m%d%H%M)
sed -i '' -E "s#(href|src)=\"([a-z/.]+\.(css|js))\"#\1=\"\2?v=$V\"#g" _site/*.html
sed -i '' "s/__V__/$V/g" _site/sw.js _site/*.html   # sw 版本＋資料網址版本＝這次發布：瀏覽器拿新資料並清掉舊快取
touch _site/.nojekyll   # 不讓 GitHub 用 Jekyll 處理（保留原樣）

cd _site
git init -q -b gh-pages
git config user.name "$(git -C .. config user.name)"
git config user.email "$(git -C .. config user.email)"
git add -A
git commit -q -m "資料更新 $(date '+%F %H:%M')"
git push -q -f "$REMOTE" gh-pages
echo "publish: 已推送 $(git ls-files | wc -l | tr -d ' ') 個檔案到 gh-pages"
