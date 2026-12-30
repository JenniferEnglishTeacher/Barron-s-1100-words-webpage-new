"""Digital-SAT-level sample passage + MCQ passage for every Must-Know word (passages/uNN.txt).

#<No.> <word>
S: sample passage (>= 80 words, >= 5 SAT words besides the target)
Z: Traditional Chinese translation of S
Q: a different passage for the MCQ, blank = __________
O: correct option|distractor|distractor|distractor   (correct option = the form that fits the blank)

`python3 tools/mk/passages.py` checks every rule and prints what fails.
"""
import glob, json, os, re, collections
M = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(os.path.dirname(M))
BLANK = '__________'

def load():
    out = {}
    for f in sorted(glob.glob(f'{M}/passages/u*.txt')):
        cur = None
        for line in open(f, encoding='utf-8'):
            line = line.rstrip('\n')
            if not line.strip(): continue
            if line[0] == '#':
                n, w = line[1:].split(' ', 1); n = int(n)
                assert n not in out, (f, n)
                cur = out[n] = {'word': w.strip()}
            else:
                k, v = line.split(': ', 1); assert k in 'SZQO' and k not in cur, (f, line[:60])
                cur[k] = [x.strip() for x in v.split('|')] if k == 'O' else v.strip()
    return out

def forms(w):
    s = {w, w + 's', w + 'es', w + 'ed', w + 'ing', w + 'ly', w + 'd', w + 'r', w + 'ness'}
    if w.endswith('e'): s |= {w[:-1] + 'ing', w[:-1] + 'y'}
    if w.endswith('y'): s |= {w[:-1] + 'ies', w[:-1] + 'ied', w[:-1] + 'ily', w[:-1] + 'iness'}
    if w.endswith('ic'): s.add(w + 'ally')
    if re.search('[aeiou][bdglmnprt]$', w): s |= {w + w[-1] + 'ed', w + w[-1] + 'ing'}
    return s

def bank():
    b = set()
    for f in ('all-words', 'hot-words', 'va-words', 'mk-words'):
        t = open(f'{R}/{f}.js', encoding='utf-8').read()
        b |= set(json.JSONDecoder().raw_decode(t, t.index('= {') + 2)[0])
    # Too easy to count as SAT level even though they have a flashcard
    b -= set(open(f'{M}/easy.txt', encoding='utf-8').read().split())
    m = {}
    for w in b:
        if ' ' in w: continue
        for x in forms(w): m.setdefault(x, w)
    return m

words = lambda t: re.findall(r"[A-Za-zÀ-ÿ0-9_][A-Za-zÀ-ÿ0-9_,.'’%-]*", t)

def check():
    P, B = load(), bank()
    rows = {r[0]: r for r in json.load(open(f'{M}/rows.json', encoding='utf-8'))}
    use, bad, lens, sats = collections.Counter(), 0, [], []
    def err(n, *a):
        nonlocal bad; bad += 1; print('!!', n, rows[n][2], *a)
    for n, p in sorted(P.items()):
        w = rows[n][2]
        if p['word'] != w: err(n, 'headword mismatch', p['word'])
        if set(p) != {'word', 'S', 'Z', 'Q', 'O'}: err(n, 'missing part', set(p)); continue
        own = forms(w.lower()) | {p['O'][0].lower()}
        if not any(x.lower().strip(".,'") in own or x.lower().startswith(w.lower()[:-1]) for t in words(p['S']) for x in t.split('-')): err(n, 'target not in S')
        if p['Q'].count(BLANK) != 1: err(n, 'blank count')
        if len(p['O']) != 4 or len({o.lower() for o in p['O']}) != 4: err(n, 'options')
        if w.lower()[:5] not in p['O'][0].lower(): err(n, 'answer is not the headword?', p['O'][0])
        if any(x.lower().strip(".,'") in own for x in words(p['Q'])): err(n, 'answer leaked in Q')
        art = re.search(r'\b(an?) ' + BLANK, p['Q'])
        if art:
            vow = [o[0].lower() in 'aeiou' for o in p['O']]
            if len(set(vow)) > 1 or vow[0] != (art[1] == 'an'): err(n, 'a/an gives the answer away', p['O'])
        for k in 'SQ':
            L = len(words(p[k])); lens.append(L)
            if L < 80: err(n, k, 'only', L, 'words')
            hit = {B[x] for t in words(p[k]) for x in [t.lower().strip(".,'’")] if x in B} - {w.lower()}
            hit |= {B[y] for t in words(p[k]) if '-' in t for y in t.lower().strip('.,').split('-') if y in B}
            sats.append(len(hit)); use.update(hit)
            if len(hit) < 5: err(n, k, 'only', len(hit), 'SAT words', sorted(hit))
        if not re.search('[一-鿿]', p['Z']) or len(p['Z']) < 110: err(n, 'translation short', len(p['Z']))
    print(len(P), 'words checked;', bad, 'problems; passage length', min(lens), '-', max(lens), '; SAT words per passage', min(sats), '-', max(sats))
    return use, P

if __name__ == '__main__':
    use, P = check()
    import sys
    if '-v' in sys.argv: print(' '.join(f'{w}:{c}' for w, c in use.most_common()))
