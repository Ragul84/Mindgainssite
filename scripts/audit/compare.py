"""Recompute baseline arithmetic and diagnostic deltas from the correction preimages."""
import csv
import json
from collections import Counter
from pathlib import Path
from math_checks import check

out=Path(__file__).resolve().parent
current=json.loads((out/'summary.json').read_bytes())
corrections=json.loads((out/'corrections.json').read_bytes())
math_delta=Counter()
for c in corrections:
    for version,record in [('before',c['original']),('after',{**c['original'],**c['updated']})]:
        result=check(record['question'],record['options'],record['answer_index'])
        if result: math_delta[version+'_'+result[0].lower()]+=1
with (out/'SEO_AUDIT.csv').open(encoding='utf8',newline='') as src:
    seo=list(csv.DictReader(src))
post=current['coverage']
with (out/'CONFLICTING_KEYS.csv').open(encoding='utf8',newline='') as src:
    conflicts=list(csv.DictReader(src))
metrics={
 'held_groups':len({r['Normalized group'] for r in conflicts}),
 'held_practice_occurrences':len(conflicts),
 'baseline_commit':'295ffb8378e1623f778a5443741c47bbd0c728be',
 'audited_record_occurrences':sum(post[k] for k in ('practice_rows','pyq_rows','rank_mock_rows')),
 'corrected_rows':len(corrections),
 'corrected_banks':len({c['bank'] for c in corrections}),
 'math_checks':{
    'before_matches':post['math_match']-math_delta['after_match']+math_delta['before_match'],
    'before_mismatches':post.get('math_mismatch',0)-math_delta['after_mismatch']+math_delta['before_mismatch'],
    'after_matches':post['math_match'],'after_mismatches':post.get('math_mismatch',0)},
 'seo_rows_with_diagnostics':sum(bool(r['Severity']) for r in seo),
 'schema_syntax_errors':sum('Invalid JSON-LD' in r['Issues'] for r in seo),
 'listed_without_incoming_anchor':sum('No incoming static anchor' in r['Issues'] for r in seo),
 'remaining_duplicate_title_flags':sum('Repeated title' in r['Issues'] for r in seo),
 'non_static_sitemap_entries':[r['URL'] for r in seo if r['Resolution status']=='runtime route'],
}
(out/'comparison.json').write_text(json.dumps(metrics,indent=2)+'\n')
