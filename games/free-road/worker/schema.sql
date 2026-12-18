-- 自由之路排行榜與選擇比例（Cloudflare D1）。只存遊戲結果，不存 IP 或任何個人資料；名字只有玩家按「上排行榜」才會公開。
-- 免費額度的設計見 docs/development.md「後端（Cloudflare）」：每個請求讀寫的列數都有上限，寫入另有每日預算。
-- 按了「上排行榜」的局（財務自由才能上）；worth 是自由那一刻的淨資產，mem 是這一世帶的前世記憶
CREATE TABLE IF NOT EXISTS board (id INTEGER PRIMARY KEY, mode TEXT NOT NULL, steps INTEGER NOT NULL, worth INTEGER NOT NULL, mem TEXT, name TEXT NOT NULL, sig TEXT NOT NULL UNIQUE, t INTEGER NOT NULL);
-- 排序：幾格自由（越少越前）→ 淨資產（越多越前）→ 先上榜
CREATE INDEX IF NOT EXISTS board_rank ON board (mode, steps, worth DESC, id);
-- 全站共用的統計，一列一份 JSON（讀寫都只算一列）：
--   picks         史實開局每個關頭每種選擇的次數 {"關頭:選項": 次數}
--   hist:<開局>    上榜的局的分布 {"格數:淨資產級距": 次數}，用來算排行榜外的名次（級距 1%）
--   day:<YYYYMMDD> 這一天（UTC）用掉的寫入預算
--   feat          全站成就人數 {"end:<結局>": 人數, "ch:<挑戰>": 人數, "first:escape": 人數}，每個瀏覽器每種成就只算一次（用戶端 sv.feat＋伺服器每張票只算一次）
CREATE TABLE IF NOT EXISTS stat (k TEXT PRIMARY KEY, j TEXT NOT NULL) WITHOUT ROWID;
INSERT OR IGNORE INTO stat (k, j) VALUES ('picks', '{}'), ('hist:normal', '{}'), ('hist:hard', '{}'), ('hist:real', '{}'), ('feat', '{}');
-- 送過統計的種子票（同一張票的選擇與成就只算一次）
CREATE TABLE IF NOT EXISTS used (sig TEXT PRIMARY KEY, t INTEGER NOT NULL) WITHOUT ROWID;
-- 從舊版升級（舊資料不保留）：DROP TABLE IF EXISTS ages; DROP TABLE IF EXISTS picks; DROP TABLE IF EXISTS used; DROP TABLE IF EXISTS board; 再執行這個檔案
