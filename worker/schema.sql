-- 自由之路排行榜與選擇比例（Cloudflare D1）。只存遊戲結果，不存 IP 或任何個人資料；名字只有玩家按「上排行榜」才會公開。
CREATE TABLE IF NOT EXISTS used (sig TEXT PRIMARY KEY, t INTEGER NOT NULL);                       -- 用過的種子票（同一張票只能送一次）
CREATE TABLE IF NOT EXISTS picks (ev TEXT NOT NULL, c TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ev, c));  -- 史實開局每個關頭每種選擇的次數
CREATE TABLE IF NOT EXISTS ages (mode TEXT NOT NULL, k INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (mode, k));  -- 名次分布：k 越大越好（自由：200−格數；沒自由：自由進度 %，最多 99）
CREATE TABLE IF NOT EXISTS board (id INTEGER PRIMARY KEY, mode TEXT NOT NULL, steps INTEGER NOT NULL, pct INTEGER NOT NULL, name TEXT, listed INTEGER NOT NULL DEFAULT 0, sig TEXT NOT NULL UNIQUE, t INTEGER NOT NULL, worth INTEGER NOT NULL DEFAULT 0);  -- 財務自由的局；listed=1 才出現在排行榜；worth 是自由那一刻的淨資產（pct 已不用於排序）
-- 排序：幾格自由（越少越前）→ 淨資產（越多越前）→ 先上榜
CREATE INDEX IF NOT EXISTS board_rank ON board (mode, listed, steps, worth DESC, id);
-- 舊資料庫升級：ALTER TABLE board ADD COLUMN worth INTEGER NOT NULL DEFAULT 0; DROP INDEX IF EXISTS board_top; 再執行上一行
