"""Merge draft Spanish/Haitian Creole passages (tools/*_es_ht.py) into concepts/registry.json.
Each file defines T = {registry path: (es, ht)}. Thousands groups get a narrow no-break space.
Run from the repository root: python3 tools/merge_translations.py"""
import json, re, glob, importlib.util
R = json.load(open('concepts/registry.json')); C = {c['id']: c for c in R['concepts']}
def get(path):
    cid, rest = path.split('.', 1); o = C[cid]
    for part in re.findall(r'[^.\[\]]+|\[\d+\]', rest): o = o[int(part[1:-1])] if part.startswith('[') else o[part]
    return o
nb = lambda s: re.sub(r'(\d) (\d{3})\b', '\\1\u202f\\2', s) if isinstance(s, str) else [nb(x) for x in s]
done, concepts = 0, set()
for f in sorted(glob.glob('tools/*_es_ht.py')):
    spec = importlib.util.spec_from_file_location('t', f); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    for path, (es, ht) in m.T.items():
        o = get(path); assert 'en' in o, path
        if isinstance(o['en'], list): assert len(es) == len(ht) == len(o['en']), path
        o['es'], o['ht'] = nb(es), nb(ht); done += 1; concepts.add(path.split('.')[0])
ids = [c['id'] for c in R['concepts'] if c['id'] in concepts]
for l in ('es', 'ht'):
    R['translationStatus'][l]['fullConcepts'] = ids
    R['translationStatus'][l]['coverage'] = f'interface; concept titles and definitions; full lessons, investigations and quizzes for {len(ids)} concepts'
json.dump(R, open('concepts/registry.json', 'w'), ensure_ascii=False, indent=1)
print(f'merged {done} passages for {len(ids)} concepts')
