const units = window.FLASHCARD_UNITS;
const localLookup = window.LOCAL_LOOKUP;

// Which word set this page belongs to: Barron's 1100 (unitN.html), Hot Words for the SAT (hot-unitN.html)
// Verbal Advantage Lv.1–10 / 字彙的力量1–2 (va-unitN.html) or 字根/字首/未歸類 sets (roots-unitN.html).
const SET = ["hot", "va", "roots", "mk"].includes(document.body.dataset.set) ? document.body.dataset.set : "barrons";
const SETS = {
  barrons: { page: u => `unit${u}.html`, badge: u => `U${u}`, label: u => `Barron's 1100 — Unit ${u}`, unitName: "Unit", count: 46, board: "index.html#barrons", index: () => window.BARRONS_INDEX || {} },
  hot: { page: u => `hot-unit${u}.html`, badge: u => `H${u}`, label: u => `Hot Words — Lesson ${u}`, unitName: "Lesson", count: window.HOT_LESSON_COUNT || 35, board: "index.html#hot", index: () => window.HOT_INDEX || {} },
  va: { page: u => `va-unit${u}.html`, badge: u => `V${u}`, label: u => `Verbal Advantage — Unit ${u}`, unitName: "Unit", count: 50, board: "index.html#va", index: () => window.VA_INDEX || {} },
  // Roots words link only on roots pages (roots-words.js is loaded there; everyday words are left out of it).
  mk: { page: u => `mk-unit${u}.html`, badge: u => `M${u}`, label: u => `SAT Must-Know — Unit ${u}`, unitName: "Unit", count: 30, board: "index.html#mk", index: () => window.MK_INDEX || {} },
  roots: { page: u => `roots-unit${u}.html`, badge: u => `R${u}`, label: u => `字根字首 — Set ${u}`, unitName: "Set", count: 236, board: "index.html#roots", index: () => window.ROOTS_INDEX || {} }
};
const SETCFG = SETS[SET];

const state = {
  unit: Object.keys(units)[0],
  order: [],
  index: 0,
  flipped: false,
  lookupText: "",
  quizAnswers: {}
};

const els = {
  unitTitle: document.querySelector("#unitTitle"),
  unitSelect: document.querySelector("#unitSelect"),
  wordList: document.querySelector("#wordList"),
  cardCounter: document.querySelector("#cardCounter"),
  meterFill: document.querySelector("#meterFill"),
  flashcard: document.querySelector("#flashcard"),
  frontWord: document.querySelector("#frontWord"),
  backWord: document.querySelector("#backWord"),
  posTag: document.querySelector("#posTag"),
  definition: document.querySelector("#definition"),
  memoryChant: null,
  synonyms: document.querySelector("#synonyms"),
  sentence: document.querySelector("#sentence"),
  translation: document.querySelector("#translation"),
  cardImage: document.querySelector("#cardImage"),
  prevCard: document.querySelector("#prevCard"),
  nextCard: document.querySelector("#nextCard"),
  flipCard: document.querySelector("#flipCard"),
  shuffleCards: document.querySelector("#shuffleCards"),
  resetCards: document.querySelector("#resetCards"),
  speakWordFront: document.querySelector("#speakWordFront"),
  speakWordBack: document.querySelector("#speakWordBack"),
  speakSentence: document.querySelector("#speakSentence"),
  lookupWord: document.querySelector("#lookupWord"),
  lookupEnglish: document.querySelector("#lookupEnglish"),
  lookupChinese: document.querySelector("#lookupChinese"),
  speakLookup: document.querySelector("#speakLookup"),
  quizSection: null,
  quizList: null,
  quizScore: null
};

function cards() {
  return units[state.unit].cards;
}

function currentCard() {
  return cards()[state.order[state.index]];
}

// ---------- Hot Words: 基礎 Core / 進階 Advanced (hot-levels.js lists each lesson's Core words) ----------
const HOT_LEVELS = { core: "基礎 Core", adv: "進階 Advanced", all: "全部 All" };
const HOT_LV_KEY = "hot-level";
const hasLevels = SET === "hot" && Boolean(window.HOT_CORE);
function readLevel() {
  const q = new URLSearchParams(location.search).get("lv");
  if (HOT_LEVELS[q]) return q;
  try { const saved = localStorage.getItem(HOT_LV_KEY); if (HOT_LEVELS[saved]) return saved; } catch (error) { /* ignore */ }
  return "core";
}
let hotLevel = hasLevels ? readLevel() : "all";
function cardLevel(card, unit = state.unit) {
  const core = window.HOT_CORE?.[unit];
  return !core || core.includes(card.word) ? "core" : "adv";
}
function inLevel(card, level = hotLevel) {
  return level === "all" || cardLevel(card) === level;
}
function levelCount(level) {
  return cards().filter(card => inLevel(card, level)).length;
}
function lessonHref(unit) {
  return SETCFG.page(unit) + (hasLevels ? `?lv=${hotLevel}` : "");
}
function setHotLevel(level, keepCard = false) {
  const word = keepCard ? currentCard()?.word : null;
  hotLevel = level;
  try { localStorage.setItem(HOT_LV_KEY, level); } catch (error) { /* ignore */ }
  const url = new URL(location.href);
  url.searchParams.set("lv", level);
  history.replaceState(null, "", url);
  resetOrder();
  if (word) { const at = state.order.findIndex(i => cards()[i].word === word); if (at >= 0) state.index = at; }
  render();
}
function renderLevelBar() {
  if (!hasLevels) return;
  let bar = document.querySelector("#hotLevelBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "hotLevelBar";
    bar.className = "hot-level-bar";
    bar.innerHTML = `<span class="hl-label">難度 Level</span><div class="hl-seg" role="group" aria-label="Level"></div><span class="hl-note"></span>`;
    Object.keys(HOT_LEVELS).forEach(level => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.lv = level;
      b.className = `hl-btn hl-${level}`;
      b.addEventListener("click", () => setHotLevel(level));
      bar.querySelector(".hl-seg").append(b);
    });
    document.querySelector(".topbar").insertAdjacentElement("afterend", bar);
  }
  bar.querySelectorAll(".hl-btn").forEach(b => {
    const n = levelCount(b.dataset.lv);
    b.innerHTML = `${HOT_LEVELS[b.dataset.lv]} <b>${n}</b>`;
    b.classList.toggle("on", b.dataset.lv === hotLevel);
    b.disabled = n === 0;
    b.setAttribute("aria-pressed", String(b.dataset.lv === hotLevel));
  });
  bar.querySelector(".hl-note").textContent = hotLevel === "core"
    ? "核心常考字：先把這些學熟 Learn these first"
    : hotLevel === "adv" ? "延伸字：較艱澀，學有餘力再挑戰 Extension words" : "基礎 + 進階";
  const back = document.querySelector(".back-link");
  if (back) back.href = `index.html?lv=${hotLevel}#hot`;
}

function init() {
  for (let n = 1; n <= SETCFG.count; n += 1) {
    const option = document.createElement("option");
    option.value = String(n);
    option.textContent = SET === "va" ? `${SETCFG.unitName} ${n} (Lv.${Math.ceil(n / 5)})`
      : SET === "roots" && window.ROOTS_UNIT_NAMES ? `${n}. ${window.ROOTS_UNIT_NAMES[n - 1]}`
      : SET === "hot" && window.HOT_LESSON_META?.[n]?.theme ? `${n}. ${window.HOT_LESSON_META[n].theme}${window.HOT_LESSON_META[n].new ? " ★" : ""}`
      : `${SETCFG.unitName} ${n}`;
    els.unitSelect.append(option);
  }
  const selectLabel = document.querySelector('label[for="unitSelect"]');
  if (selectLabel) selectLabel.textContent = SETCFG.unitName;
  const backLink = document.querySelector(".back-link");
  // Verbal Advantage units 26–50 (Lv.6–10) live in their own board zone.
  if (backLink) backLink.href = SET === "va" && Number(state.unit) > 25 ? "index.html#va2" : SETCFG.board;
  resetOrder();
  bindEvents();
  createMemoryChant();
  createQuizSection();
  createQuizLinks();
  if (SET === "roots") renderSetSentence();
  applyHashTarget();
  render();
  window.addEventListener("hashchange", () => {
    applyHashTarget();
    render();
  });
}

// ---------- Online HTML quiz links (top bar) ----------
const QUIZ_BASE = "https://jenniferenglishteacher.github.io/sat-vocab/";
const REVIEW_QUIZZES = {
  "10": { label: "Units 1–10 Review Quiz", file: "Units1-10_Difficulty_Vocab_Quiz.html" },
  "20": { label: "Units 11–20 Review Quiz", file: "Units11-20_Difficulty_Vocab_Quiz.html" }
};

function createQuizLinks() {
  if (document.querySelector("#quizLinks")) return;
  const wrap = document.createElement("div");
  wrap.className = "quiz-links";
  wrap.id = "quizLinks";
  els.unitTitle.insertAdjacentElement("afterend", wrap);
  els.quizLinks = wrap;
}

function renderQuizLinks() {
  if (!els.quizLinks) return;
  const unit = state.unit;
  if (SET === "hot" || SET === "va" || SET === "roots" || SET === "mk") {
    // Hot Words / Verbal Advantage units have no separate online quiz page: jump to the MCQ practice below the cards.
    const a = document.createElement("a");
    a.className = "quiz-link";
    a.href = "#quizSection";
    a.textContent = `📝 ${SETCFG.unitName} ${unit} MCQ Practice`;
    a.addEventListener("click", event => {
      event.preventDefault();
      els.quizSection?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    els.quizLinks.replaceChildren(a);
    return;
  }
  const links = [{ label: `Unit ${unit} Online Quiz`, file: `Week${String(unit).padStart(2, "0")}_Quiz_Barrons1100.html` }];
  if (REVIEW_QUIZZES[unit]) links.push(REVIEW_QUIZZES[unit]);
  els.quizLinks.replaceChildren(...links.map((link, i) => {
    const a = document.createElement("a");
    a.className = i === 0 ? "quiz-link" : "quiz-link review";
    a.href = QUIZ_BASE + link.file;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = `📝 ${link.label}`;
    return a;
  }));
}

// ---------- Jump to a card from a link like unit7.html#w=deplore ----------
function applyHashTarget() {
  if (location.hash === "#quiz") {
    setTimeout(() => els.quizSection?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
    return;
  }
  const match = location.hash.match(/^#w=(.+)$/);
  if (!match) return;
  const target = decodeURIComponent(match[1]).toLowerCase();
  const realIndex = cards().findIndex(card => card.word.toLowerCase() === target);
  if (realIndex < 0) return;
  if (hasLevels && !state.order.includes(realIndex)) { hotLevel = cardLevel(cards()[realIndex]); resetOrder(); }
  state.index = state.order.indexOf(realIndex);
  state.flipped = true;
  setTimeout(() => els.flashcard.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
}

function createMemoryChant() {
  if (!els.definition || document.querySelector("#memoryChant")) return;
  const paragraph = document.createElement("p");
  paragraph.className = "memory-chant";
  paragraph.id = "memoryChant";
  els.definition.insertAdjacentElement("afterend", paragraph);
  els.memoryChant = paragraph;
}

function resetOrder() {
  state.order = cards().map((_, index) => index);
  if (hasLevels) {
    if (!state.order.some(i => inLevel(cards()[i]))) hotLevel = "all";
    state.order = state.order.filter(i => inLevel(cards()[i]));
  }
  state.index = 0;
  state.flipped = false;
}

function bindEvents() {
  els.unitSelect.addEventListener("change", () => {
    if (!units[els.unitSelect.value]) {
      location.href = lessonHref(els.unitSelect.value);
      return;
    }
    state.unit = els.unitSelect.value;
    resetOrder();
    render();
  });

  if (els.prevCard) els.prevCard.addEventListener("click", () => moveCard(-1));
  if (els.nextCard) els.nextCard.addEventListener("click", () => moveCard(1));
  // ← / → keys move between cards (the arrow bar above the card was removed so the picture sits higher).
  document.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest && event.target.closest("input, textarea, select, [contenteditable]")) return;
    if (document.querySelector("#photoZoom.open")) return;
    event.preventDefault();
    moveCard(event.key === "ArrowRight" ? 1 : -1);
  });
  els.flipCard.addEventListener("click", flipCard);
  els.flashcard.addEventListener("click", event => {
    if (event.target === els.cardImage && els.flashcard.classList.contains("has-photo") && state.flipped) {
      openPhotoZoom(els.cardImage.src, els.cardImage.alt);
      return;
    }
    if (!event.target.closest("button, a")) flipCard();
  });
  els.flashcard.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      flipCard();
    }
  });

  els.shuffleCards.addEventListener("click", () => {
    state.order = shuffle([...state.order]);
    state.index = 0;
    state.flipped = false;
    render();
  });

  els.resetCards.addEventListener("click", () => {
    resetOrder();
    render();
  });

  els.speakWordFront.addEventListener("click", event => {
    event.stopPropagation();
    speak(currentCard().word);
  });
  els.speakWordBack.addEventListener("click", event => {
    event.stopPropagation();
    speak(currentCard().word);
  });
  els.speakSentence.addEventListener("click", event => {
    event.stopPropagation();
    speak(fillSentence(currentCard()), 0.86);
  });
  els.speakLookup.addEventListener("click", () => {
    if (state.lookupText) speak(state.lookupText);
  });
  bindSentenceHover(els.sentence, () => fillSentence(currentCard()));
}

function moveCard(direction) {
  state.index = (state.index + direction + state.order.length) % state.order.length;
  state.flipped = false;
  render();
}

// Cards always open on the picture + details side (no flip step); the word-only front is no longer shown.
function flipCard() {
  state.flipped = true;
  els.flashcard.classList.add("flipped");
}

function render() {
  const data = units[state.unit];
  const card = currentCard();
  els.unitTitle.textContent = data.title;
  renderLevelBar();
  els.unitSelect.value = state.unit;
  state.flipped = true;
  els.flashcard.classList.add("flipped");
  els.frontWord.textContent = card.word;
  els.backWord.textContent = card.word;
  els.posTag.textContent = card.pos;
  els.definition.textContent = card.definition;
  if (els.memoryChant) {
    els.memoryChant.textContent = card.memoryChant ? `Memory chant: ${card.memoryChant}` : "";
    els.memoryChant.hidden = !card.memoryChant;
  }
  renderSynonyms(card);
  renderQuizLinks();
  els.translation.textContent = card.translation;
  const photo = photoFor(card);
  els.flashcard.classList.toggle("has-photo", Boolean(photo));
  document.body.classList.toggle("photo-unit", Boolean(photo));
  els.cardImage.onerror = photo ? () => {
    els.cardImage.onerror = null;
    els.flashcard.classList.remove("has-photo");
    els.cardImage.src = makeIllustration(card);
  } : null;
  els.cardImage.src = photo || makeIllustration(card);
  els.cardImage.alt = photo ? `${card.word} — picture card (click to enlarge)` : `${card.word} illustration`;
  els.cardImage.title = photo ? "Click to enlarge 點圖放大" : "";
  preloadNextPhoto();
  els.sentence.replaceChildren(...makeSentenceNodes(card));
  renderAdvanced(card);
  if (els.cardCounter) els.cardCounter.textContent = `${state.index + 1} / ${state.order.length}`;
  if (els.meterFill) els.meterFill.style.width = `${((state.index + 1) / state.order.length) * 100}%`;
  renderWordList();
  setLookup(card.word, card.lookup.english, card.lookup.chinese);
  renderQuiz();
}

// Sidebar: click = jump + speak; mouse hover = speak (short delay so sweeping the list stays quiet).
// Buttons are reused between renders so the list never jumps or re-triggers hover.
let hoverTimer = null;

// ---------- Word list (every book): number + word + POS + 中文 + ☆ save to the board's review list ----------
// Saving here uses the board's own review list and keys, so a word saved on a card page is the same entry as
// clicking it red on the board: Barron's "unit:index", Hot "h<lesson>:index", Verbal Advantage "v<unit>:index",
// roots "r<set>:index". Zone 3 has no word chips on the board, so its saved cards' details are kept beside the list.
const REVIEW_KEY = "barrons1100-review-list";
const ROOTS_REVIEW_CARDS = "roots-review-cards";

function readStore(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "") || fallback; } catch (error) { return fallback; }
}

const KEY_PREFIX = { barrons: "", hot: "h", va: "v", roots: "r", mk: "m" }[SET];

function rootsKey(realIndex) {
  return `${KEY_PREFIX}${state.unit}:${realIndex}`;
}

function isThisBookKey(key) {
  return SET === "barrons" ? /^\d+:/.test(key) : key.startsWith(KEY_PREFIX) && /^\D\d+:/.test(key);
}

function boardLink() {
  return SET === "va" && Number(state.unit) > 25 ? "index.html#va2" : SETCFG.board;
}

function toggleRootsReview(realIndex) {
  const card = cards()[realIndex];
  const key = rootsKey(realIndex);
  let list = readStore(REVIEW_KEY, []);
  const details = readStore(ROOTS_REVIEW_CARDS, {});
  if (list.includes(key)) {
    list = list.filter(k => k !== key);
    delete details[key];
  } else {
    list.push(key);
    speak(card.word);
    if (SET === "roots") details[key] = { w: card.word, p: card.pos, d: card.definition, c: card.chinese, s: card.sentence, t: card.translation, as: card.advSentence || "", at: card.advTranslation || "", unit: Number(state.unit) };
  }
  try {
    localStorage.setItem(REVIEW_KEY, JSON.stringify(list));
    if (SET === "roots") localStorage.setItem(ROOTS_REVIEW_CARDS, JSON.stringify(details));
  } catch (error) { /* private mode: nothing to save */ }
  renderWordList();
  if (starOnly) renderQuiz();
}

function renderRootsWordList() {
  const list = cards();
  if (!els.wordList.querySelector(".roots-list-head")) {
    const head = document.createElement("div");
    head.className = "roots-list-head";
    head.innerHTML = `<span>Click ☆ to save a word to your review list 點 ☆ 存入複習清單</span><a href="${boardLink()}"><b id="rootsSavedCount">0</b> saved · Download Excel on the board ↗</a><a class="arcade-link" href="review-arcade.html">🎮 Test my saved words 闖關測驗 →</a>`;
    const rows = list.map((card, realIndex) => {
      const row = document.createElement("div");
      row.className = "word-row";
      row.dataset.real = realIndex;
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "word-tab";
      tab.innerHTML = `<span class="wt-num"></span><span class="wt-word"></span><span class="wt-pos"></span><span class="wt-zh"></span>`;
      tab.querySelector(".wt-word").textContent = card.word;
      if (SET === "hot" && card.added) { const star = document.createElement("i"); star.className = "wt-added"; const tk = card.source === "tk"; star.title = tk ? "教甄考題選項字 Teacher-exam option word" : "Added SAT synonym 新增同義字"; star.textContent = tk ? "◆" : "★"; tab.querySelector(".wt-word").prepend(star); }
      tab.querySelector(".wt-pos").textContent = card.pos;
      tab.querySelector(".wt-zh").textContent = card.chinese;
      tab.addEventListener("click", () => {
        clearTimeout(hoverTimer);
        state.index = state.order.indexOf(realIndex);
        state.flipped = false;
        render();
        speak(card.word);
      });
      tab.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse") return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => speak(card.word), 180);
      });
      tab.addEventListener("pointerleave", () => clearTimeout(hoverTimer));
      const save = document.createElement("button");
      save.type = "button";
      save.className = "save-toggle";
      save.addEventListener("click", event => {
        event.stopPropagation();
        toggleRootsReview(realIndex);
      });
      row.append(tab, save);
      return row;
    });
    els.wordList.replaceChildren(head, ...rows);
  }
  const saved = new Set(readStore(REVIEW_KEY, []));
  let savedHere = 0;
  els.wordList.querySelectorAll(".word-row").forEach(row => {
    const realIndex = Number(row.dataset.real);
    const orderedIndex = state.order.indexOf(realIndex);
    row.hidden = hasLevels && orderedIndex < 0;
    if (hasLevels) row.classList.toggle("lv-adv", cardLevel(list[realIndex]) === "adv");
    const isSaved = saved.has(rootsKey(realIndex));
    if (isSaved) savedHere += 1;
    row.classList.toggle("active", orderedIndex === state.index);
    row.classList.toggle("saved", isSaved);
    row.querySelector(".wt-num").textContent = `${orderedIndex + 1}.`;
    const save = row.querySelector(".save-toggle");
    save.textContent = isSaved ? "★" : "☆";
    save.setAttribute("aria-pressed", String(isSaved));
    save.title = isSaved ? "Saved — click to remove from review list 已存入，點一下移除" : "Save to review list 存入複習清單";
    save.setAttribute("aria-label", `${isSaved ? "Remove" : "Save"} ${list[realIndex].word} ${isSaved ? "from" : "to"} review list`);
  });
  const countEl = document.querySelector("#rootsSavedCount");
  if (countEl) countEl.textContent = String(readStore(REVIEW_KEY, []).filter(isThisBookKey).length);
  const active = els.wordList.querySelector(".word-row.active");
  if (active) active.scrollIntoView({ block: "nearest" });
}

// The board or another card page changed the review list: refresh the stars.
window.addEventListener("storage", event => {
  if (event.key === REVIEW_KEY) { renderRootsWordList(); if (starOnly) renderQuiz(); }
});

function renderWordList() {
  renderRootsWordList();
}

function renderPlainWordList() { // previous list (word only); kept for reference, no longer used
  const list = cards();
  if (els.wordList.children.length !== list.length) {
    els.wordList.replaceChildren(...list.map((card, realIndex) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.real = realIndex;
      button.addEventListener("click", () => {
        clearTimeout(hoverTimer);
        state.index = state.order.indexOf(realIndex);
        state.flipped = false;
        render();
        speak(card.word);
      });
      button.addEventListener("pointerenter", event => {
        if (event.pointerType !== "mouse") return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => speak(card.word), 180);
      });
      button.addEventListener("pointerleave", () => clearTimeout(hoverTimer));
      return button;
    }));
  }
  [...els.wordList.children].forEach(button => {
    const realIndex = Number(button.dataset.real);
    const orderedIndex = state.order.indexOf(realIndex);
    button.className = orderedIndex === state.index ? "word-tab active" : "word-tab";
    button.textContent = `${orderedIndex + 1}. ${list[realIndex].word}`;
  });
  const active = els.wordList.querySelector(".word-tab.active");
  if (active) active.scrollIntoView({ block: "nearest" });
}

// Synonyms: each word -> hover/🔊 to hear it, click to open Cambridge English–Chinese (Traditional).
const CAMBRIDGE = "https://dictionary.cambridge.org/dictionary/english-chinese-traditional/";

// Hot Words synonym groups: every other card in this lesson is a SAT synonym; cards in the antonym lesson(s) are SAT antonyms.
// Chips open the word's own flashcard (same page: #w=word; other lesson: hot-unitN.html#w=word).
function hotWordChip(word, zh, lesson, extraClass = "") {
  const same = Number(lesson) === Number(state.unit) && SET === "hot";
  return satChip(word, zh, same ? `#w=${encodeURIComponent(word)}` : `hot-unit${lesson}.html#w=${encodeURIComponent(word)}`, same, extraClass, `Lesson ${lesson}`);
}

// One clickable word chip: hover = hear it, click = open that word's own flashcard (same page jumps in place).
function satChip(word, zh, href, same, extraClass = "", where = "") {
  const a = document.createElement("a");
  a.className = `syn-chip hot-link ${extraClass}`.trim();
  a.href = href;
  a.innerHTML = `<b></b><small></small>`;
  a.querySelector("b").textContent = word;
  a.querySelector("small").textContent = zh ? String(zh).split(/[；;/,，]/)[0] : "";
  a.title = `${word} · ${zh || ""} — open the flashcard${same ? "" : where ? ` (${where})` : ""}`;
  a.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => speak(word), 180);
    if (rfTipShow(a, word)) a.removeAttribute("title");   // English + 中文 + 字根字首解析 (the plain title would cover it)
  });
  a.addEventListener("pointerleave", () => { clearTimeout(hoverTimer); rfTipHide(); });
  a.addEventListener("click", event => {
    event.stopPropagation();
    rfTipHide();
    if (!same) return;
    event.preventDefault();
    const realIndex = cards().findIndex(c => c.word.toLowerCase() === word.toLowerCase());
    if (realIndex < 0) return;
    state.index = state.order.indexOf(realIndex);
    state.flipped = true;
    render();
    speak(word);
  });
  return a;
}

function renderHotGroup(card) {
  const meta = window.HOT_LESSON_META?.[state.unit];
  const index = window.HOT_INDEX || {};
  if (!meta || !meta.group) return;
  const own = card.word.toLowerCase();
  const rows = [];
  const syn = cards().filter(c => c.word.toLowerCase() !== own);
  if (syn.length) {
    const row = document.createElement("span");
    row.className = "hot-group-row";
    const label = document.createElement("span");
    label.className = "syn-label hot-syn-label";
    label.textContent = `SAT 同義字 Synonyms · ${meta.theme}: `;
    row.append(label, ...syn.map(c => hotWordChip(c.word, c.chinese, state.unit, c.added ? "added" : "")));
    rows.push(row);
  }
  (meta.antonymLessons || []).forEach(L => {
    const antMeta = window.HOT_LESSON_META?.[L] || {};
    const list = antMeta.words || [];
    if (!list.length) return;
    const row = document.createElement("span");
    row.className = "hot-group-row ant";
    const label = document.createElement("a");
    label.className = "syn-label hot-ant-label";
    label.href = `hot-unit${L}.html`;
    label.textContent = `SAT 反義字 Antonyms · Lesson ${L} ${antMeta.theme || ""}${antMeta.themeZh ? ` ${antMeta.themeZh}` : ""} → `;
    label.addEventListener("click", event => event.stopPropagation());
    row.append(label, ...list.slice(0, 12).map(([w, zh]) => hotWordChip(w, zh, L, "ant")));
    if (list.length > 12) { const more = document.createElement("a"); more.className = "syn-chip hot-more"; more.href = `hot-unit${L}.html`; more.textContent = `+${list.length - 12} more`; more.addEventListener("click", e => e.stopPropagation()); row.append(more); }
    rows.push(row);
  });
  const home = index[own];
  if (home && Number(home[0]) !== Number(state.unit)) {
    const note = document.createElement("a");
    note.className = "syn-chip hot-also";
    note.href = `hot-unit${home[0]}.html#w=${encodeURIComponent(card.word)}`;
    note.textContent = `also in Lesson ${home[0]} ${window.HOT_LESSON_META?.[home[0]]?.theme || ""}`;
    note.addEventListener("click", event => event.stopPropagation());
    rows.push(note);
  }
  els.synonyms.append(...rows);
}

// ---------- SAT synonyms / antonyms for every card (sat-relations.js) ----------
// Target card priority: this page → Barron's 1100 → Hot Words → Verbal Advantage → Must-Know → 字根字首.
const SAT_BOOKS = [
  ["barrons", () => window.BARRONS_INDEX, u => `unit${u}.html`, u => `Barron's U${u}`],
  ["hot", () => window.HOT_INDEX, u => `hot-unit${u}.html`, u => `Hot Words L${u}`],
  ["va", () => window.VA_INDEX, u => `va-unit${u}.html`, u => `Verbal Advantage U${u}`],
  ["mk", () => window.MK_INDEX, u => `mk-unit${u}.html`, u => `Must-Know U${u}`]
];
function satTarget(word) {
  const k = String(word).toLowerCase();
  const local = cards().find(c => c.word.toLowerCase() === k);
  if (local) return { href: `#w=${encodeURIComponent(local.word)}`, same: true, zh: local.chinese, where: "" };
  for (const [, idx, page, label] of SAT_BOOKS) {
    const e = (idx() || {})[k];
    if (e) return { href: `${page(e[0])}#w=${encodeURIComponent(k)}`, same: false, zh: e[3], where: label(e[0]) };
  }
  const r = (window.ROOTS_INDEX || {})[k];
  if (r) return { href: `roots-unit${r[0]}.html#w=${encodeURIComponent(k)}`, same: false, zh: r[3], where: `字根字首 Set ${r[0]}` };
  const f = (window.SAT_ROOTS || {})[k];
  if (f) return { href: `roots-unit${f[0]}.html#w=${encodeURIComponent(k)}`, same: false, zh: f[1], where: `字根字首 Set ${f[0]}` };
  return null;
}
function renderSatRelations(card) {
  const rel = (window.SAT_REL || {})[String(card.word).toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").replace(/\^/g, "").trim()];
  if (!rel) return;
  const [syn, ant] = rel;
  const row = (label, words, cls) => {
    const chips = words.map(w => [w, satTarget(w)]).filter(([, t]) => t).map(([w, t]) => satChip(w, t.zh, t.href, t.same, cls, t.where));
    if (!chips.length) return null;
    const wrap = document.createElement("span");
    wrap.className = `hot-group-row${cls ? " " + cls : ""}`;
    const head = document.createElement("span");
    head.className = `syn-label ${cls ? "hot-ant-label" : "hot-syn-label"}`;
    head.textContent = label;
    wrap.append(head, ...chips);
    return wrap;
  };
  const rows = [row("SAT 同義字 Synonyms · click to open the card:", syn, ""), row("SAT 反義字 Antonyms:", ant, "ant")].filter(Boolean);
  if (rows.length) els.synonyms.append(...rows);
}

function renderSynonyms(card) {
  if (SET === "roots") { renderWordParts(card); renderSatRelations(card); renderCfLink(card); renderRootFamily(card); if (els.synonyms.children.length > 1) els.synonyms.hidden = false; return; }
  const words = String(card.synonyms || "").split(/\s*[,;]\s*/).map(w => w.trim()).filter(Boolean);
  const label = document.createElement("span");
  label.className = "syn-label";
  label.textContent = "Synonyms: ";
  const chips = words.map(word => {
    const chip = document.createElement("span");
    chip.className = "syn-chip";
    const link = document.createElement("a");
    link.href = CAMBRIDGE + encodeURIComponent(word.toLowerCase().replace(/\s+/g, "-"));
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = word;
    link.title = `Open "${word}" in Cambridge Dictionary (英文-繁體中文)`;
    link.addEventListener("pointerenter", event => {
      if (event.pointerType !== "mouse") return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => speak(word), 180);
      if (rfTipShow(chip, word)) link.removeAttribute("title");   // only for synonyms that have a card on the site
    });
    link.addEventListener("pointerleave", () => { clearTimeout(hoverTimer); rfTipHide(); });
    link.addEventListener("click", event => { event.stopPropagation(); rfTipHide(); });
    const sound = document.createElement("button");
    sound.type = "button";
    sound.className = "syn-speak";
    sound.setAttribute("aria-label", `Listen: ${word}`);
    sound.textContent = "🔊";
    sound.addEventListener("click", event => {
      event.stopPropagation();
      speak(word);
    });
    chip.append(link, sound);
    return chip;
  });
  els.synonyms.replaceChildren(label, ...chips);
  if (SET === "mk") {
    // SAT Must-Know: prefix/root note and which list (306 / 386) the word comes from, after the synonyms.
    const extra = [];
    if (card.root) {
      const note = document.createElement("span");
      note.className = "syn-chip root-note";
      note.textContent = `字源 ${card.root}`;
      extra.push(note);
    }
    if (card.source) {
      const src = document.createElement("span");
      src.className = "syn-chip root-group";
      src.textContent = `List ${card.source}`;
      extra.push(src);
    }
    els.synonyms.append(...extra);
  }
  if (SET === "hot" && window.HOT_LESSON_META?.[state.unit]?.group) renderHotGroup(card);
  else renderSatRelations(card);
  renderCfLink(card);
  renderRootFamily(card);
}

// ---------- Word family: every word on the site that shares this card's root (root-family.js, lazy-loaded) ----------
// Hover a word = hear it + see its English and Chinese meaning; click = open its flashcard.
const ROOT_FAM_SRC = "root-family.js?v=20261208d";
let rootFamLoading = false;
let rfTip = null;
// Tooltip data for a word: family words (ROOT_FAM.d) and every synonym / antonym chip word (ROOT_FAM.t);
// n = 字根字首解析 (繁中), e = the card's English 字源 for a word that has no 解析 yet.
function wordTip(word) {
  const f = window.ROOT_FAM;
  if (!f) return null;
  const k = String(word).toLowerCase().trim();
  const info = (f.d || {})[k] || (f.t || {})[k];
  if (!info) return null;
  return { en: info[0] || "", zh: info[1] || "", note: (f.n || {})[k] || "", etym: (f.e || {})[k] || "" };
}
function rfTipShow(anchor, word) {
  const tip = wordTip(word);
  if (!tip) return false;
  if (!rfTip) {
    rfTip = document.createElement("div");
    rfTip.className = "rf-tip";
    document.body.append(rfTip);
  }
  rfTip.innerHTML = "<b></b><span class='rf-en'></span><span class='rf-zh'></span><span class='rf-nt'></span>";
  rfTip.querySelector("b").textContent = word;
  rfTip.querySelector(".rf-en").textContent = tip.en;
  rfTip.querySelector(".rf-zh").textContent = tip.zh;
  const nt = tip.note ? `💡 ${tip.note}` : tip.etym ? `字源 ${tip.etym}` : "";
  rfTip.querySelector(".rf-nt").textContent = nt;
  rfTip.querySelector(".rf-nt").hidden = !nt;
  rfTip.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = Math.min(340, window.innerWidth - 16);
  rfTip.style.width = `${w}px`;
  rfTip.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px`;
  const below = r.bottom + 8, h = rfTip.offsetHeight;
  rfTip.style.top = `${below + h > window.innerHeight - 8 ? Math.max(8, r.top - h - 8) : below}px`;
  return true;
}
function rfTipHide() { if (rfTip) rfTip.hidden = true; }
function renderRootFamily(card) {
  const fam = window.ROOT_FAM;
  if (!fam) {
    if (!rootFamLoading) {
      rootFamLoading = true;
      const s = document.createElement("script");
      s.src = ROOT_FAM_SRC;
      s.onload = () => { const c = currentCard(); if (c) renderRootFamily(c); };
      document.head.append(s);
    }
    return;
  }
  const own = String(card.word).toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").replace(/\^/g, "").trim();
  const ri = fam.w[own];
  els.synonyms.querySelector(".rf-row")?.remove();
  const words = ri === undefined ? [] : Object.keys(fam.w).filter(w => fam.w[w] === ri && w !== own).sort();
  if (!words.length) {
    // No root family (a word with no 字首／字根): still show this word's own 中文聯想記憶 on its card.
    const memo = (fam.n || {})[own];
    if (!memo) return;
    const solo = document.createElement("span");
    solo.className = "hot-group-row rf-row rf-solo";
    const n = document.createElement("span");
    n.className = "rf-note";
    const b = document.createElement("b");
    b.textContent = `💡 ${memo.includes("【") ? "聯想記憶" : "字根解析"} ${own}：`;
    n.append(b, memo);
    solo.append(n);
    els.synonyms.append(solo);
    els.synonyms.hidden = false;
    return;
  }
  const [label, zh] = fam.r[ri];
  const row = document.createElement("span");
  row.className = "hot-group-row rf-row";
  const head = document.createElement("span");
  head.className = "syn-label rf-label";
  head.textContent = `🌱 Word family 同字根 ${label.replace(/；/g, " / ")}${zh ? `（${zh}）` : ""} · ${words.length + 1} words`;
  row.append(head);
  // 字根解析: how the root's meaning becomes this word's meaning (tools/root-family/notes/*.txt), in 繁體中文.
  const note = (fam.n || {})[own];
  if (note) {
    const n = document.createElement("span");
    n.className = "rf-note";
    const b = document.createElement("b");
    b.textContent = `💡 字根解析 ${own}：`;
    n.append(b, note);
    row.append(n);
  }
  const hint = document.createElement("span");
  hint.className = "rf-hint";
  hint.textContent = "hover 聽發音看字義，click 開字卡:";
  row.append(hint);
  const chips = words.map(w => {
    const info = fam.d[w] || ["", "", ""];
    const local = cards().some(c => c.word.toLowerCase() === w);
    const a = satChip(w, info[1], local ? `#w=${encodeURIComponent(w)}` : info[2], local, "rf-chip");
    a.removeAttribute("title");
    return a;
  });
  const LIMIT = 36;
  row.append(...chips.slice(0, LIMIT));
  if (chips.length > LIMIT) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "syn-chip rf-more";
    more.textContent = `+${chips.length - LIMIT} more 顯示全部`;
    more.addEventListener("click", event => { event.stopPropagation(); more.replaceWith(...chips.slice(LIMIT)); });
    row.append(more);
  }
  els.synonyms.append(row);
  els.synonyms.hidden = false;
}

// ---------- 易混淆字 (Zone 8): link a card to its confusable group(s) (cf-index.js) ----------
function renderCfLink(card) {
  const hits = (window.CF_INDEX || {})[String(card.word).toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").trim()];
  if (!hits || !hits.length) return;
  const row = document.createElement("span");
  row.className = "cf-link-row";
  const head = document.createElement("span");
  head.className = "syn-label";
  head.textContent = "⚠ 易混淆字 Confusables:";
  row.append(head, ...hits.map(([n, gid, name]) => {
    const a = document.createElement("a");
    a.className = "cf-link-chip";
    a.href = `cf-unit${n}.html#g=${gid}`;
    a.textContent = name;
    a.title = "開啟易混淆字對照卡";
    a.addEventListener("click", event => event.stopPropagation());
    return a;
  }));
  els.synonyms.append(row);
}

// Roots sets: show the word's etymology note and its prefix/root group where other books show synonyms.
function renderWordParts(card) {
  const label = document.createElement("span");
  label.className = "syn-label";
  label.textContent = "Word parts 字源: ";
  const parts = [];
  if (card.root) {
    const note = document.createElement("span");
    note.className = "syn-chip root-note";
    note.textContent = card.root;
    parts.push(note);
  }
  if (card.group) {
    const group = document.createElement("span");
    group.className = "syn-chip root-group";
    group.textContent = card.group;
    parts.push(group);
  }
  if (card.synonyms) {
    const syn = document.createElement("span");
    syn.className = "syn-chip";
    syn.textContent = `≈ ${card.synonyms}`;
    parts.push(syn);
  }
  els.synonyms.replaceChildren(label, ...parts);
  els.synonyms.hidden = !parts.length;
}

function createQuizSection() {
  const studyArea = document.querySelector(".study-area");
  if (!studyArea || document.querySelector("#quizSection")) return;

  const section = document.createElement("section");
  section.className = "quiz-section";
  section.id = "quizSection";
  section.innerHTML = `
    <div class="quiz-heading">
      <div>
        <p class="eyebrow">Practice Test</p>
        <h2>MCQ Practice</h2>
      </div>
      <div class="quiz-score" id="quizScore">0 / 0</div>
    </div>
    <div class="quiz-list" id="quizList"></div>
  `;
  studyArea.insertAdjacentElement("afterend", section);
  els.quizSection = section;
  els.quizList = section.querySelector("#quizList");
  els.quizScore = section.querySelector("#quizScore");
  const hint = document.createElement("p");
  hint.className = "quiz-hint";
  hint.innerHTML = `💡 滑鼠移到任一單字（手機：點單字）→ 中英文字義＋發音。<span class="quiz-hint-touch">手機作答：點選項的 A–D 字母或空白處，或按字義框裡的「選這個答案」。</span>`;
  section.querySelector(".quiz-heading").insertAdjacentElement("afterend", hint);
  bindQuizWords(els.quizList);
  if ("IntersectionObserver" in window) {
    const watch = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { watch.disconnect(); loadMcqDict(); }
    }, { rootMargin: "600px" });
    watch.observe(section);
  }
}

// ---------- MCQ: every word shows English + 中文 and is read aloud ----------
// Mouse: hover = pop-up + sound (a click on an option still answers). Touch: tap a word = pop-up + sound;
// inside an option the pop-up has a "選這個答案" button, and tapping the letter / empty part answers directly.
// Meanings: flashcard words first, then this unit's LOCAL_LOOKUP, then mcq-dict.js (tools/mcq-dict), then online.
const MCQ_DICT_SRC = "mcq-dict.js?v=20261231mr";
let mcqDictPromise = null;
function loadMcqDict() {
  if (!mcqDictPromise) {
    mcqDictPromise = new Promise(resolve => {
      const s = document.createElement("script");
      s.src = MCQ_DICT_SRC;
      s.onload = () => resolve(true);
      s.onerror = () => { mcqDictPromise = null; resolve(false); };
      document.head.append(s);
    });
  }
  return mcqDictPromise;
}
function quizWordNodes(text) {
  if (!wordForms) buildBarronsForms();
  const phrases = barronsPhrases.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const splitter = new RegExp(`(${phrases ? `\\b(?:${phrases})\\b|` : ""}[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’-]*)`, "gi");
  return String(text).split(splitter).map((part, i) => {
    if (i % 2 === 0) return document.createTextNode(part);
    const span = document.createElement("span");
    span.className = "quiz-word pop-word";
    span.textContent = part;
    return span;
  });
}
function cleanQuizWord(text) {
  return text.replace(/’/g, "'").replace(/^['-]+|['-]+$/g, "").replace(/'s$/i, "");
}
function mcqDictEntry(word) {
  const dict = window.MCQ_DICT;
  const key = dict && Object.hasOwn(dict.f, word) ? dict.f[word] : null;
  if (!key) return null;
  const base = [...new Set(key.split("+").map(k => k.split("#")[0].replace(/_/g, " ")))].filter(b => b !== word).join(" / ");
  return { pos: base ? `← ${base}` : "", base, english: dict.d[key][0], chinese: dict.d[key][1] };
}
// null = nothing offline
function quizWordInfo(say) {
  const word = say.toLowerCase();
  const found = findBarrons(say);
  if (found) {
    const [unit, cardIndex, definition, chinese] = found.entry;
    return { word: found.head, pos: SETS[found.set].label(unit), english: definition, chinese, say,
      openLabel: "Open its flashcard 開啟字卡 →", open: () => openBarronsCard(found.head, unit, cardIndex, found.set) };
  }
  const local = localLookup && Object.hasOwn(localLookup, word) ? localLookup[word] : null;
  if (local) return { word: say, english: local[0], chinese: local[1], say };
  const entry = mcqDictEntry(word);
  if (entry) return { word: say, say, ...entry };
  if (word.includes("-")) { // nineteenth-century -> nineteenth + century
    const parts = word.split("-").filter(p => p.length > 1).map(p => ({ p, info: quizWordInfo(p) })).filter(x => x.info);
    if (parts.length) return { word: say, say, english: parts.map(x => `${x.p}: ${x.info.english}`).join(" · "), chinese: parts.map(x => `${x.p}：${x.info.chinese}`).join(" · ") };
  }
  return null;
}
let quizWordAsk = 0;
async function showQuizWord(span, touch) {
  const ask = ++quizWordAsk;
  const say = cleanQuizWord(span.textContent);
  const option = touch ? span.closest(".quiz-option") : null;
  const show = info => {
    if (ask !== quizWordAsk || !span.isConnected) return;
    showWordPop(span, option ? { ...info, pick: () => option.click(), pickLabel: `✓ 選這個答案 Choose ${option.dataset.letter}` } : { ...info, place: touch ? "" : span.closest(".quiz-option") ? "side" : "above" });
  };
  let info = quizWordInfo(say);
  if (!info || !window.MCQ_DICT) {
    if (!info) show({ word: say, say, english: "Looking up…", chinese: "查詢中…" });
    await loadMcqDict();
    info = info || quizWordInfo(say);
  }
  if (!info) info = { word: say, say, ...await fetchMeaning(say.toLowerCase()) };
  show(info);
}
function bindQuizWords(list) {
  let pointer = "mouse";
  const wordAt = node => node instanceof Element ? node.closest(".quiz-word") : null;
  list.addEventListener("pointerdown", event => { pointer = event.pointerType || "mouse"; }, true);
  list.addEventListener("pointerover", event => {
    if (event.pointerType !== "mouse") return;
    const span = wordAt(event.target);
    if (!span || span === wordAt(event.relatedTarget)) return;
    showQuizWord(span, false);
    clearTimeout(popSpeakTimer);
    popSpeakTimer = setTimeout(() => speak(cleanQuizWord(span.textContent)), 180);
  });
  list.addEventListener("pointerout", event => {
    if (event.pointerType !== "mouse") return;
    const span = wordAt(event.target);
    if (!span || span === wordAt(event.relatedTarget)) return;
    clearTimeout(popSpeakTimer);
    quizWordAsk += 1; // a late lookup must not reopen the pop-up
    hideWordPop(250);
  });
  list.addEventListener("click", event => {
    const span = wordAt(event.target);
    if (!span) return;
    const touch = pointer !== "mouse";
    if (span.closest(".quiz-option") && !touch) return; // mouse click on an option = answer
    event.stopPropagation(); // capture phase: the option button does not get this tap
    clearTimeout(popSpeakTimer);
    showQuizWord(span, touch);
    speak(cleanQuizWord(span.textContent));
  }, true);
}

// Hot Words: the lesson's hand-written MCQ covers the book words (lessons 1–35); every other card is asked from its
// dSAT sentence with the 3 wrong choices in hot-mcq.js. "選英文解釋" asks for the English definition instead.
let hotQuizMode = "cz";
function seeded(seedText) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
function hotQuiz() {
  const own = units[state.unit].quiz || [];
  const wrongs = window.HOT_MCQ?.[state.unit] || {};
  const index = window.HOT_INDEX || {};
  const list = [];
  cards().forEach(card => {
    if (!starOnly && !inLevel(card)) return;
    const hand = hotQuizMode === "cz" && own.find(q => (q.answerWord || "").toLowerCase() === card.word.toLowerCase());
    if (hand) { list.push(hand); return; }
    const wrong = wrongs[card.word];
    if (!wrong) return;
    const rnd = seeded(`${state.unit}:${card.word}:${hotQuizMode}`);
    const choices = [card.word, ...wrong].map(w => ({ w, sort: rnd() })).sort((a, b) => a.sort - b.sort).map(x => x.w);
    const text = w => hotQuizMode === "cz" ? w : (w === card.word ? card.definition : index[w.toLowerCase()]?.[2] || w);
    const options = choices.map((w, i) => ({ letter: "ABCD"[i], text: text(w) }));
    list.push({
      question: hotQuizMode === "cz" ? card.sentence : `${card.word} (${card.pos}) means…`,
      options, answer: "ABCD"[choices.indexOf(card.word)], answerWord: card.word
    });
  });
  return list;
}
function renderQuizHead() {
  const head = els.quizSection.querySelector(".quiz-heading h2");
  head.textContent = `MCQ Practice · ${HOT_LEVELS[hotLevel]}`;
  let seg = els.quizSection.querySelector(".quiz-mode");
  if (!seg) {
    seg = document.createElement("div");
    seg.className = "quiz-mode";
    [["cz", "例句選字 Sentence"], ["ed", "選英文解釋 Definition"]].forEach(([mode, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.mode = mode;
      b.textContent = label;
      b.addEventListener("click", () => { hotQuizMode = mode; renderQuiz(); });
      seg.append(b);
    });
    els.quizSection.querySelector(".quiz-heading").insertAdjacentElement("afterend", seg);
  }
  seg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.mode === hotQuizMode));
}

// ★ 只考星號字: the MCQ keeps only the words of this unit/lesson/set that are on the review list
// (☆ in the word list here, or clicked red on the board — the same list).
let starOnly = new URLSearchParams(location.search).get("star") === "1";
function starredWords() {
  const saved = new Set(readStore(REVIEW_KEY, []));
  return new Set(cards().filter((card, i) => saved.has(rootsKey(i))).map(card => card.word.toLowerCase()));
}
function renderStarBar(starredCount) {
  let bar = els.quizSection.querySelector(".quiz-star");
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "quiz-star";
    [["0", "全部題目 All"], ["1", "★ 只考星號字 Starred only"]].forEach(([v, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.star = v;
      b.dataset.label = label;
      b.addEventListener("click", () => {
        starOnly = v === "1";
        const url = new URL(location.href);
        if (starOnly) url.searchParams.set("star", "1"); else url.searchParams.delete("star");
        history.replaceState(null, "", url);
        renderQuiz();
      });
      bar.append(b);
    });
    const note = document.createElement("span");
    note.className = "quiz-star-note";
    bar.append(note);
    els.quizSection.querySelector(".quiz-heading").insertAdjacentElement("afterend", bar);
  }
  bar.querySelectorAll("button").forEach(b => {
    b.classList.toggle("on", (b.dataset.star === "1") === starOnly);
    b.innerHTML = b.dataset.star === "1" ? `${b.dataset.label} <b>${starredCount}</b>` : b.dataset.label;
  });
  bar.querySelector(".quiz-star-note").textContent = starOnly && !starredCount
    ? "這一組還沒有星號字：在單字表點 ☆（或在 Board 點單字變紅）就會加入。"
    : starOnly ? "只出你標了 ★ 的字" : "";
}

function renderQuiz() {
  let quiz = hasLevels ? hotQuiz() : units[state.unit].quiz || [];
  if (hasLevels && els.quizSection) renderQuizHead();
  if (!els.quizSection || !els.quizList || !els.quizScore) return;
  const starred = starredWords();
  const total = quiz.length;
  const starredQuiz = quiz.filter(q => starred.has(String(q.answerWord || "").toLowerCase()));
  if (starOnly) quiz = starredQuiz;
  renderStarBar(starred.size);
  els.quizSection.hidden = total === 0 && !starOnly;
  if (starOnly && hasLevels) els.quizSection.querySelector(".quiz-heading h2").textContent = "MCQ Practice · ★ 星號字";
  els.quizList.replaceChildren();

  let correctCount = 0;
  quiz.forEach((question, index) => {
    const key = hasLevels ? `${state.unit}-${hotQuizMode}-${question.answerWord}` : `${state.unit}-${question.answerWord || index}`;
    const selected = state.quizAnswers[key];
    const answered = Boolean(selected);
    if (selected === question.answer) correctCount += 1;

    const item = document.createElement("article");
    item.className = "quiz-item";
    const prompt = document.createElement("p");
    prompt.className = "quiz-question";
    prompt.append(`${index + 1}. `, ...quizWordNodes(question.question));
    item.append(prompt);
    if (SET === "mk") {
      const stem = document.createElement("p");
      stem.className = "quiz-stem";
      stem.textContent = "Which choice completes the text with the most logical and precise word or phrase?";
      item.append(stem);
    }

    const optionWrap = document.createElement("div");
    optionWrap.className = "quiz-options";
    question.options.forEach(option => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-option";
      button.dataset.letter = option.letter;
      button.append(`${option.letter}. `, ...quizWordNodes(option.text));
      if (answered && option.letter === question.answer) button.classList.add("correct");
      if (answered && option.letter === selected && selected !== question.answer) button.classList.add("wrong");
      button.addEventListener("click", () => {
        state.quizAnswers[key] = option.letter;
        renderQuiz();
      });
      optionWrap.append(button);
    });
    item.append(optionWrap);

    const feedback = document.createElement("p");
    feedback.className = "quiz-feedback";
    if (answered) {
      const answerText = question.options.find(option => option.letter === question.answer)?.text || question.answerWord || "";
      feedback.append(selected === question.answer ? "Correct: " : `Try again. Correct answer: ${question.answer}. `, ...quizWordNodes(answerText));
    } else {
      feedback.textContent = "Choose one answer.";
    }
    item.append(feedback);
    els.quizList.append(item);
  });

  els.quizScore.textContent = `${correctCount} / ${quiz.length}`;
}

// ---------- Barron's / Hot Words inside sample sentences ----------
// Maps every inflected form (abounds, abounded, abounding, ...) to its headword, per word set.
// The page's own set is checked first, so a word in both books links within the current book.
let wordForms = null;   // { barrons: Map, hot: Map, va: Map }
let barronsPhrases = [];

function buildForms(index) {
  const forms = new Map();
  const add = (form, head) => { if (form.length > 2 && !forms.has(form)) forms.set(form, head); };
  const heads = Object.keys(index);
  heads.forEach(head => add(head, head)); // exact headwords win over generated forms
  // Words ending in -e claim shared forms first (waning -> wane, not wan; loathing -> loathe, not loath).
  [...heads].sort((a, b) => Number(b.endsWith("e")) - Number(a.endsWith("e"))).forEach(head => {
    if (/\s/.test(head)) { if (!barronsPhrases.includes(head)) barronsPhrases.push(head); return; }
    const w = head;
    ["s", "es", "d", "ed", "ing", "ly", "ness", "ment"].forEach(suf => add(w + suf, head));
    if (w.endsWith("e")) {
      const stem = w.slice(0, -1);
      ["ing", "ion", "ions", "ation", "ations"].forEach(suf => add(stem + suf, head));
    }
    if (/[^aeiou]y$/.test(w)) {
      const stem = w.slice(0, -1);
      ["ies", "ied", "ily", "iness"].forEach(suf => add(stem + suf, head));
    }
    if (w.endsWith("le")) add(w.slice(0, -1) + "y", head);           // amenable -> amenably
    if (w.endsWith("ic")) add(w + "ally", head);                    // laconic -> laconically
    if (w.endsWith("ate")) add(w.slice(0, -1) + "ion", head);       // allocate -> allocation (already via e)
    if (/[^aeiou][aeiou][bdgklmnprt]$/.test(w)) {                   // abet -> abetted, abetting
      const last = w.slice(-1);
      ["ed", "ing"].forEach(suf => add(w + last + suf, head));
    }
  });
  return forms;
}

function buildBarronsForms() {
  wordForms = { barrons: buildForms(SETS.barrons.index()), hot: buildForms(SETS.hot.index()), va: buildForms(SETS.va.index()),
    roots: SET === "roots" ? buildForms(SETS.roots.index()) : new Map(), mk: SET === "mk" ? buildForms(SETS.mk.index()) : new Map() };
  barronsPhrases.sort((a, b) => b.length - a.length);
}

// Generated forms that look like a headword but mean something else.
const NOT_WORD = {
  barrons: new Set(["railing", "railings", "precipitation", "expedition", "expeditions", "expedition's"]),
  hot: new Set(["dined", "dining", "dines", "dinner", "novels", "remotely", "petting"]),
  va: new Set(["warranty", "warranties", "delegation", "delegations", "creeds", "abetting", "recurring", "remotely", "petting", "cullings", "dearly"]),
  roots: new Set(window.ROOTS_COMMON || []),
  mk: new Set(["novels", "remotely", "petting", "warranty", "warranties", "commonly", "costs", "spans"])
};
// A word found in several books links to this page's own book first; otherwise Hot Words, then Verbal Advantage, then Barron's.
const SET_ORDER = [SET, "hot", "va", "barrons"].filter((set, i, all) => all.indexOf(set) === i);

// Roots pages: words of the set on screen link to their card here first, even if they also sit in another set.
let localRoots = { unit: null, forms: new Map(), entries: {} };
function localRootsFind(key) {
  if (SET !== "roots") return null;
  if (localRoots.unit !== state.unit) {
    const entries = {};
    cards().forEach((c, i) => {
      const head = c.word.replace(/\s*\(.*?\)\s*/g, " ").trim().toLowerCase();
      if (head.length > 2 && !entries[head]) entries[head] = [Number(state.unit), i, c.definition || c.lookup.english, c.chinese || c.lookup.chinese];
    });
    localRoots = { unit: state.unit, forms: buildForms(entries), entries };
  }
  const head = localRoots.forms.get(key);
  return head ? { set: "roots", head, entry: localRoots.entries[head] } : null;
}

// Roots pages: the card's own word (and simple inflections) is highlighted as the target even when no other book has it.
function isOwnWordForm(token, word, forms = []) {
  const t = token.toLowerCase(), w = word.toLowerCase();
  if (t === w || forms.some(f => f.toLowerCase().split(/\s+/).includes(t))) return true;
  const stem = w.replace(/e$/, "");
  return [w + "s", w + "es", w + "d", w + "ed", stem + "ing", stem + "ed", w.replace(/y$/, "ies"), w.replace(/y$/, "ied")].includes(t);
}

function findBarrons(token) {
  if (!wordForms) buildBarronsForms();
  const key = token.toLowerCase();
  const local = localRootsFind(key);
  if (local) return local;
  for (const set of SET_ORDER) {
    if (NOT_WORD[set].has(key)) continue;
    const head = wordForms[set].get(key);
    if (head) return { set, head, entry: SETS[set].index()[head] };
  }
  return null;
}

function makeSentenceNodes(card, text) {
  if (!wordForms) buildBarronsForms();
  const sentence = text == null ? fillSentence(card) : text;
  const phrasePart = barronsPhrases.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const wordPart = "[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*";
  const splitter = new RegExp(`(${phrasePart ? phrasePart + "|" : ""}${wordPart})`, "gi");
  const ownWord = card.word.toLowerCase();

  // Hyphenated tokens (once-revered) are split so each half can be matched, unless the whole thing is a headword.
  const pieces = sentence.split(splitter).flatMap(part => {
    if (!part || !part.includes("-") || findBarrons(part)) return [part];
    return part.split(/(-)/);
  });

  return pieces.map(part => {
    if (!part || !/^[A-Za-zÀ-ÿ]/.test(part)) return document.createTextNode(part || "");
    const found = findBarrons(part.replace(/^['-]+|['-]+$/g, "").replace(/'s$/i, ""));
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = part;

    if ((SET === "roots" || SET === "mk") && isOwnWordForm(part.replace(/^['-]+|['-]+$/g, ""), card.word, card.forms)) {
      button.className = "barrons-word roots-word target";
      const clean = part.replace(/^['-]+|['-]+$/g, "").replace(/'s$/i, "");
      bindPopWord(button, {
        word: card.word, pos: card.pos ? `${card.pos} · this card 本字卡` : "this card 本字卡",
        english: card.definition || card.lookup.english, chinese: card.chinese || card.lookup.chinese, say: clean
      }, { onHover: () => setLookup(card.word, card.lookup.english, card.lookup.chinese) });
      return button;
    }

    if (!found) {
      button.addEventListener("click", event => {
        event.stopPropagation();
        lookupWord(part, card);
      });
      return button;
    }

    const { set, head } = found;
    const [unit, cardIndex, definition, chinese] = found.entry;
    const isTarget = set === SET && head === ownWord;
    button.className = `barrons-word${set === "hot" ? " hot-word" : set === "va" ? " va-word" : set === "roots" ? " roots-link" : set === "mk" ? " mk-word" : ""}${isTarget ? " target" : ""}`;
    if (!isTarget) {
      const badge = document.createElement("sup");
      badge.className = set === "hot" ? "unit-badge hot-badge" : set === "va" ? "unit-badge va-badge" : set === "roots" ? "unit-badge roots-badge" : set === "mk" ? "unit-badge mk-badge" : "unit-badge";
      badge.textContent = SETS[set].badge(unit);
      button.append(badge);
    }
    const say = part.replace(/^['-]+|['-]+$/g, "").replace(/'s$/i, "");
    bindPopWord(button, isTarget ? {
      word: head, pos: card.pos ? `${card.pos} · this card 本字卡` : "this card 本字卡",
      english: card.definition || definition, chinese: card.chinese || chinese, say
    } : {
      word: head, pos: SETS[set].label(unit), english: definition, chinese, say,
      openLabel: "Open its flashcard 開啟字卡 →",
      open: () => openBarronsCard(head, unit, cardIndex, set)
    }, { clickOpens: !isTarget, onHover: () => setLookup(head, definition, chinese) });
    return button;
  });
}

// ---------- Advanced sentence (Units 31–46): shown under the original sentence ----------
function renderAdvanced(card) {
  let block = document.querySelector("#advancedBlock");
  if (!block) {
    block = document.createElement("div");
    block.className = "sentence-block advanced-block";
    block.id = "advancedBlock";
    block.innerHTML = `<div class="sentence-heading"><span>${SET === "roots" ? "Another Example <small>另一個例句</small>" : `Advanced Sentence <small>★ review words from other ${SET === "hot" ? "lessons" : "units"}</small>`}</span><button class="speak-button" id="speakAdvanced" type="button">Sentence</button></div><p class="sentence" id="advSentence"></p><p class="translation" id="advTranslation"></p>`;
    els.translation.closest(".sentence-block").insertAdjacentElement("afterend", block);
    block.querySelector("#speakAdvanced").addEventListener("click", event => {
      event.stopPropagation();
      const current = currentCard();
      if (current.advSentence) speak(current.advSentence, 0.86);
    });
    bindSentenceHover(block.querySelector("#advSentence"), () => currentCard().advSentence);
  }
  block.hidden = !card.advSentence;
  if (!card.advSentence) return;
  block.querySelector("#advSentence").replaceChildren(...makeSentenceNodes(card, card.advSentence));
  block.querySelector("#advTranslation").textContent = card.advTranslation || "";
}

// ---------- Set challenge sentence (roots sets only): one sentence using ≥4 words of this set ----------
// Data: roots-set-sentences.js (window.ROOTS_SET_SENTENCES = { "<set>": { en, zh } }).
// Highlighted words: mouse hover = speak + pop-up with POS / English / 中文; tap (touch) does the same.
let wordPop = null;
let popHideTimer = null;
let popSpeakTimer = null;
let sentenceTimer = null;

// Sentences: mouse hover = read the whole sentence aloud (short delay so passing over it stays quiet).
// Hovering a highlighted word inside it reads just that word instead.
function bindSentenceHover(el, getText) {
  if (!el || el.dataset.hoverSpeak) return;
  el.dataset.hoverSpeak = "1";
  el.classList.add("hover-speak");
  el.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(sentenceTimer);
    sentenceTimer = setTimeout(() => { const text = getText(); if (text) speak(text, 0.86); }, 350);
  });
  el.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") clearTimeout(sentenceTimer); });
}

function setWordForCard(token, list) {
  const clean = token.replace(/^['-]+|['-]+$/g, "").replace(/'s$/i, "");
  if (!clean) return null;
  for (let i = 0; i < list.length; i += 1) {
    const head = list[i].word.replace(/\s*\(.*?\)\s*/g, "").trim();
    if (head.includes(" ")) continue;
    if (isOwnWordForm(clean, head, list[i].forms)) return i;
  }
  return null;
}

function ensureWordPop() {
  if (wordPop) return wordPop;
  wordPop = document.createElement("div");
  wordPop.className = "word-pop";
  wordPop.hidden = true;
  wordPop.setAttribute("role", "tooltip");
  wordPop.innerHTML = `<div class="word-pop-head"><button type="button" class="word-pop-say" aria-label="Listen">🔊</button><b class="word-pop-word"></b><span class="word-pop-pos"></span></div><p class="word-pop-en"></p><p class="word-pop-zh"></p><p class="word-pop-root" hidden><b></b><span></span></p><button type="button" class="word-pop-open"></button><button type="button" class="word-pop-pick" hidden></button>`;
  document.body.append(wordPop);
  wordPop.addEventListener("pointerenter", () => clearTimeout(popHideTimer));
  wordPop.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") hideWordPop(250); });
  wordPop.querySelector(".word-pop-say").addEventListener("click", event => { event.stopPropagation(); speak(wordPop.dataset.say || ""); });
  document.addEventListener("pointerdown", event => {
    if (!wordPop.hidden && !wordPop.contains(event.target) && !event.target.closest(".pop-word")) hideWordPop(0);
  });
  window.addEventListener("scroll", () => hideWordPop(0), { passive: true });
  document.addEventListener("keydown", event => { if (event.key === "Escape") hideWordPop(0); });
  return wordPop;
}

function showWordPop(anchor, info) {
  const pop = ensureWordPop();
  clearTimeout(popHideTimer);
  pop.dataset.say = info.say;
  pop.querySelector(".word-pop-word").textContent = info.word;
  pop.querySelector(".word-pop-pos").textContent = info.pos || "";
  pop.querySelector(".word-pop-en").textContent = info.english || "";
  pop.querySelector(".word-pop-zh").textContent = info.chinese || "";
  // 字根解析 of the word, same note as on its flashcard (root-family.js is loaded with the first card).
  const noteKey = String(info.word).toLowerCase().replace(/\s*\(.*?\)\s*/g, " ").replace(/\^/g, "").trim();
  const notes = (window.ROOT_FAM || {}).n || {};
  const note = notes[noteKey] || notes[info.base] || "";
  const root = pop.querySelector(".word-pop-root");
  root.hidden = !note;
  root.querySelector("b").textContent = `💡 ${note.includes("【") ? "聯想記憶" : "字根解析"}：`;
  root.querySelector("span").textContent = note;
  const open = pop.querySelector(".word-pop-open");
  open.hidden = !info.open;
  open.textContent = info.openLabel || "";
  open.onclick = info.open ? event => { event.stopPropagation(); hideWordPop(0); info.open(); } : null;
  const pick = pop.querySelector(".word-pop-pick"); // MCQ options on touch screens
  pick.hidden = !info.pick;
  pick.textContent = info.pickLabel || "";
  pick.onclick = info.pick ? event => { event.stopPropagation(); hideWordPop(0); info.pick(); } : null;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = pop.offsetWidth, h = pop.offsetHeight;
  let left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
  let top = r.bottom + 8;
  if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
  // MCQ with a mouse: keep the pop-up off the next line / the other options.
  if (info.place === "side" && r.right + 14 + w <= window.innerWidth - 8) {
    left = r.right + 14;
    top = Math.min(Math.max(8, r.top + r.height / 2 - h / 2), window.innerHeight - h - 8);
  } else if (info.place && r.top - h - 8 >= 8) top = r.top - h - 8;
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  document.querySelectorAll(".pop-word.active").forEach(el => el.classList.remove("active"));
  anchor.classList.add("active");
}

function hideWordPop(delay = 200) {
  clearTimeout(popHideTimer);
  popHideTimer = setTimeout(() => {
    if (wordPop) wordPop.hidden = true;
    document.querySelectorAll(".pop-word.active").forEach(el => el.classList.remove("active"));
  }, delay);
}

// opts.clickOpens: a mouse click goes straight to the word's flashcard (a tap still shows the pop-up first).
// opts.onHover: also update the side Word Lookup panel.
function bindPopWord(button, info, opts = {}) {
  let lastPointer = "mouse";
  button.classList.add("pop-word");
  button.removeAttribute("title");
  button.addEventListener("pointerdown", event => { lastPointer = event.pointerType; });
  button.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(sentenceTimer);
    if (opts.onHover) opts.onHover();
    showWordPop(button, info);
    clearTimeout(popSpeakTimer);
    popSpeakTimer = setTimeout(() => speak(info.say), 180);
  });
  button.addEventListener("pointerleave", event => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(popSpeakTimer);
    hideWordPop(250);
  });
  button.addEventListener("click", event => {
    event.stopPropagation();
    if (opts.clickOpens && info.open && lastPointer === "mouse") { hideWordPop(0); info.open(); return; }
    showWordPop(button, info);
    speak(info.say);
  });
}

function makeSetSentenceNodes(text, list) {
  if (!wordForms) buildBarronsForms();
  const parts = text.split(/([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'-]*)/);
  return parts.map(part => {
    if (!part || !/^[A-Za-zÀ-ÿ]/.test(part)) return document.createTextNode(part || "");
    const idx = setWordForCard(part, list);
    const clean = part.replace(/^['-]+|['-]+$/g, "").replace(/'s$/i, "");
    if (idx != null) {
      const card = list[idx];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "set-word";
      button.textContent = part;
      bindPopWord(button, {
        word: card.word, pos: card.pos, english: card.definition, chinese: card.chinese, say: clean,
        openLabel: "Open this card 看字卡 →",
        open: () => {
          state.index = state.order.indexOf(idx);
          if (state.index < 0) { resetOrder(); state.index = idx; }
          render();
          speak(card.word);
          els.flashcard.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      return button;
    }
    const found = findBarrons(clean);
    if (found) {
      const { set, head } = found;
      const [unit, cardIndex, definition, chinese] = found.entry;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "set-word other-book";
      button.textContent = part;
      bindPopWord(button, {
        word: head, pos: SETS[set].label(unit), english: definition, chinese, say: clean,
        openLabel: "Open its flashcard 開啟字卡 →",
        open: () => openBarronsCard(head, unit, cardIndex, set)
      });
      return button;
    }
    return document.createTextNode(part);
  });
}

function renderSetSentence() {
  const data = (window.ROOTS_SET_SENTENCES || {})[String(state.unit)];
  const studyArea = document.querySelector(".study-area");
  if (!data || !studyArea) return;
  const list = cards();
  const section = document.createElement("section");
  section.className = "set-sentence";
  section.id = "setSentence";
  section.innerHTML = `
    <div class="set-sentence-head">
      <div>
        <p class="eyebrow">Set Challenge Sentence · 本組進階例句</p>
        <p class="set-sentence-hint">Hover a highlighted word to hear it and see its meaning (tap on phones). 滑過螢光字：聽發音、看英英／中文解釋。</p>
      </div>
      <div class="set-sentence-actions">
        <span class="set-sentence-count"></span>
        <button class="speak-button" type="button" id="speakSetSentence">Listen</button>
        <button class="secondary-button set-zh-toggle" type="button" aria-pressed="true">中文</button>
      </div>
    </div>
    <p class="set-sentence-en"></p>
    <p class="set-sentence-zh"></p>`;
  const nodes = makeSetSentenceNodes(data.en, list);
  section.querySelector(".set-sentence-en").replaceChildren(...nodes);
  const used = new Set([...section.querySelectorAll(".set-word:not(.other-book)")].map(b => setWordForCard(b.textContent, list)));
  section.querySelector(".set-sentence-count").textContent = `${used.size} words from this set`;
  section.querySelector(".set-sentence-zh").textContent = data.zh;
  section.querySelector("#speakSetSentence").addEventListener("click", () => speak(data.en, 0.86));
  bindSentenceHover(section.querySelector(".set-sentence-en"), () => data.en);
  const toggle = section.querySelector(".set-zh-toggle");
  const zh = section.querySelector(".set-sentence-zh");
  let showZh = true;
  try { showZh = localStorage.getItem("rootsSetSentenceZh") !== "0"; } catch (error) { /* storage blocked */ }
  const applyZh = () => { zh.hidden = !showZh; toggle.setAttribute("aria-pressed", String(showZh)); toggle.textContent = showZh ? "Hide 中文" : "Show 中文"; };
  applyZh();
  toggle.addEventListener("click", () => {
    showZh = !showZh; applyZh();
    try { localStorage.setItem("rootsSetSentenceZh", showZh ? "1" : "0"); } catch (error) { /* storage blocked */ }
  });
  studyArea.insertAdjacentElement("beforebegin", section);
}

function openBarronsCard(head, unit, cardIndex, set = SET) {
  if (set === SET && String(unit) === String(state.unit)) {
    state.index = state.order.indexOf(cardIndex);
    state.flipped = true;
    render();
    speak(head);
    els.flashcard.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  location.href = `${SETS[set].page(unit)}#w=${encodeURIComponent(head)}`;
}

function fillSentence(card) {
  return card.sentence.replace(/_{4,}(\s?ing|\s?d)?/g, (_match, suffix = "") => {
    const cleanSuffix = suffix.trim();
    if (cleanSuffix === "ing") return `${card.word}ing`;
    if (cleanSuffix === "d") return card.word.endsWith("e") ? `${card.word}d` : `${card.word}ed`;
    return card.word;
  });
}

function lookupWord(rawWord, card) {
  const word = normalizeWord(rawWord);
  const local = localLookup[word];
  if (local) {
    setLookup(rawWord, local[0], local[1]);
    return;
  }
  setLookup(rawWord, "Looking up English meaning...", "正在查詢中文意思...");
  fetchDictionary(word, rawWord);
}

async function fetchDictionary(word, displayWord) {
  const { english, chinese } = await fetchMeaning(word);
  setLookup(displayWord, english, chinese);
}

async function fetchMeaning(word) {
  let english = "No offline entry yet. Use the sentence context and add this word to LOCAL_LOOKUP if you want it saved.";
  let chinese = "目前沒有離線中文釋義；可之後加入本地字典。";

  try {
    const response = await fetch(`https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&md=dp&max=1`, { signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const data = await response.json();
      const raw = data[0]?.defs?.[0];
      if (raw) {
        const [pos, ...rest] = raw.split("\t");
        english = `${pos} — ${rest.join(" ")}`;
      }
    }
  } catch (error) {
    english = "English lookup is offline right now. The local SAT words still work.";
  }

  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|zh-TW`, { signal: AbortSignal.timeout(5000) });
    if (response.ok) {
      const data = await response.json();
      if (data.responseData?.translatedText) chinese = data.responseData.translatedText;
    }
  } catch (error) {
    chinese = "中文線上查詢目前無法連線。";
  }

  return { english, chinese };
}

function setLookup(word, english, chinese) {
  state.lookupText = word;
  els.lookupWord.textContent = word;
  els.lookupEnglish.textContent = english;
  els.lookupChinese.textContent = chinese;
}

function normalizeWord(word) {
  return word.toLowerCase().replace(/^['-]+|['-]+$/g, "");
}

function speak(text, rate = 0.92) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  // Long passages are read sentence by sentence: Chrome cuts off a single utterance after about 15 seconds.
  const parts = String(text).length > 200 ? String(text).match(/[^.!?;:]+[.!?;:]*["”’']*\s*/g) || [text] : [text];
  parts.forEach(part => {
    const utterance = new SpeechSynthesisUtterance(part);
    utterance.lang = "en-US";
    utterance.rate = rate;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  });
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

// Roots sets: a word-part tile (prefix/root group, its meaning and the word's etymology) instead of a picture.
function makeRootsIllustration(card) {
  const ink = "#17202a", teal = "#087f8c", coral = "#c6533e", green = "#3f7d4a", cream = "#fff5d6";
  const [spelling, meaning] = String(card.group || "").split(" = ");
  const wrap = (text, max) => {
    const words = String(text || "").split(/\s+/), lines = [""];
    words.forEach(w => { if ((lines[lines.length - 1] + " " + w).trim().length > max) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + " " + w).trim(); });
    return lines.filter(Boolean).slice(0, 3);
  };
  const rootLines = wrap(card.root || "", 30);
  const head = spelling
    ? `<text x="210" y="160" text-anchor="middle" font-family="Arial, 'Noto Sans TC', sans-serif" font-size="${spelling.length > 14 ? 30 : 44}" font-weight="900" fill="${green}">${escapeXml(spelling)}</text>
       <text x="210" y="200" text-anchor="middle" font-family="Arial, 'Noto Sans TC', sans-serif" font-size="22" font-weight="700" fill="${coral}">${escapeXml(truncateText(meaning || "", 16))}</text>`
    : `<text x="210" y="178" text-anchor="middle" font-family="Arial, sans-serif" font-size="64" font-weight="900" fill="${green}">${escapeXml(card.word.charAt(0).toUpperCase())}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" role="img" aria-label="${escapeXml(card.word)}">
    <rect width="420" height="420" rx="30" fill="#f7fafc"/>
    <rect x="40" y="96" width="340" height="130" rx="22" fill="${cream}" stroke="${green}" stroke-width="6"/>
    <text x="210" y="76" text-anchor="middle" font-family="Arial, 'Noto Sans TC', sans-serif" font-size="18" font-weight="700" fill="${teal}">${spelling ? "word part 字首／字根" : "first letter 字母"}</text>
    ${head}
    ${rootLines.map((line, i) => `<text x="210" y="${270 + i * 26}" text-anchor="middle" font-family="Georgia, serif" font-size="20" font-style="italic" fill="${ink}">${escapeXml(line)}</text>`).join("")}
    <text x="210" y="392" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="800" fill="${ink}">${escapeXml(card.word)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

// ---------- Picture cards (Barron's Units 1–PHOTO_MAX_UNIT): Jennifer's own illustrated word cards ----------
// Files live at images/uNN/<word letters only>.webp. Any card without a file falls back to the drawn SVG.
const PHOTO_MAX_UNIT = 46;
const PHOTO_VERSION = "20261202p";

const HOT_PHOTO_MAX_UNIT = 92; // cards without their own file borrow other zones' pictures via photo-index.js
const VA_PHOTO_MAX_UNIT = 25; // Verbal Advantage Lv.1–5 picture cards live at images/vNN/

function photoFor(card) {
  if (!card) return "";
  const own = ownPhotoFor(card);
  const index = window.PHOTO_INDEX;
  if (!index) return own;
  // Use the card's own picture when that file exists; otherwise borrow the same word's picture from another zone.
  const slug = String(card.word).replace(/\s*\(.*?\)\s*/g, " ").toLowerCase().replace(/[^a-z]/g, "");
  const list = index[slug] || [];
  const ownKey = own ? own.replace(/^images\//, "").replace(/\.webp.*$/, "") : "";
  if (ownKey && list.includes(ownKey)) return own;
  if (own && SET === "roots") return own;
  return list.length ? `images/${list[0]}.webp?v=${PHOTO_VERSION}` : "";
}

function ownPhotoFor(card) {
  // Roots sets: a word that is also a Barron's 1100 / Hot Words for the SAT word reuses that picture card.
  if (SET === "roots") {
    const head = String(card.word).replace(/\s*\(.*?\)\s*/g, " ").trim().toLowerCase();
    const file = (window.ROOTS_PHOTOS || {})[head];
    return file ? `images/${file}.webp?v=${PHOTO_VERSION}` : "";
  }
  // SAT Must-Know: picture cards (from Jennifer's Drive folder) live at images/mk/<word>.webp; card.photo marks the words that have one.
  if (SET === "mk") return card.photo ? `images/${card.photo}.webp?v=${PHOTO_VERSION}` : "";
  if (SET !== "barrons" && SET !== "hot" && SET !== "va") return "";
  const unit = Number(state.unit);
  const max = SET === "hot" ? HOT_PHOTO_MAX_UNIT : SET === "va" ? VA_PHOTO_MAX_UNIT : PHOTO_MAX_UNIT;
  if (!(unit >= 1 && unit <= max)) return "";
  const slug = String(card.word).toLowerCase().replace(/[^a-z]/g, "");
  const dir = SET === "hot" ? "h" : SET === "va" ? "v" : "u";
  return `images/${dir}${String(unit).padStart(2, "0")}/${slug}.webp?v=${PHOTO_VERSION}`;
}

function preloadNextPhoto() {
  const list = cards();
  if (!state.order || state.order.length < 2) return;
  const next = list[state.order[(state.index + 1) % state.order.length]];
  const src = photoFor(next);
  if (src) { const img = new Image(); img.src = src; }
}

function openPhotoZoom(src, alt) {
  let box = document.querySelector("#photoZoom");
  if (!box) {
    box = document.createElement("div");
    box.id = "photoZoom";
    box.className = "photo-zoom";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML = `<button class="photo-zoom-close" type="button" aria-label="Close">✕</button><img alt="">`;
    box.addEventListener("click", () => box.classList.remove("open"));
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") box.classList.remove("open");
    });
    document.body.appendChild(box);
  }
  const img = box.querySelector("img");
  img.src = src;
  img.alt = alt || "";
  box.classList.add("open");
}

function makeIllustration(card) {
  if (SET === "roots" || SET === "mk") return makeRootsIllustration(card);
  const ink = "#17202a";
  const teal = "#087f8c";
  const gold = "#d89a27";
  const coral = "#c6533e";
  const green = "#3f7d4a";
  const slate = "#5d6b7a";
  const cream = "#fff5d6";

  const drawings = {
    shield: `<path d="M105 170 C105 94 315 94 315 170 V220 C315 296 261 340 210 361 C159 340 105 296 105 220 Z" fill="${teal}"/><path d="M210 135 C236 151 260 157 286 162 V221 C286 272 251 305 210 327 C169 305 134 272 134 221 V162 C160 157 184 151 210 135 Z" fill="#ffffff" opacity=".95"/><circle cx="210" cy="220" r="31" fill="${gold}"/><path d="M182 287 C188 256 232 256 238 287" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><text x="210" y="73" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">powerful protection</text>`,
    mountain: `<path d="M57 332 L158 145 L228 249 L286 103 L379 332 Z" fill="${green}"/><path d="M158 145 L189 191 L137 191 Z M286 103 L322 174 L260 174 Z" fill="#ffffff"/><circle cx="338" cy="76" r="29" fill="${gold}"/><path d="M87 332 H367" stroke="${ink}" stroke-width="11" stroke-linecap="round"/><text x="210" y="382" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">huge and awe-inspiring</text>`,
    fire: `<rect x="90" y="185" width="240" height="130" rx="8" fill="${slate}"/><path d="M106 185 H314 L293 139 H127 Z" fill="${ink}"/><rect x="130" y="218" width="34" height="58" fill="#ffffff"/><rect x="193" y="218" width="34" height="58" fill="#ffffff"/><rect x="256" y="218" width="34" height="58" fill="#ffffff"/><path d="M208 348 C139 318 136 264 166 229 C174 260 197 270 205 295 C228 258 216 224 207 187 C269 230 300 288 258 334 C243 350 226 356 208 348 Z" fill="${coral}"/><path d="M213 325 C184 308 188 281 205 260 C212 280 225 288 224 307 C241 289 244 267 238 244 C272 279 260 318 232 330 C226 333 219 332 213 325 Z" fill="${gold}"/><text x="210" y="75" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">destructive fire</text>`,
    table: `<rect x="92" y="181" width="236" height="106" rx="14" fill="${teal}"/><circle cx="145" cy="145" r="23" fill="${gold}"/><circle cx="275" cy="145" r="23" fill="${gold}"/><path d="M119 180 C123 154 167 154 171 180 M249 180 C253 154 297 154 301 180" fill="${cream}" stroke="${teal}" stroke-width="8"/><path d="M145 233 H275" stroke="#ffffff" stroke-width="15" stroke-linecap="round"/><path d="M126 288 V340 M294 288 V340" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><text x="210" y="83" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">pleasant fit / compatible</text>`,
    rubble: `<rect x="86" y="117" width="248" height="85" rx="8" fill="${slate}" opacity=".6"/><path d="M84 315 L143 230 L197 285 L242 216 L337 315 Z" fill="${slate}"/><rect x="107" y="299" width="65" height="44" fill="${coral}"/><rect x="187" y="279" width="72" height="64" fill="${ink}" opacity=".55"/><rect x="273" y="305" width="52" height="38" fill="${gold}"/><path d="M111 202 L309 202 M131 145 H290" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><text x="210" y="79" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">scattered wreckage</text>`,
    warning: `<rect x="95" y="124" width="230" height="185" rx="18" fill="${cream}" stroke="${coral}" stroke-width="12"/><path d="M141 264 C166 224 254 224 279 264" fill="none" stroke="${coral}" stroke-width="15" stroke-linecap="round"/><circle cx="166" cy="193" r="15" fill="${ink}"/><circle cx="254" cy="193" r="15" fill="${ink}"/><path d="M210 102 L210 67 M144 112 L123 83 M276 112 L297 83" stroke="${gold}" stroke-width="12" stroke-linecap="round"/><text x="210" y="356" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">shameful conditions</text>`,
    crack: `<rect x="83" y="111" width="254" height="216" rx="18" fill="${cream}" stroke="${slate}" stroke-width="10"/><path d="M217 112 L188 166 L236 207 L181 281 L219 327" fill="none" stroke="${coral}" stroke-width="15" stroke-linejoin="round"/><path d="M182 236 L117 224 M238 206 L303 178 M184 281 L290 303" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><path d="M99 344 H321" stroke="${slate}" stroke-width="13" stroke-linecap="round"/><text x="210" y="76" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">harm or damage</text>`,
    scatter: `<rect x="77" y="106" width="266" height="220" rx="22" fill="${cream}" stroke="${teal}" stroke-width="9"/><path d="M110 177 C156 132 224 142 251 181 C278 220 321 207 328 274" fill="none" stroke="${slate}" stroke-width="10" stroke-dasharray="12 10"/><circle cx="119" cy="189" r="17" fill="${teal}"/><circle cx="248" cy="180" r="17" fill="${gold}"/><circle cx="327" cy="276" r="17" fill="${coral}"/><circle cx="163" cy="283" r="17" fill="${green}"/><path d="M107 321 L341 321" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><text x="210" y="77" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">spread far apart</text>`,
    cane: `<circle cx="196" cy="114" r="27" fill="${gold}"/><path d="M188 142 C160 178 158 226 187 254 L213 279" fill="none" stroke="${slate}" stroke-width="19" stroke-linecap="round"/><path d="M197 188 L259 211 M213 279 L170 342 M213 279 L264 342" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M286 178 V338 C286 360 259 360 259 338" fill="none" stroke="${teal}" stroke-width="12" stroke-linecap="round"/><text x="210" y="77" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">unsteady with age</text>`,
    burst: `<path d="M210 86 L236 171 L323 132 L281 211 L365 238 L277 258 L313 344 L236 296 L210 383 L184 296 L107 344 L143 258 L55 238 L139 211 L97 132 L184 171 Z" fill="${coral}"/><circle cx="210" cy="236" r="71" fill="${gold}"/><path d="M170 236 H250 M210 196 V276" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/><text x="210" y="70" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">sudden outburst</text>`,
    chest: `<rect x="92" y="193" width="236" height="132" rx="15" fill="#8b5a2b"/><path d="M106 197 C120 120 300 120 314 197" fill="${gold}"/><rect x="92" y="224" width="236" height="30" fill="${gold}"/><circle cx="210" cy="267" r="22" fill="${cream}"/><path d="M145 165 C120 136 89 142 74 171 M275 165 C300 136 331 142 346 171" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><text x="210" y="82" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">secretly stockpile</text>`,
    cup: `<path d="M126 150 H276 L255 320 H147 Z" fill="#ffffff" stroke="${teal}" stroke-width="16" stroke-linejoin="round"/><path d="M276 190 H320 C346 190 346 252 299 252 H264" fill="none" stroke="${teal}" stroke-width="16" stroke-linecap="round"/><path d="M155 194 H250" stroke="${gold}" stroke-width="35" stroke-linecap="round"/><path d="M150 106 C134 76 184 72 166 43 M210 106 C194 76 244 72 226 43" stroke="${slate}" stroke-width="10" stroke-linecap="round"/><path d="M94 347 H326" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><text x="210" y="382" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">drink in / absorb</text>`,
    flag: `<path d="M112 349 V80" stroke="${teal}" stroke-width="16" stroke-linecap="round"/><path d="M126 87 H322 L283 154 L322 221 H126 Z" fill="${coral}"/><circle cx="112" cy="349" r="27" fill="${teal}" opacity=".22"/><path d="M176 290 H312 M176 320 H282" stroke="${gold}" stroke-width="13" stroke-linecap="round"/><circle cx="144" cy="290" r="14" fill="${gold}"/><text x="210" y="260" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">begin the process</text>`,
    rings: `<circle cx="210" cy="220" r="116" fill="${cream}" stroke="#8b5a2b" stroke-width="18"/><circle cx="210" cy="220" r="84" fill="none" stroke="#8b5a2b" stroke-width="10"/><circle cx="210" cy="220" r="52" fill="none" stroke="#8b5a2b" stroke-width="8"/><circle cx="210" cy="220" r="22" fill="#8b5a2b"/><path d="M102 119 C63 90 78 60 121 58" stroke="${green}" stroke-width="13" stroke-linecap="round"/><text x="210" y="381" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">lasting many years</text>`,
    eraser: `<rect x="91" y="142" width="238" height="90" rx="12" fill="${slate}" opacity=".35"/><path d="M115 284 L251 148 C271 128 300 128 320 148 L345 173 C365 193 365 222 345 242 L209 378 Z" fill="${coral}"/><path d="M115 284 L209 378 H98 C78 378 67 354 82 340 Z" fill="#ffffff" stroke="${slate}" stroke-width="8"/><path d="M145 180 H275 M128 212 H250" stroke="${ink}" stroke-width="12" stroke-linecap="round" opacity=".5"/><text x="210" y="82" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">wipe out completely</text>`,
    small: `<circle cx="157" cy="266" r="29" fill="${teal}"/><circle cx="282" cy="184" r="86" fill="${gold}" opacity=".9"/><path d="M138 301 L176 301 M248 281 L316 281" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><path d="M149 246 L137 229 M165 246 L177 229" stroke="${teal}" stroke-width="8" stroke-linecap="round"/><text x="210" y="82" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">small and weak</text>`,
    regret: `<circle cx="210" cy="162" r="42" fill="${gold}"/><path d="M145 313 C151 244 269 244 275 313" fill="${slate}"/><path d="M179 156 C195 143 225 143 241 156 M178 187 C198 205 223 205 243 187" stroke="${ink}" stroke-width="9" stroke-linecap="round" fill="none"/><path d="M92 108 L141 157 M141 108 L92 157" stroke="${coral}" stroke-width="14" stroke-linecap="round"/><path d="M283 115 C318 139 314 182 275 197" fill="none" stroke="${teal}" stroke-width="12" stroke-linecap="round"/><text x="210" y="361" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">bitterly regret</text>`,
    lamp: `<path d="M156 189 C156 119 264 119 264 189 C264 229 238 240 238 270 H182 C182 240 156 229 156 189 Z" fill="${gold}"/><path d="M181 296 H239 M190 324 H230" stroke="${teal}" stroke-width="17" stroke-linecap="round"/><path d="M105 190 H67 M315 190 H353 M130 110 L101 81 M290 110 L319 81" stroke="${gold}" stroke-width="12" stroke-linecap="round"/><path d="M145 367 C183 339 237 339 275 367" fill="none" stroke="${ink}" stroke-width="11" stroke-linecap="round"/><text x="210" y="73" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">wise advice</text>`,
    clock: `<circle cx="210" cy="201" r="95" fill="#ffffff" stroke="${slate}" stroke-width="14"/><path d="M210 134 V203 L259 232" stroke="${coral}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><path d="M137 318 C151 272 269 272 283 318" fill="${cream}" stroke="${slate}" stroke-width="10"/><circle cx="210" cy="257" r="30" fill="${gold}"/><path d="M142 89 L103 55 M278 89 L317 55" stroke="${slate}" stroke-width="12" stroke-linecap="round"/><text x="210" y="366" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">weak from old age</text>`,
    energy: `<circle cx="186" cy="135" r="30" fill="${gold}"/><path d="M164 171 L128 245 L168 250 L146 338 M204 173 L254 225 L303 198 M201 226 L258 333" stroke="${green}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="M270 95 L239 184 H296 L250 307 L348 162 H293 Z" fill="${coral}"/><text x="210" y="382" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${ink}">strong, vigorous energy</text>`
  };

  const cue = imageCue(card);
  const chineseCue = card.chinese ? truncateText(card.chinese, 18) : "";
  const caption = `
    <rect x="18" y="14" width="384" height="${chineseCue ? 82 : 62}" rx="14" fill="#ffffff" opacity=".94" stroke="#d7dee7"/>
    <text x="34" y="42" font-family="Arial, sans-serif" font-size="24" font-weight="900" fill="${ink}">${escapeXml(card.word)}</text>
    <text x="34" y="66" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="${teal}">${escapeXml(cue)}</text>
    ${chineseCue ? `<text x="34" y="88" font-family="Arial, 'Noto Sans TC', sans-serif" font-size="15" font-weight="700" fill="${coral}">${escapeXml(chineseCue)}</text>` : ""}
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" role="img" aria-label="${card.word}">
    <rect width="420" height="420" rx="30" fill="#f7fafc"/>
    <circle cx="74" cy="74" r="40" fill="${teal}" opacity=".10"/>
    <circle cx="346" cy="350" r="54" fill="${gold}" opacity=".13"/>
    ${drawings[card.image] || drawings.shield}
    ${caption}
    <text x="210" y="402" text-anchor="middle" font-family="Arial, sans-serif" font-size="27" font-weight="800" fill="${ink}">${escapeXml(card.word)}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function imageCue(card) {
  const definition = (card.definition || "").replace(/[.:;]+$/g, "");
  if (!definition) return "clear vocabulary meaning";
  return truncateText(definition, 42);
}

function truncateText(value, maxLength) {
  const text = String(value || "").trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trim()}...`;
}

function escapeXml(value) {
  return value.replace(/[<>&"']/g, char => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;"
  }[char]));
}

init();
