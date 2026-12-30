"""Build mcq-dict.js: offline English + 繁體中文 meanings for every non-flashcard word in the MCQs.
  node tools/mcq-dict/extract.js /tmp/mcq-words.json      (repo root; list of words)
  python3 tools/mcq-dict/build.py /tmp/mcq-words.json ecdict.csv wordnet_dir
Sources: common.txt (hand-written, exact form) > simple.txt (hand-written, also used for the word's inflections) > WordNet 3.0 (English) + ECDICT (MIT; Chinese, converted with OpenCC s2twp).
pip install opencc-python-reimplemented
Output: window.MCQ_DICT = { d: {key: [en, zh]}, f: {form: key} }  key = "lemma" + "#pos"
"""
import csv, json, re, sys, os, collections
import opencc
words_f, ec_f, wn = sys.argv[1:4]
here = os.path.dirname(os.path.abspath(__file__))
csv.field_size_limit(10**9)
cc = opencc.OpenCC('s2twp')
words = [w for w, _ in json.load(open(words_f, encoding='utf8'))]
common = {}
for l in open(f'{here}/common.txt', encoding='utf8'):
    if l.strip():
        w, en, zh = l.rstrip('\n').split('|'); common[w] = [en, zh]

simple = {}
for l in open(f'{here}/simple.txt', encoding='utf8'):
    if l.strip():
        w, en_, zh_ = l.rstrip('\n').split('|'); simple[w] = [en_, zh_]

# ---- WordNet: lemma -> pos -> [(tagcount, gloss)]
gloss, inst = {}, set()
for p, f in (('n', 'noun'), ('v', 'verb'), ('a', 'adj'), ('r', 'adv')):
    for l in open(f'{wn}/data.{f}', encoding='utf8'):
        if l.startswith('  '): continue
        head, g = l.split(' | ', 1)
        g = re.split(r';\s*"', g)[0].strip().rstrip(';').strip()
        gloss[(p, head.split(' ', 1)[0])] = g
        if ' @i ' in head: inst.add((p, head.split(' ', 1)[0]))
sense = collections.defaultdict(lambda: collections.defaultdict(list))
PM = {'1': 'n', '2': 'v', '3': 'a', '4': 'r', '5': 'a'}
for l in open(f'{wn}/index.sense', encoding='utf8'):
    key, off, num, cnt = l.split()
    lem, rest = key.split('%'); p = PM[rest[0]]
    sense[lem][p].append((int(num), int(cnt), off))
for d in sense.values():
    for p in d: d[p].sort()
exc = {}
for p, f in (('n', 'noun'), ('v', 'verb'), ('a', 'adj'), ('r', 'adv')):
    for l in open(f'{wn}/{f}.exc', encoding='utf8'):
        a = l.split(); exc[(p, a[0])] = a[1:]
RULES = {'n': [('ses', 's'), ('ves', 'f'), ('xes', 'x'), ('zes', 'z'), ('ches', 'ch'), ('shes', 'sh'), ('men', 'man'), ('ies', 'y'), ('s', '')],
         'v': [('ies', 'y'), ('ied', 'y'), ('es', 'e'), ('es', ''), ('s', ''), ('ed', 'e'), ('ed', ''), ('ing', 'e'), ('ing', '')],
         'a': [('iest', 'y'), ('ier', 'y'), ('est', 'e'), ('est', ''), ('er', 'e'), ('er', '')], 'r': []}
def lemmas(w, p):
    out = [w] if p in sense.get(w, {}) else []
    out += [x for x in exc.get((p, w), []) if p in sense.get(x, {})]
    for s, r in RULES[p]:
        if w.endswith(s) and len(w) > len(s) + 1 and not (s == 's' and w.endswith('ss')):
            b = w[:-len(s)] + r
            if p in sense.get(b, {}): out.append(b)
    if p == 'v' and re.search(r'([bdgklmnprt])\1(ed|ing)$', w):
        b = re.sub(r'(.)\1(ed|ing)$', r'\1', w)
        if p in sense.get(b, {}): out.append(b)
    return list(dict.fromkeys(out))

# ---- ECDICT
E = {}
for r in csv.DictReader(open(ec_f, encoding='utf8')):
    k = r['word'].lower()
    if r['translation'] and (k not in E or r['word'] == k): E[k] = r
ZP = {'n': 'n', 'a': 'a', 'adj': 'a', 's': 'a', 'v': 'v', 'vt': 'v', 'vi': 'v', 'vbl': 'v', 'aux': 'v', 'ad': 'r', 'adv': 'r', 'r': 'r'}
def zh_by_pos(w):
    """pos -> list of Chinese senses"""
    out = collections.OrderedDict()
    if w not in E: return out
    for line in E[w]['translation'].replace('\\r', '').split('\\n'):
        line = re.sub(r'<[^>]*>', '', line).strip()
        if not line or line.startswith('[网络]') or re.search(r'过去式|过去分词|现在分词|复数|第三人称|比较级|最高级', line) and re.search(r'[A-Za-z]{2,}', line): 
            continue
        m = re.match(r'^([a-z]+)\.\s*(.*)$', line)
        if m: p, body = ZP.get(m[1], 'x'), m[2]
        elif line.startswith('['): p, body = 'z', re.sub(r'^\[[^\]]*\]\s*', '', line)
        else: p, body = 'x', line
        depth = re.sub(r'[（(][^）)]*[）)]', '', body)
        out.setdefault(p, []).extend(x.strip() for x in re.split(r'[,，;；]', depth) if x.strip())
    return out
def zh(w, p, n=4):
    z = zh_by_pos(w)
    got = z.get(p)
    if not got:
        got = next((z[q] for q in ('x', 'z') if q in z), None) if (len(sense.get(w, {})) < 2 or not z) else None
        if not got and z: got = next(iter(z.values()))
    if not got: return ''
    return '；'.join(dict.fromkeys(cc.convert(x) for x in got[:n]))
NAME = {'n': 'n.', 'v': 'v.', 'a': 'adj.', 'r': 'adv.'}
def total(l, p): return sum(c for _, c, _ in sense[l][p])
def short(g):
    g = re.sub(r'^\([^)]*\)\s*', '', g)
    parts = g.split('; ')
    s = parts[0]
    return s if len(s) <= 130 else s[:127].rsplit(' ', 1)[0] + '…'
def en(l, p, k=2):
    ss = sense[l][p]; gs = [short(gloss[(p, o)]) for _, _, o in ss]
    top = ss[0][1]
    keep = gs[:1] + [g for g, s in zip(gs[1:k], ss[1:k]) if s[1] * 3 >= max(top, 1) and len(gs[0]) + len(g) < 150]
    return '; '.join(dict.fromkeys(keep))

d, f, miss, partial = {}, {}, [], []
for w in words:
    if w in common: f[w] = w; d[w] = common[w]; continue
    if w in simple: f[w] = w; d[w] = simple[w]; continue
    cands = []
    for p in 'nvar':
        for l in lemmas(w, p)[:2]:
            t = total(l, p)
            # -ed/-ing forms with their own adjective/noun entry: trust the entry only if WordNet has seen it used
            cands.append((t + (0.5 if l == w else 0), l, p))
    cands.sort(key=lambda c: -c[0])
    seen, pick = set(), []
    for c in cands:
        if c[2] in seen: continue
        if pick and (c[0] * 4 < pick[0][0] or c[0] < 1): continue
        seen.add(c[2]); pick.append(c)
    pick = pick[:2]
    if not pick:
        z = zh_by_pos(w)
        t = '；'.join(dict.fromkeys(cc.convert(x) for v in z.values() for x in v[:4]))
        t = '；'.join(t.split('；')[:4])
        if not t:
            m = re.match(r'0:([^/]+)', E[w]['exchange']) if w in E else None
            m = m or (re.search(r'0:([^/]+)', E[w]['exchange']) if w in E else None)
            if m and (sense.get(m[1]) or m[1] in E):
                l = m[1]; t = '；'.join(cc.convert(x) for v in list(zh_by_pos(l).values())[:1] for x in v[:4])
        if t: d[w] = ['', t]; f[w] = w; partial.append(w)
        else: miss.append(w)
        continue
    if pick[0][1] in simple: f[w] = pick[0][1]; d[f[w]] = simple[f[w]]; continue
    key = '+'.join(f'{l}#{p}' for _, l, p in pick)
    if key not in d:
        many = len(pick) > 1
        e = ' / '.join(f'{NAME[p]} {en(l, p, 1 if many else 2)}' for _, l, p in pick)
        zs = []
        for _, l, p in pick:
            x = zh(l, p, 3 if many else 4)
            if x and x not in zs: zs.append(x)
        if not zs:
            own = [cc.convert(x) for v in zh_by_pos(w).values() for x in v[:4]]
            if own: zs = ['；'.join(own[:4])]
        d[key] = [e, ' / '.join(zs)]
    f[w] = key
print(len(f), 'forms', len(d), 'entries; missing', len(miss), '; Chinese only', len(partial))
nozh = [k for k, v in d.items() if not v[1]]
print('no zh', len(nozh), nozh[:60])
json.dump({'miss': miss, 'partial': partial}, open('/tmp/mcq-miss.json', 'w'), ensure_ascii=False)
# identity forms are implied by the key to save space
js = json.dumps({'d': d, 'f': f}, ensure_ascii=False, separators=(',', ':'))
open(f'{here}/../../mcq-dict.js', 'w', encoding='utf8').write(
    '// Auto-generated by tools/mcq-dict/build.py - meanings of the non-flashcard words in the MCQs.\n'
    '// English: WordNet 3.0 (Princeton University). Chinese: ECDICT (MIT, (c) Linwei), converted to Traditional.\n'
    'window.MCQ_DICT = ' + js + ';\n')
