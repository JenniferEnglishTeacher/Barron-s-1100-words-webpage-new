// Every word that can appear in an MCQ (all zones) and is NOT already one of the flashcard words -> words.json
// usage: node tools/mcq-dict/extract.js   (run from the repo root)
const fs = require("fs"), vm = require("vm"), path = require("path");
const load = (f, c) => vm.runInContext(fs.readFileSync(f, "utf8"), c);
const mk = () => { const c = {}; c.window = c; return vm.createContext(c); };
const app = fs.readFileSync("app.js", "utf8");
const g = mk();
["all-words.js", "hot-words.js", "va-words.js", "hot-mcq.js"].forEach(f => load(f, g));
// Same inflection matcher as the site
const src = app.slice(app.indexOf("function buildForms("), app.indexOf("function buildBarronsForms("));
vm.runInContext(`let barronsPhrases = []; ${src}; window.buildForms = buildForms;`, g);
const block = app.slice(app.indexOf("const NOT_WORD"), app.indexOf("// A word found in several books"));
vm.runInContext(`${block}; window.NOT_WORD = NOT_WORD;`, g);
const forms = { barrons: g.buildForms(g.BARRONS_INDEX), hot: g.buildForms(g.HOT_INDEX), va: g.buildForms(g.VA_INDEX) };
// Must-Know and Root pages also know their own word index
["mk-words.js", "roots-words.js"].forEach(f => load(f, g));
forms.mk = g.buildForms(g.MK_INDEX); forms.roots = g.buildForms(g.ROOTS_INDEX);
g.NOT_WORD.roots = new Set(g.ROOTS_COMMON || []);
const isCard = (w, zone) => ["barrons", "hot", "va", zone].some(s => forms[s].has(w) && !g.NOT_WORD[s].has(w));
const count = new Map();
let zone = "barrons";
const add = t => {
  for (const raw of String(t || "").match(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’-]*/g) || []) {
    for (const p of [raw, ...(raw.includes("-") ? raw.split("-") : [])]) {
      const w = p.toLowerCase().replace(/’/g, "'").replace(/^['-]+|['-]+$/g, "").replace(/'s$/, "");
      if (w && !isCard(w, zone)) count.set(w, (count.get(w) || 0) + 1);
    }
  }
};
for (const f of fs.readdirSync(".").filter(f => /^(hot-|va-|roots-|mk-|)unit\d+-data\.js$/.test(f))) {
  const c = mk(); load(f, c);
  zone = (f.match(/^(hot|va|roots|mk)-/) || [])[1] || "barrons";
  for (const [k, u] of Object.entries(c.FLASHCARD_UNITS)) {
    (u.quiz || []).forEach(q => { add(q.question); q.options.forEach(o => add(o.text)); });
    if (f.startsWith("hot-")) u.cards.forEach(x => {
      add(x.sentence); add(x.definition); add(x.word); add(x.pos);
      ((g.HOT_MCQ[k] || {})[x.word] || []).forEach(w => { add(w); add((g.HOT_INDEX[w.toLowerCase()] || [])[2]); });
    });
  }
}
const out = [...count].sort((a, b) => b[1] - a[1]);
fs.writeFileSync(process.argv[2] || "/tmp/mcq-words.json", JSON.stringify(out));
console.log(out.length, "words need a dictionary entry");
