#!/bin/bash
# 每日更新網頁資料：SEC EDGAR 財報 + yfinance 股價 → data/history/*.json；總覽卡片 → data/summary.json；行事曆事件 → data/events.json
# 由 launchd（scripts/launchd/com.stockval.daily.plist）在台灣時間週二～週六 07:37 觸發，
# 也就是美股每個交易日收盤（台灣 04:00～05:00）之後。網頁伺服器不必重啟，下次重新整理就會讀到新檔。
# 最後把網頁＋資料推到 GitHub Pages（scripts/publish_pages.sh；沒設定 origin 就略過）。
set -uo pipefail
cd "$(dirname "$0")/.."
LOG=logs/daily_update.log
# log 只留最後 2000 行，避免無限長大
[ -f "$LOG" ] && tail -n 2000 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"
{
  rc=0; core=0  # core≠0：估值或總覽失敗，不發布（避免把壞掉的資料推上網）
  echo "=== $(date '+%F %T') 開始"
  if .venv/bin/python scripts/build_history.py 2>&1 | grep -v -i warning; [ "${PIPESTATUS[0]}" -eq 0 ]; then
    echo "=== $(date '+%F %T') 估值資料完成"
  else
    echo "=== $(date '+%F %T') 估值資料失敗"; rc=1; core=1
  fi
  # 公司 logo：只補缺的，失敗不影響其他步驟
  .venv/bin/python scripts/build_logos.py 2>&1 | grep -v -i warn
  # 總覽卡片：用網頁同一份 engine.js 算（launchd 的 PATH 沒有 nvm，找不到再到 ~/.nvm 找）
  NODE=$(command -v node || ls -d "$HOME"/.nvm/versions/node/*/bin/node 2>/dev/null | tail -n 1)
  if [ -n "$NODE" ] && "$NODE" scripts/build_summary.mjs; then
    echo "=== $(date '+%F %T') 總覽完成"
  else
    echo "=== $(date '+%F %T') 總覽失敗（node: ${NODE:-找不到}）"; rc=1; core=1
  fi
  # 行事曆獨立執行：失敗不影響估值資料
  if .venv/bin/python scripts/build_events.py 2>&1 | grep -v -i warn; [ "${PIPESTATUS[0]}" -eq 0 ]; then
    echo "=== $(date '+%F %T') 行事曆完成"
  else
    echo "=== $(date '+%F %T') 行事曆失敗"; rc=1
  fi
  # 發布：行事曆失敗仍照發（沿用上次的 events.json）
  if [ $core -ne 0 ]; then
    echo "=== $(date '+%F %T') 略過發布（估值或總覽失敗）"
  elif scripts/publish_pages.sh; then
    echo "=== $(date '+%F %T') 發布完成"
  else
    echo "=== $(date '+%F %T') 發布失敗"; rc=1
  fi
  exit $rc
} >> "$LOG" 2>&1
