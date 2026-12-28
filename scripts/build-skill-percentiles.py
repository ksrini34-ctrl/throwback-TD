"""Rebuild the independent attribute evidence from nflverse seasonal CSVs
(2024-2026). Usage: python scripts/build-skill-percentiles.py path/to/csvdir
Each value is [within-role percentile, evidence weight, estimated sample].
Neither overall game ratings nor proprietary scouting grades are imported.
"""
import csv, json, sys, pathlib, collections, bisect, math
base=pathlib.Path(__file__).resolve().parents[1]
dataset=json.loads((base/'js/nfl250-data.js').read_text().split('=',1)[1].rstrip(';\n '))
folder=pathlib.Path(sys.argv[1])
def num(row,k):
    try:
        v=float(row.get(k,''))
        return v if math.isfinite(v) else 0
    except (TypeError,ValueError): return 0
def role(p):
    return {'FB':'RB','DE':'EDGE','OLB':'EDGE','DT':'IDL','NT':'IDL','DL':'IDL','ILB':'LB','MLB':'LB','DB':'CB','SAF':'S','FS':'S','SS':'S','G':'IOL','C':'IOL','OL':'IOL'}.get(p,p)
def metrics(r):
    f=lambda k:num(r,k)
    g=f('games'); a=f('attempts'); dr=a+f('sacks_suffered'); ca=f('carries'); t=f('targets'); rec=f('receptions'); fg=f('fg_att')
    # Each metric: value, opportunities, qualification cutoff, maximum blend.
    out={}
    def score(key,value,n,cut,weight):
        if n>=max(2,cut*.12):out[key]=(value,n,cut,weight)
    def rate(key,numerator,n,cut,weight):
        if n:score(key,numerator/n,n,cut,weight)
    p=role(r['position'])
    if p=='QB':
        if a:
            score('acc',f('passing_cpoe')+.16*(100*f('completions')/a-65),a,150,.80)
            if dr:score('poi',f('passing_epa')/dr-1.65*f('passing_interceptions')/a-.65*f('sacks_suffered')/dr,dr,150,.72)
    if p=='RB':
        if ca:score('pow',.61*f('rushing_yards')/ca+2.1*f('rushing_first_downs')/ca+.45*f('rushing_epa')/ca,ca,50,.50)
        if t:score('hnd',f('receptions')/t+.16*f('receiving_epa')/t,t,18,.65)
    if p in ('WR','TE'):
        if t:
            score('hnd',rec/t+.12*f('receiving_epa')/t-.8*f('receiving_fumbles')/max(rec,1),t,35,.73)
            score('rte',.55*f('receiving_yards')/t+.85*f('receiving_first_downs')/t+.85*f('receiving_epa')/t+.22*t/max(g,1),t,35,.65)
    if p in ('EDGE','IDL','LB','CB','S'):
        if g:
            rate('tkl',f('def_tackles_solo')+.5*f('def_tackles_with_assist')+.45*f('def_tackle_assists'),g,7,.48)
            if p in ('EDGE','IDL','LB'):
                rate('prs',f('def_sacks')+f('def_qb_hits')*.42,g,7,.68 if p!='LB' else .45)
                rate('run',f('def_tackles_for_loss')*1.5+f('def_tackles_solo')*.35+f('def_tackle_assists')*.20,g,7,.60)
            if p in ('CB','S','LB'):
                rate('cov',f('def_pass_defended')+.65*f('def_interceptions'),g,7,.36)
                if p in ('CB','S'):rate('hnd',f('def_interceptions')+.12*f('def_pass_defended'),g,7,.53)
    if p=='K':
        if fg:score('kac',(f('fg_made')+f('pat_made')*.18)/(fg+f('pat_att')*.18),fg,15,.78)
        if fg:score('leg',f('fg_long')+.3*f('fg_made_50_59')+.6*f('fg_made_60_'),fg,15,.46)
    return p,out
history=collections.defaultdict(lambda:collections.defaultdict(list))
for year,year_weight in [(2024,.18),(2025,.32),(2026,.50)]:
    rows=list(csv.DictReader(open(folder/f'stats-{year}.csv')))
    data=[(r, *metrics(r)) for r in rows if r['player_id']]
    pools=collections.defaultdict(list)
    for r,p,m in data:
        for k,(v,n,cut,w) in m.items():
            if n>=cut:pools[p,k].append(v)
    for x in pools.values():x.sort()
    for r,p,m in data:
        for k,(v,n,cut,w) in m.items():
            vals=pools[p,k]
            if len(vals)<8:continue
            pct=(bisect.bisect_left(vals,v)+bisect.bisect_right(vals,v))/(2*len(vals))
            confidence=min(1,n/cut)
            history[r['player_id']][k].append((pct,year_weight*confidence,w,year,confidence))
out={}
for i,b in enumerate(dataset['players']):
    evidence={}
    for k,rs in history[b.get('id')].items():
        weight=sum(r[1] for r in rs)
        if not weight:continue
        pct=sum(r[0]*r[1] for r in rs)/weight
        # No snaps/targets beyond this public dataset: strong shrinkage for a partial season,
        # and a further confidence discount if the latest evidence predates 2026.
        latest=max(r[3] for r in rs); strength=min(1, weight/.5)*max(r[2] for r in rs)*(1 if latest==2026 else .8 if latest==2025 else .55)
        evidence[k]=[round(pct*100,1),round(strength,3),latest]
    if evidence:out[str(i)]=evidence
(base/'js/nfl252-data.js').write_text('const NFL252_SKILLS='+json.dumps(out,separators=(',',':'))+';\n')
print('independent player evidence',len(out),'individual skill comparisons',sum(map(len,out.values())))
