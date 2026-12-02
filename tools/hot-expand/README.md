# Hot Words zone expansion (synonym groups)
Lessons 1–28 (synonym lessons) got extra SAT cards (`added: true`, ★); Lessons 36–92 are new groups built from
`SAT-learning-and-quiz-combined-sources/data/synonym-groups.json` (seeds + curated additions; antonym pairs in `opp`).
Card text (definition, 中文, dSAT sentence + translation, advanced sentence) comes from that site's `data/batches/*.json`.
Rebuild: `python3 tools/hot-expand/build.py` (needs the sibling repo checked out next to this one), then bump `?v=` on
hot-unit*.html / index.html / review-arcade.html. Lessons 21/24/26/29–35 are mixed lists and are not expanded.
`hot-words.js` also exports HOT_LESSON_META (theme, antonymLessons, words) and HOT_LESSON_COUNT; app.js uses them for the
lesson dropdown and the "SAT 同義字 / 反義字" chips on the card back.

## Removed words (2026-11-20)
`remove.json` lists words Jennifer dropped as too obscure ({lesson: [words]}). `python3 tools/hot-expand/prune.py` removes them from
the lesson files and rewrites hot-words.js / hot-dashboard-data.js (both carry a one-time fix for saved review-list keys, see
`prune-map.json`). Always run prune.py after build.py, then bump `?v=`.
- After any rebuild here, run `python3 tools/hot-level/build.py` (基礎/進階 levels + MCQ choices).

## Hand-built synonym-group lessons (126+, 2026-11-25)
`tools/hot-extra/lesson<N>.json` + `python3 tools/hot-extra/build.py` (then tools/hot-level/build.py, bump `?v=`).
Lesson 126 Stirring Up and Unsettling 煽動與擾亂 (agitate, foment, perturb…) ↔ antonym lessons 5 Calming and Soothing, 41 Calm and Composure.
If tools/hot-expand/build.py is ever rerun, run tools/hot-extra/build.py again afterwards so lesson 126's meta and the back-links stay.

Lessons 127 Budding and Emerging 萌芽與初生 ↔ 128 Fading and Vanishing 消逝與凋零 (2026-12-02, Jennifer: 開始萌芽 vs 結束消逝); 127 also links to 23 Fleeting, 128 to 75 Beginnings. build.py now skips back-links to a partner that is built later in the same run.
Lesson 129 Conventional and Orthodox 守舊與正統 ↔ 61 Rebellion and Disobedience (2026-12-02). tools/hot-extra now also takes `"extend": true` specs (lesson061-extend.json adds ★ maverick, heretic, unorthodox, heterodox to L61; idempotent).
Lesson 130 Relevant and Pertinent 切題與相關 ↔ 27 Unimportant and Irrelevant (+ inapposite, beside the point via lesson027-extend.json) (2026-12-02).
Lessons 131 Beneficial and Wholesome 有益與有利 and 132 Harmless and Benign 無害與良性 ↔ 11 Harmful and Wicked (+ baleful, spiteful, inimical via lesson011-extend.json; baleful taken off remove.json because Jennifer asked for it) (2026-12-02).
Lessons 133 Sound and Convincing 站得住腳與有說服力 ↔ 134 Untenable and Unfounded 站不住腳與無根據 (2026-12-02).
