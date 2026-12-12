"""Merge draft Spanish/Haitian Creole passages (tools/*_es_ht.py) into concepts/registry.json.
Each file defines T = {registry path: (es, ht)}. Thousands groups get a narrow no-break space.
Run from the repository root: python3 tools/merge_translations.py"""
import json, re, glob, importlib.util
R = json.load(open('concepts/registry.json')); C = {c['id']: c for c in R['concepts']}
def get(path):
    if path.startswith('timeline['): o = R; rest = path
    else: cid, rest = path.split('.', 1); o = C[cid]
    for part in re.findall(r'[^.\[\]]+|\[\d+\]', rest): o = o[int(part[1:-1])] if part.startswith('[') else o[part]
    return o
nb = lambda s: re.sub(r'(\d) (\d{3})\b', '\\1\u202f\\2', s) if isinstance(s, str) else [nb(x) for x in s]
nb4 = lambda s: re.sub(r'(?<![\d\u202f])(\d)\u202f(\d{3})(?![\d\u202f])', '\\1\\2', s) if isinstance(s, str) else [nb4(x) for x in s]
_nb = nb
nb = lambda s: nb4(_nb(s))
done, concepts = 0, set()
for f in sorted(x for x in glob.glob('tools/*_es_ht.py') if not x.endswith(('eq_es_ht.py', 'labels_es_ht.py', 'reflect_es_ht.py'))):
    spec = importlib.util.spec_from_file_location('t', f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    for path, (es, ht) in m.T.items():
        o = get(path); assert 'en' in o, path
        if isinstance(o['en'], list): assert len(es) == len(ht) == len(o['en']), path
        o['es'], o['ht'] = nb(es), nb(ht); done += 1; concepts.add(path.split('.')[0]) if not path.startswith('timeline[') else None
# Equation panels (tools/eq_es_ht.py): symbol names, result name, worked example, assumptions, derivation; Kreyol titles.
spec = importlib.util.spec_from_file_location('eq', 'tools/eq_es_ht.py'); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
E = {e['id']: e for e in R['equations']}; assert set(m.EQ) == set(E), set(E) ^ set(m.EQ)
def put(o, es, ht):
    if isinstance(o['en'], list): assert len(es) == len(ht) == len(o['en'])
    o['es'], o['ht'] = nb(es), nb(ht)
for i, t in m.EQ.items():
    e = E[i]; e['title']['ht'] = t['title']; assert set(t['sym']) == set(e['symbols']), i
    for k, v in t['sym'].items(): put(e['symbols'][k]['name'], *v)
    put(e['output']['name'], *t['out']); put(e['example']['label'], *t['ex']); put(e['assumptions'], *t['as']); put(e['derivation'], *t['dv']); done += 1
# Short labels (tools/labels_es_ht.py): Kreyol simulation links, aliases, evidence badges, link types.
spec = importlib.util.spec_from_file_location('lb', 'tools/labels_es_ht.py'); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
for cid, labels in m.SIM_HT.items():
    sims = C[cid]['simulations']; assert len(labels) == len(sims), cid
    for x, l in zip(sims, labels): x['label']['ht'] = l
for cid, fix in m.SIM_ES_FIX.items():
    for i, l in fix.items(): C[cid]['simulations'][i]['label']['es'] = l
assert all(c.get('simulations') is None or all('ht' in x['label'] for x in c['simulations']) for c in R['concepts'])
for cid, al in m.ALIASES_HT.items(): C[cid].setdefault('aliases', {})['ht'] = al
for cid, al in m.ALIASES_ES_ADD.items(): C[cid].setdefault('aliases', {})['es'] = al
assert set(m.ALIASES_HT) | {'acceleration', 'weight', 'hydrostatic-pressure'} >= set(C), set(C) - set(m.ALIASES_HT)
for k, (ht, des, dht) in m.EVID.items():
    e = R['evidenceClasses'][k]; e['ht'] = ht; e['desc']['es'] = des; e['desc']['ht'] = dht
assert set(m.EVID) == set(R['evidenceClasses'])
for k, ht in m.EDGE_HT.items(): R['edgeTypes'][k]['ht'] = ht
assert set(m.EDGE_HT) == set(R['edgeTypes'])
ids = [c['id'] for c in R['concepts'] if c['id'] in concepts]
for l in ('es', 'ht'):
    R['translationStatus'][l]['fullConcepts'] = ids
    R['translationStatus'][l]['coverage'] = f'interface; concept titles and definitions; full lessons, investigations and quizzes for {len(ids)} concepts'
json.dump(R, open('concepts/registry.json', 'w'), ensure_ascii=False, indent=1)
print(f'merged {done} passages for {len(ids)} concepts')
