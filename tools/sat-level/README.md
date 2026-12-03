# SAT 難度詞彙題 builder
1. node dump.js ../../teacher-exam  (writes all.json, vocab.json in cwd)
2. python3 select.py  (standalone single-sentence vocab MCQs, >=2 SAT-linked options, dedup) -> keep.json
3. python3 build.py  (54 sets x 20, sorted by option word frequency into 3 levels) -> sat-level/data/
Paths in build.py point to /home/claude/repo; edit R if needed.

## 2026-12-02 追加（不重排舊題組）
4. 從最新教甄網站資料重跑 1–2 後：`python3 newq.py`（排除已在 satq-01…54 的題，`from` 與題幹比對）→ 排除題目 note（有爭議）→ new2.json
5. `python3 build_add.py`：依舊題組難度門檻（≥3.19 Level 1、≥2.73 Level 2、其餘 Level 3）接續編號 satq-55 起，只追加不改舊題組（錯題本與進度不受影響）。
6. sat-level 改用自己的 `assets/extra-vocab.js`（複製本機教甄網站最新補充字表），不再依賴 teacher-exam/ 的舊版。

## 2026-12-04 模擬題 Mock（500 題原創）
- 題目原稿：`mock/b01–b10.txt`（每行：短文 ||| 正解; 誘答1; 誘答2; 誘答3）。
- `node pool.js`（產生 pool.json：四套字庫）→ `python3 val.py`（檢查：單一空格、40–65 字、≥8 SAT 詞彙、正解不重複）→ `python3 build.py`（打亂選項、ABCD 各 125、加中文解析 → mock.json）→ `node mkdocx.js`（Word 檔）。
- 網站：sat-level/data/satm-01…25.js（tier 3「模擬題 Mock Test」），題目有 `exp` 欄位，作答後顯示四個選項中文解析。
