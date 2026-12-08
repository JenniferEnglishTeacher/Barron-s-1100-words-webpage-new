#!/usr/bin/env python3
"""Word families by root for every flashcard (Jennifer, 2026-12-04).

Every word on the site (Barron's, Hot Words, Must-Know, Verbal Advantage, 字根字首) gets ONE root.
  1. Words in a 字根 set (roots-unit85–159) belong to that set's root — her curated lists win.
  2. Other words are matched to a root by spelling: [known prefix(es)] + root variant + anything,
     using the variants in the 字根 set titles plus EXTRA_ROOTS below. Longest variant wins.
     STOP lists words that look like a match but are not (often, agent…).
Output root-family.js:
  ROOT_FAM = { r: [[label, 中文], …], w: {word: rootIndex}, d: {word: [english, 中文, href]} }
Only roots with ≥ 2 words are kept. app.js lazy-loads the file and shows the family on the card back.
Run: python3 tools/root-family/build.py <version>   (then bump root-family.js?v= in app.js)
"""
import glob, json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = 'window.FLASHCARD_UNITS = '
dec = json.JSONDecoder()

def load(path):
    t = open(path, encoding='utf-8').read()
    if A not in t: return {}
    return dec.raw_decode(t, t.index(A) + len(A))[0]

def key(w):
    return re.sub(r'\s*\(.*?\)\s*', ' ', w.lower()).replace('^', '').strip()

# ---- every card, with the page its flashcard opens on (same priority as app.js satTarget) ----
PRIO = [('unit', lambda n: f'unit{n}.html'), ('hot-unit', lambda n: f'hot-unit{n}.html'), ('va-unit', lambda n: f'va-unit{n}.html'),
        ('mk-unit', lambda n: f'mk-unit{n}.html'), ('roots-unit', lambda n: f'roots-unit{n}.html')]
info = {}            # word -> [english, chinese, href]
etym = {}            # word -> the card's English 字源 (card.root), first one found
hot_words, plain_syn = set(), set()   # Hot Words cards; words listed in a card's plain "Synonyms:" row
roots_cards = {}     # roots unit -> (title, [words])
for pre, page in PRIO:
    files = sorted(glob.glob(f'{ROOT}/{pre}*-data.js'), key=lambda f: int(re.findall(r'(\d+)-data', f)[0]))
    for f in files:
        if pre == 'unit' and not re.search(r'/unit\d+-data\.js$', f): continue
        for n, u in load(f).items():
            if pre == 'roots-unit': roots_cards[int(n)] = (u['title'], [key(c['word']) for c in u['cards']])
            for c in u['cards']:
                k = key(c['word'])
                if k and c.get('root') and k not in etym: etym[k] = re.sub(r'\s+', ' ', str(c['root'])).strip()
                if pre == 'hot-unit' and k: hot_words.add(k)
                plain_syn.update(x.strip().lower() for x in re.split(r'\s*[,;]\s*', str(c.get('synonyms') or '')) if x.strip())
                if not k or k in info: continue
                en = re.sub(r'\s+', ' ', c.get('definition') or (c.get('lookup') or {}).get('english') or '').strip()
                if len(en) > 110: en = en[:107].rsplit(' ', 1)[0] + '…'
                zh = (c.get('chinese') or '').strip()
                info[k] = [en, zh, f'{page(n)}#w={c["word"]}']

# ---- roots: her 字根 sets ----
def variants(spec):
    out = []
    for part in re.split(r'[；;/]', spec):
        part = part.strip().lower()
        if part in ('sta', 'lec', 'reg', 'am', 'ag', 'mit'): out.append(part + '_'); continue   # too short/noisy to match by spelling
        m = re.match(r'^([a-z]+)\(([a-z]+)\)$', part)
        if m: out += [m.group(1), m.group(1) + m.group(2)]
        elif re.match(r'^[a-z]+$', part): out.append(part)
    return out

roots = []           # [label, zh, variants, members]
by_label = {}
for n in sorted(roots_cards):
    title, words = roots_cards[n]
    m = re.match(r'^字根\s+(.+?)(?:\s*\(\d/\d\))?：(.+)$', title)
    if not m: continue
    label, zh = m.group(1).strip(), m.group(2).strip()
    if label in by_label:
        by_label[label][3] += words; continue
    r = [label, zh, variants(label), list(words)]
    roots.append(r); by_label[label] = r

# extra spelling variants for her sets (their titles only name the main form)
MORE = {'act；ag': ['agen', 'agil', 'agit', 'act'], 'cap；capt': ['cept', 'ceiv', 'cip', 'ceit'], 'cede；ceed；cess': ['ced'],
        'cide': ['cis', 'cise'], 'tain': ['tinent', 'tenac', 'tenab', 'tenan', 'tinence'], 'sci；gnos': ['cogn', 'gno'],
        'tend；tens': ['tent'], 'sist；sta': ['stat', 'stan', 'stit', 'stin', 'stant', 'stab'], 'spec': ['spic', 'spect'], 'view；vis': ['vid', 'vise'],
        'locu；log；loqu': ['locut', 'logu', 'logy'], 'vert；vers': ['vort'], 'pel；puls': ['peal'], 'fer；lat': ['late'],
        'pose': ['pos', 'pon', 'pound'], 'plen；plete': ['plet', 'pli', 'ple'], 'duc；duct': ['duce'], 'fund；fus': ['fuse', 'found'],
        'sens；sent': ['senti'], 'secu；sequ；sue': ['sec', 'sue', 'suit'], 'rect；reg': ['regu', 'regul', 'regim', 'regal', 'regn', 'regent', 'reign'], 'grad；gress': ['gred', 'grade'],
        'miss；mit': ['mise', 'mitt', 'mit'], 'scrib；scrip': ['scribe', 'script'], 'tribut；tribute': ['tribu'], 'cur；curs': ['cours', 'curr', 'cur'],
        'vig；viv': ['vit', 'vivi'], 'voc；vok': ['vow'], 'quire': ['quisit', 'quest', 'quer', 'quir'], 'close；clude；clus': ['clud', 'clos', 'clois'],
        'press': [], 'pend': ['pens'], 'port': ['portun'], 'rupt': [], 'trude；truse': ['trud', 'trus' + 'ion', 'trusive'], 'tort': ['tors'],
        'sess；sid；': [], 'sess；sid': ['sed', 'sid', 'sess', 'sedent'], 'anim': ['animad'], 'aqua': ['aque', 'aqui'], 'habit': ['hibit'], 'lec(t)': ['lect'], 'am': ['amor', 'amic', 'amia', 'amat', 'amit', 'amab'],
        'grat': ['grati', 'grac', 'agree'], 'cert': ['cern', 'creet'], 'mut': ['mute'], 'fac(t)；fec(t)；fic(t)': ['feit', 'fice']}
for lab, extra in MORE.items():
    if lab in by_label: by_label[lab][2] += extra

# common SAT roots her 字根 sets don't have (label, 中文, variants)
EXTRA_ROOTS = [
    ('dict；dic', '說；言', ['dict', 'dic', 'dicat']), ('spir', '呼吸；精神', ['spir', 'spire']), ('mort', '死', ['mort']),
    ('fid', '信任；忠誠', ['fid', 'fide', 'fidel']), ('graph；gram', '寫；畫', ['graph', 'gram']), ('phil', '愛', ['phil', 'phile']),
    ('ven；vent', '來', ['vene', 'vent', 'venu', 'ven']), ('flu；flux', '流', ['flu', 'flux', 'fluen', 'fluous', 'fluid', 'flui']),
    ('flect；flex', '彎曲', ['flect', 'flex']), ('frag；fract', '破碎', ['frag', 'fract', 'fring']), ('jur；jus', '法律；發誓', ['jur', 'jus', 'judic', 'justi', 'juris', 'jury']),
    ('nat；nasc', '出生', ['nat', 'nasc', 'naiss']), ('nom；nomin', '名字', ['nomin', 'nomen', 'nym', 'onym']),
    ('pug；pugn', '打；戰鬥', ['pugn', 'pug']), ('solv；solu', '鬆開；解決', ['solv', 'solu']), ('string；strict', '拉緊', ['string', 'strict', 'strain', 'stric']),
    ('struct', '建造', ['struct', 'stru', 'stroy']), ('temp；tempor', '時間', ['tempor', 'tempo']), ('vinc；vict', '征服', ['vinc', 'vict']),
    ('volv；volu', '捲；轉', ['volv', 'volut', 'volu']), ('vol', '意願', ['volent', 'volit', 'volun']), ('dur', '持久；堅硬', ['dur']),
    ('equ', '相等', ['equ', 'equi']), ('fin', '結束；界限', ['fin', 'fini']), ('flam；flagr', '燃燒', ['flam', 'flagr']),
    ('luc；lum', '光', ['luc', 'lumin', 'lustr']), ('morph', '形狀', ['morph']), ('phob', '恐懼', ['phob']), ('plac', '取悅；平靜', ['plac']),
    ('plic；ply', '摺；重疊', ['plic', 'ply', 'plex', 'plica']), ('prim；prin', '第一', ['prim', 'prin']), ('punct；pung', '刺；點', ['punct', 'pung', 'punc']),
    ('rog', '要求；詢問', ['rog']), ('sign', '標記', ['sign']), ('simil；simul', '相似；同時', ['simil', 'simul', 'semble']),
    ('sum；sumpt', '拿；取', ['sume', 'sumpt']), ('magn', '大', ['magn']), ('anthrop', '人類', ['anthrop']), ('bio', '生命', ['bio']),
    ('cosm', '宇宙；秩序', ['cosm']), ('soph', '智慧', ['soph']), ('theo', '神', ['theo']), ('crat；cracy', '統治', ['crat', 'cracy']),
    ('demo', '人民', ['democ', 'demog', 'demag', 'demic']), ('corp', '身體', ['corp', 'corpor']), ('clin', '傾斜', ['clin', 'cline']),
    ('monit；monstr', '警告；顯示', ['monit', 'monish', 'monstr', 'monition']), ('pac', '和平', ['pacif', 'pax', 'peace']),
    ('prob；prove', '證明；測試', ['prob', 'prove']), ('sect', '切', ['sect']), ('manu；mani', '手', ['manu', 'manip', 'mani', 'mand']),
    ('val；vail', '價值；強壯', ['vail', 'valu', 'valid', 'valen', 'val']), ('terr', '土地', ['terra', 'terrest', 'terrain', 'territ']),
    ('loc', '地方', ['loc', 'locat', 'local']), ('cred', '相信', []), ('ten', '握住', []), ('gen', '生', ['genit', 'gener']),
    ('vid', '看', []), ('ver；veri', '真實', ['veri', 'verac', 'verit', 'verd']), ('path', '感覺', []), ('ped', '腳', []),
    ('cad', '落', []), ('nov', '新', ['nova']), ('mob', '動', []), ('cord', '心', ['courag']), ('pon', '放', []),
    ('lev', '舉起；輕', ['lev', 'leva', 'levi']), ('greg', '群', []), ('tang', '接觸', ['tang', 'ting', 'tig']),
    ('cid', '殺', []), ('scend', '爬', ['scend', 'scens']), ('tact', '接觸', []), ('cumb；cub', '躺', ['cumb', 'cub']),
    ('ced', '走', []), ('pet；pit', '追求；尋求', ['pet', 'petu', 'petit']), ('rid；ris', '笑', ['ridic', 'risib', 'deris', 'derid']),
    ('spers；spars', '散開', ['spers', 'spars']), ('sol', '單獨', ['solit', 'solil', 'sole']), ('jac；ject', '躺；丟', []),
    ('bene', '好', ['bene', 'benev', 'benig', 'benef']), ('mal；male', '壞', ['malic', 'malign', 'malad', 'malef', 'malev', 'malfe', 'malcon', 'maledic', 'malnu', 'malpr', 'malod']),
    ('ambul', '走', ['ambul']), ('belli', '戰爭', ['belli', 'bellum', 'rebel']), ('brev', '短', ['brev', 'bridg']), ('carn', '肉', ['carn']),
    ('civ', '公民', ['civi', 'civil']), ('clam；claim', '喊叫', ['clam', 'claim']), ('culp', '罪；過錯', ['culp']), ('dign；dain', '價值；尊嚴', ['dign', 'dain']),
    ('doc；doct', '教導', ['doct', 'docil', 'docum']), ('dom；domin', '家；統治', ['domin', 'domic', 'domest', 'domain']),
    ('err', '漫遊；錯誤', ['err', 'erra', 'erro', 'erri']), ('fall；fals', '欺騙；錯誤', ['fallac', 'fallib', 'fals']), ('fug', '逃', ['fug', 'fugit']),
    ('grav；griev', '重', ['grav', 'griev']), ('ign', '火', ['ignit', 'igne', 'ignis']), ('labor', '工作', ['labor']), ('laps', '滑落', ['laps']),
    ('liber；liver', '自由', ['liber', 'liver']), ('lingu', '語言；舌頭', ['lingu']), ('liter', '文字', ['liter']), ('mar', '海', ['marin', 'marit']),
    ('matr；mater', '母親', ['matr', 'mater']), ('medi', '中間', ['medi']), ('memor', '記憶', ['memor', 'memo', 'memen']), ('ment', '心智', ['ment']),
    ('merg；mers', '浸沒', ['merg', 'mers']), ('migr', '遷移', ['migr']), ('min；minu', '小', ['minu', 'mini', 'minim']),
    ('neg', '否定', ['negat', 'neglig', 'negl', 'abneg', 'reneg']), ('noc；nox', '傷害', ['noc', 'nox', 'noxi', 'nocu', 'nocen']),
    ('numer', '數字', ['numer']), ('oper', '工作', ['oper']), ('par', '相等', ['parit', 'compar', 'dispar', 'peer']),
    ('popul；publ', '人民', ['popul', 'public', 'publ']), ('potent', '力量', ['potent', 'poten']), ('sal；salv', '健康；安全', ['salu', 'salv']),
    ('sen', '老', ['senil', 'senior', 'senat', 'senesc']), ('serv', '服務；保存', ['serv']), ('son', '聲音', ['sonor', 'sonan', 'sonat', 'sonic']),
    ('therm', '熱', ['therm']), ('turb', '擾亂', ['turb']), ('umbr', '影子', ['umbr']), ('urb', '城市', ['urban', 'suburb', 'urbane']),
    ('vag', '漫遊', ['vag']), ('verb', '字詞', ['verb']), ('vor', '吃', ['vor', 'vorac', 'vour']), ('cand', '白；發光', ['cand']),
    ('clar', '清楚', ['clar']), ('crypt', '隱藏', ['crypt']), ('derm', '皮膚', ['derm']), ('dorm', '睡', ['dorm']), ('hydr', '水', ['hydr']),
    ('chrom', '顏色', ['chrom']), ('dyn；dynam', '力量', ['dynam', 'dynast']), ('nounce；nunci', '宣告', ['nounc', 'nunci']),
    ('flor', '花', ['flor', 'flourish']), ('frater', '兄弟', ['frater', 'fratr']), ('hum', '土地；謙卑', ['humil', 'humbl']),
    ('sangu', '血', ['sangu']), ('spher', '球', ['spher']), ('tox', '毒', ['tox']), ('vir', '毒', ['viru']), ('pyr', '火', ['pyr']),
    ('nihil', '無', ['nihil']),
    ('her；hes', '黏著', ['adhe', 'cohe', 'inhere', 'hesit', 'adhes', 'cohes']), ('ten', '', []),
]
for label, zh, vs in EXTRA_ROOTS:
    if not vs or label in by_label: continue
    r = [label, zh, vs, []]; roots.append(r); by_label[label] = r

# Families that are listed by hand (no spelling match): the spelling looks like another root, or the root is too short to match safely.
EXPLICIT_ROOTS = [
    ('cast', '投；擲', 'broadcast downcast forecast newscast outcast telecast typecast'.split()),
    ('pass', '步伐；通過', 'compass encompass bypass impassable impasse passable passé surpass surpassing trespass'.split() + ['en passant']),
    ('ped；paed', '兒童；教育', 'pedagogic pedagogue pedagogy pedant pedantic pedantry pediatrician pediatrics paediatrics pedodontist orthopaedics'.split()),
    ('fict；fig；feign', '塑造；捏造', 'fictitious fictious nonfiction feign feint unfeigned effigy figurative configure reconfigure transfigure transfiguration disfiguration'.split()),
    ('mitig', '溫和', 'mitigate mitigable immitigable unmitigated'.split()),
    ('stinct；stingu；stig', '刺；做記號', 'distinct indistinct distinguish distinguishable undistinguishable instinctive instinctively instigate stigma stigmata stigmatize destigmatize'.split()),
    ('fund；found', '底部；基礎', 'fundamentally profound unfounded well-founded'.split()),
    ('verd；vert', '綠', 'verdant verdure vert'.split()),
    ('divid；divis', '分開', 'devise divisive'.split()),
    ('fecund', '多產；肥沃', 'fecund fecundate fecundity'.split()),
    ('vacill', '搖擺', 'vacillate vacillating'.split()),
    ('probr', '恥辱', 'opprobrium opprobrious'.split()),
    ('bell；beau', '美', 'embellish embellishment beautify'.split() + ['beau monde', 'beau brummel']),
    ('med', '醫治', 'remedial remediate medication'.split()),
    ('medit', '思考', 'premeditated meditate'.split()),
    ('part', '部分；分開', 'compartment compartmentalization apartheid bipartisan impart impartial partake partial partiality particle partisan partition repartee tripartite'.split()),
]
for label, zh, members in EXPLICIT_ROOTS:
    r = [label, zh, [], []]; roots.append(r); by_label[label] = r
# word -> the root it really belongs to (an existing label)
FORCE = {'accidental': 'cad；cas；cid', 'coincide': 'cad；cas；cid', 'coincidence': 'cad；cas；cid', 'incidence': 'cad；cas；cid',
         'archipelago': 'arch', 'suppliant': 'plic；ply', 'comply': 'plen；plete', 'unprepossessing': 'sess；sid',
         'abstention': 'tain', 'retention': 'tain', 'contently': 'tain', 'cognate': 'nat；nasc', 'imprimatur': 'press',
         'proverb': 'verb', 'sectarian': 'secu；sequ；sue', 'attain': 'tang'}
for label, zh, members in EXPLICIT_ROOTS:
    for w in members: FORCE[w] = label

# Family label shown on the card, when her 字根 set title is narrower than the family (the set title itself is not changed).
LABELS = {'pend': ('pend；pens', '懸掛 → 秤重 → 付錢'), 'chron': ('chron', '時間'), 'cide': ('cide；cis', '殺；切'),
          'arch': ('arch', '統治；首要；古老'), 'cert': ('cert；cern', '確定；分辨'), 'habit': ('habit；hibit', '擁有；握住；居住'),
          'lec(t)': ('lec(t)', '選擇；收集；讀'), 'locu；log；loqu': ('locu；log；loqu', '說話；言語；-logy 學問'),
          'pass；path(y)': ('pass；path', '感覺；受苦；病'), 'rect；reg': ('rect；reg', '正；直；統治'),
          'vig；viv': ('vig；viv；vit', '生命；活力'), 'tain': ('tain；ten；tin', '握住'), 'cap；capt': ('cap；capt；cept', '抓取'),
          'sci；gnos': ('sci；gnos；cogn', '知道'), 'pose': ('pose；pon', '放置'), 'spec': ('spec；spic', '看'),
          'view；vis': ('view；vis；vid', '看'), 'nom；nomin': ('nom；nomin；onym', '名字'), 'luc；lum': ('luc；lum；lustr', '光'),
          'jur；jus': ('jur；jus；jud', '法律；發誓'), 'simil；simul': ('simil；simul；semble', '相似；同時'), 'sess；sid': ('sess；sid；sed', '坐'),
          'sist；sta': ('sist；sta；stit', '站立'), 'plic；ply': ('plic；ply；plex', '摺；重疊'), 'quire': ('quire；quest；quisit', '追求'), 'tang': ('tang；ting；tig', '接觸')}


ANCHOR3 = set('act gen voc cad ped nov mob viv vac bio dur fin equ luc nat err vag tox pyr'.split())
PREFIXES = sorted(set('''subter extra omni pur dia epi para cata ana apo meta ambi equi a ab abs ac ad af ag al an ap ar as at ante anti auto bene circum co col com con cor contra contro counter de di dif dis
e ef em en ex extra hyper hypo il im in ir inter intra intro mal mis ob oc of op out over per peri post pre pro re retro se
sub suc suf sug sup sus super sur syn sym tele trans un under uni bi tri multi omni pan eu dys poly mono homo hetero non'''.split()), key=len, reverse=True)

FIRST = 'in im un ir il dis non re pre mis over inter super co ad'.split()
SECOND = 'com con col cor de ex pre pro sub ad ap ac af as at ob op dis in im re trans per'.split()

# looks like a match, but is not (or the root is a different one)
STOP = set('''bridge bridged clam clammy clamp errand gravel gravy engrave deliberate deliberation deliberately liver livery
marital material materialize materialistic immaterial medicine medical medic medicate medication medicinal meditate meditation
mentor opera candy turban turbine vagina pyramid flour
cable chapter stable stabilize stability stabilise stablish stabbing stab
seven even evenly uneven avenge avenger veneer venerate venerable venal vengeance venom
present presently represent representative absent
capital capitol captain capsize capsule cape escape landscape handicap capitulate disciple discipline precipitate precipitous precipice
solicit solicitous solid solidarity solidify solace console consolation solemn obsolete obsolescent obsolescence solar
rival interval oval valley valet carnival
lock locket locust
finch finger fingers
mortar
ride ridge rider riddle rid
pet petal petty petrify petroleum petrol
mania manic maniac manifold
place placement replace replacement displace misplace
avid
pace pack package packet impact compact
problem problematic improve improvement province provincial provision provisional provoke provocative
equip equipment equine equestrian
magnet magnetic magnetism
luck lucky luckily lucrative lucre
column illusion illusory delusion elusive allusion allusive
pug
strut struggle
voluptuous
fluff fluffy fluke flunk flush flushed flutter flurry flub flute
fringe
spiral
dice
fidget fiddle
cumbersome encumber cube cub cubs cubism
tentative
stab stack staff stage stain stair stake stale stalk stall stamp star stare stark start startle starve sting stink stingy stint stanza
portion proportion portrait portray
degree green greed greedy greet
mute muted
querulous
sedan sedition seditious side sides beside sidewalk
invite invitation inviting inevitable evitable
expostulate
cling clinging clinch print printer printing
pediatric pediatrician vaccine vaccinate
'''.split())
# STOP removes spelling matches only; a word on one of her 字根 lists keeps that root.

def match(word):
    best = None
    for li, r in enumerate(roots):
        for v in r[2]:
            if len(v) < 3: continue
            for m in re.finditer(v, word):
                pre = word[:m.start()]
                # pre must be '' or 1–2 known prefixes
                ok = pre == '' or pre in PREFIXES or any(pre.startswith(p) and pre[len(p):] in SECOND for p in FIRST)
                if not ok: continue
                rest = word[m.end():]
                if len(v) == 3 and pre == '' and (v not in ANCHOR3 or len(rest) > 6): continue   # 3-letter roots need a prefix (in-fer, de-dic-ate)
                score = (len(v), -m.start())
                if best is None or score > best[0]: best = (score, li)
                break
    return None if best is None else best[1]

NOT_FAMILY = set('''comity eremite mite miserable miserliness miserly misery commiserate missle patrol pedigree displeasure supple exemplify
plexiform plexus portly portcullis portend portentously colporteur apostasy eponym eponymous impossible dispossess prepossess prepossessing
pound impound imponderable preponderance equestrienne quirk disregard regardless insurrection unregenerate secrecy secrete secretive
saturnalia saturnine insecure secular omnipresent representation scented aside besides biased bathysiderodromophobia considerable
consideration distaff installation installed painstaking prostate restaurateur stadium stairwit restore restive estate antagonist
protagonist octagon taint tenderfoot tribulation tribunal trustworthiness trustworthy untrustworthy eviscerate viscera visceral viscid
viscous visa vignette demotic irascibility irascible rescind rescission fustigate funereal obfuscate obfuscation subfuscous courteous
courteousness courtesan courtly courtship curse accuracy epicure epicurean epicureanism incurable procure pococurante curmudgeonly
forthright forthrightness forthwith fortuitous fortunate fortune misfortune grating greenhorn occidental academia acidic acidulate
acidulous arcadian castellated castellation castigation casuistry chasten chastisement decade caduceus cluster aficionado coalface
facade façade facet facetious efface deface genuflection insurgence insurgency insurgent resurgence indigence indigent apoplectic
lecherous delectable delectation caprice indecipherable decapitate recapitulate recapitulation capitulation recap reciprocal
reciprocate reciprocity abecedarian research
aquiver opaque deciding antagonism antagonistic antagonize bibliolater heliolater heliolatrous heliolatry idolatrous plutolatry
latent lateral latitude latitudinarian bilateral multilateral trilateral unilateral collateral feral inferior infernal inferno interfere
effervescence effervescent perfervid pandiculation syndicate philippic philistine hyperventilate ventilate vent ventral veneration
venereal venery revenge intravenous fragrant suffrage anathema anatomy reconnaissance strumpet struthious voluptuary reluctant
placard prim princox reprimand clink clinquant proboscis provenance manikin monomania monomaniac avalanche reproval leviathan
levigate biting entanglement extinguish undistinguishable tinge tingle perpetrate insolence insolent solecism solemnity scintillating
benighted comedienne gravelly graveolent aligned linguine materialism interment abdominal binoculars migraine
reverberate reverberating verboten undermine reminiscent curry enmity intersect desuetude disenthrall cogent regurgitate theoretical theory nonagenarian'''.split())
# 2026-12-04 字根解析 check: spelling (or her set) matched, but the word comes from a different root
NOT_FAMILY |= set('symposium proportionate stinginess tactic distain covert defuse adjust sophrosyne reverie encumbrance minion salve'.split()) | {'bon mot'}
assign = {}
for w, label in FORCE.items():
    if w in info: assign[w] = roots.index(by_label[label])
for li, r in enumerate(roots):
    for w in r[3]:
        if w in info and w not in assign and w not in NOT_FAMILY and any(v in w for v in r[2] if len(v) >= 3): assign[w] = li
for w in info:
    if w in assign or w in STOP or w in NOT_FAMILY or ' ' in w or '-' in w: continue
    li = match(w)
    if li is not None: assign[w] = li

fam = {}
for w, li in assign.items(): fam.setdefault(li, []).append(w)
keep = [li for li in range(len(roots)) if len(fam.get(li, [])) >= 2]
remap = {li: i for i, li in enumerate(keep)}
out = {'r': [list(LABELS.get(roots[li][0], (roots[li][0], roots[li][1]))) for li in keep],
       'w': {w: remap[li] for w, li in sorted(assign.items()) if li in remap},
       'd': {w: info[w] for w in sorted(assign) if assign[w] in remap}}

# ---- 字根解析 notes: "word[, word…] | 解析" per line, # = comment ----
notes = {}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'notes', '*.txt'))):
    for ln, line in enumerate(open(f, encoding='utf-8'), 1):
        line = line.strip()
        if not line or line.startswith('#'): continue
        if ' | ' not in line: sys.exit(f'{f}:{ln}: no " | " in: {line}')
        ws, note = line.split(' | ', 1)
        for w in ws.split(','):
            w = w.strip().lower()
            if w in notes: sys.exit(f'{f}:{ln}: second note for {w}')
            notes[w] = note.strip()
# ---- tooltip words: every word that can show as a chip on a card — SAT 同義字 / 反義字 (sat-relations.js), Hot Words lesson
#      groups, and plain "Synonyms:" that have a card. t = [english, 中文] for the ones outside a family (family words are in d).
_t = open(f'{ROOT}/sat-relations.js', encoding='utf-8').read()
_rel = dec.raw_decode(_t, _t.index('{', _t.index('SAT_REL')))[0]
rel_words = {x for v in _rel.values() for lst in v for x in lst}
tipw = sorted(w for w in (rel_words | hot_words | plain_syn) if w in info and w not in out['w'])
out['t'] = {w: info[w][:2] for w in tipw}
out['n'] = {w: notes[w] for w in sorted(info) if w in notes}   # every card with a note (family word, chip word, or a card that shows only its own note)
out['e'] = {w: etym[w] for w in tipw if w not in notes and etym.get(w)}   # English 字源 shown until the word gets a 解析
unused = sorted(w for w in notes if w not in info)
tip_missing = [w for w in tipw if w not in notes]
missing = sorted(w for w in out['w'] if w not in notes)
ver = sys.argv[1] if len(sys.argv) > 1 else 'dev'
js = ('// Auto-generated by tools/root-family/build.py — word families by root (do not edit by hand)\n'
      f'window.ROOT_FAM = {json.dumps(out, ensure_ascii=False, separators=(",", ":"))};\n')
open(f'{ROOT}/root-family.js', 'w', encoding='utf-8').write(js)
sizes = sorted(((len(fam[li]), roots[li][0]) for li in keep), reverse=True)
print(f'{len(info)} words, {len(out["w"])} in families, {len(keep)} roots, {len(js)//1024} KB; biggest: {sizes[:8]}')
print(f'字根解析: {sum(1 for w in out["w"] if w in notes)} of {len(out["w"])} family words have a note; {len(missing)} without (root meaning = word meaning); {len(unused)} notes for words that have no card'); print(f'all cards: {len(out["n"])} of {len(info)} have a note')
print(f'chip words outside a family: {len(tipw)}; with 解析 {len(tipw) - len(tip_missing)}; without {len(tip_missing)} ({len(out["e"])} fall back to the English 字源)')
if unused: print('  notes not used:', ' | '.join(unused))
if '--tip-missing' in sys.argv:
    json.dump([[w, info[w][1], etym.get(w, ''), w in rel_words, w in hot_words] for w in tip_missing], open('/tmp/tip_missing.json', 'w'), ensure_ascii=False)
if '--missing' in sys.argv:
    by = {}
    for w in missing: by.setdefault(out['r'][out['w'][w]][0], []).append(f"{w}={info[w][1][:10]}")
    for lab, ws in by.items(): print('  ', lab, ':', ' | '.join(ws))
if '--dump' in sys.argv:
    for li in keep: print(roots[li][0], '|', ' '.join(sorted(fam[li])))
if '--rest' in sys.argv:   # cards that still have no note: [word, 中文, English 字源, page]
    json.dump([[w, info[w][1], etym.get(w, ''), info[w][2]] for w in sorted(info) if w not in notes],
              open('/tmp/rest.json', 'w'), ensure_ascii=False)
