import json, sys
d = json.load(open(sys.argv[1]))
act = {'a': 'NO ACTION', 'r': 'RESTRICT', 'c': 'CASCADE', 'n': 'SET NULL', 'd': 'SET DEFAULT'}
kind = {'p': 'PRIMARY KEY', 'f': 'FOREIGN KEY', 'u': 'UNIQUE', 'c': 'CHECK', 'x': 'EXCLUDE'}
out = []
for t in d['tables']:
    cons = t['constraints']
    pk = next((c['columns'] for c in cons if c['type'] == 'p'), [])
    uniques = [c['columns'] for c in cons if c['type'] == 'u'] + [
        None for i in t['indexes'] if i['unique'] and not i['primary']]
    uidx = []
    for i in t['indexes']:
        if i['unique'] and not i['primary'] and ' WHERE ' not in i['def']:
            cols = i['def'].split('(', 1)[1].rsplit(')', 1)[0]
            uidx.append([c.strip() for c in cols.split(',')])
    fks = [{
        'name': c['name'], 'columns': c['columns'],
        'refTable': (c['refSchema'] + '.' if c['refSchema'] != 'public' else '') + c['refTable'],
        'refColumns': c['refColumns'], 'onDelete': act[c['onDelete']], 'onUpdate': act[c['onUpdate']],
    } for c in cons if c['type'] == 'f']
    out.append({
        'name': t['name'],
        'rls': t['rls'],
        'pk': pk,
        'uniques': [list(u) for u in dict.fromkeys(tuple(x) for x in [c['columns'] for c in cons if c['type'] == 'u'] + uidx)],
        'columns': [{k: v for k, v in c.items() if v is not None} for c in t['columns']],
        'foreignKeys': fks,
        'checks': [{'name': c['name'], 'def': c['def']} for c in cons if c['type'] in ('c', 'x')],
        'indexes': [{'name': i['name'], 'unique': i['unique'], 'def': i['def'].replace('public.', '').split(' USING btree ')[-1] if 'btree' in i['def'] else i['def']} for i in t['indexes']],
        'policies': [{'name': p['name'], 'cmd': p['cmd'], 'using': p['using'], 'check': p['check']} for p in t['policies']],
        'triggers': [tr['name'] for tr in t['triggers']],
        'catalog': t['catalog'],
    })
out.append({'name': 'auth.users', 'rls': False, 'pk': ['id'], 'uniques': [], 'external': True,
  'columns': [{'name': 'id', 'type': 'uuid', 'nullable': False}, {'name': 'email', 'type': 'text', 'nullable': True},
              {'name': 'phone', 'type': 'text', 'nullable': True}, {'name': 'raw_user_meta_data', 'type': 'jsonb', 'nullable': True}],
  'foreignKeys': [], 'checks': [], 'indexes': [], 'policies': [], 'triggers': ['on_auth_user_created'], 'catalog': None})
json.dump({'tables': out, 'functions': d['functions'], 'areas': sorted(d['areas'], key=lambda a: a['sort']), 'roleDefaults': d['roleDefaults']}, open(sys.argv[2], 'w'), indent=0)
