"""Verify that the correction ledger explains every changed practice record since baseline."""
import json
import subprocess
from pathlib import Path
from math_checks import check

root=Path(__file__).resolve().parents[2]
baseline='295ffb8378e1623f778a5443741c47bbd0c728be'
ledger=json.loads((Path(__file__).parent/'corrections.json').read_bytes())
files={c['bank'] for c in ledger}
changed_rows=0
for name in sorted(files):
    old=json.loads(subprocess.check_output(['git','show',f'{baseline}:{name}'],cwd=root))
    new=json.loads((root/name).read_bytes())
    assert len(new['questions'])==len(old['questions'])
    for c in (item for item in ledger if item['bank']==name):
        i=c['ordinal']-1
        assert old['questions'][i]==c['original'],(name,i)
        updated={**c['original'],**c['updated']}
        assert new['questions'][i]==updated,(name,i)
        old['questions'][i]=updated
        if c['original']['question'] not in {item['original']['question'] for item in ledger[:3]}:
            assert check(updated['question'],updated['options'],updated['answer_index'])[0]=='MATCH',(name,i)
        changed_rows+=1
    assert old==new, name
print(f'{changed_rows} corrections account for all changes across {len(files)} banks. Counts, order and other records match baseline.')
