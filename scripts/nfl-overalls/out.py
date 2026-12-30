# Players on season-ending reserve lists who are not in the game's snapshot -> js/nfl-out-data.js. Refs start at 2700 and never change.
import pandas as pd,json,re,sys,os
D='/tmp/nfl/';J='/home/claude/throwback-td/js/'
keys=json.loads(re.search(r'"keys":(\[[^\]]*\])',open(J+'nfl250-data.js').read())[1])
r=pd.read_csv(D+'roster_weekly_2026.csv',low_memory=False).sort_values('week')
l=r.drop_duplicates('gsis_id',keep='last').set_index('gsis_id'); wk=r.week.max()
have={b['id'] for b in json.load(open(D+'bios0.json'))}
pl=pd.read_csv(D+'players.csv',low_memory=False).dropna(subset=['gsis_id']).drop_duplicates('gsis_id').set_index('gsis_id')
c=pd.read_csv(D+'historical_contracts.csv.gz',low_memory=False).dropna(subset=['gsis_id']).sort_values('year_signed').drop_duplicates('gsis_id',keep='last').set_index('gsis_id')
inj=pd.read_csv(D+'injuries_2026.csv',low_memory=False).sort_values('week')
inj=inj[inj.report_primary_injury.notna()|inj.practice_primary_injury.notna()].drop_duplicates('gsis_id',keep='last').set_index('gsis_id')
dc=pd.read_csv(D+'depth_charts_2026.csv',low_memory=False,usecols=['dt','gsis_id','pos_abb','pos_grp','pos_rank']);dc=dc[~dc.pos_grp.str.contains('Special',na=False)].sort_values(['dt','pos_rank'],ascending=[True,False]).drop_duplicates('gsis_id',keep='last').set_index('gsis_id')
sn=pd.concat([pd.read_csv(D+f'snap_counts_{y}.csv',low_memory=False) for y in (2025,2026)]);sn=sn[sn.game_type=='REG'];sn['p']=sn[['offense_pct','defense_pct']].max(axis=1)
sn=sn.groupby('pfr_player_id').p.mean()
st={}
for y in (2024,2025,2026): st[y]=pd.read_csv(D+f'stats_player_reg_{y}.csv',low_memory=False).set_index('player_id')
P={'QB':'QB','HB':'RB','FB':'FB','WR':'WR','TE':'TE','T':'LT','G':'LG','C':'C','ED':'LOLB','DI':'RDT','LB':'MLB','CB':'RCB','S':'FS','K':'K'}
out=[];n=2700;cols=['TEAM']
for i,x in l[(l.week>=wk-1)&(l.status=='RES')&l.status_description_abbr.isin(['R01','R04','R05','R48'])].sort_index().iterrows():
    if i in have or i not in pl.index: continue
    q=pl.loc[i];pos=P.get(q.get('pff_position'))
    d=dc.loc[i].pos_abb if i in dc.index else ''
    if not pos: pos={'WR':'WR','TE':'TE','QB':'QB','RB':'RB','PK':'K','K':'K','CB':'RCB','NB':'RCB','LCB':'RCB','RCB':'RCB','FS':'FS','SS':'SS','LT':'LT','RT':'RT','LG':'LG','RG':'RG','C':'C','LDT':'RDT','RDT':'RDT','NT':'RDT','MLB':'MLB','LILB':'MLB','RILB':'MLB'}.get(d) or {'DE':'LOLB','DT':'RDT','OLB':'LOLB','T':'LT','OT':'LT','G':'LG','OG':'LG','SAF':'FS','ILB':'MLB','LB':'MLB','K':'K'}.get(q.position) or {'QB':'QB','RB':'RB','WR':'WR','TE':'TE','DB':'RCB'}.get(x.position)
    if d in('LT','RT') and pos=='LT' or d in('LG','RG','C') and pos in('LG','C') or d in('FS','SS') and pos=='FS': pos=d
    if d=='FB' : pos='FB'
    if not pos: print('no pos',x.full_name,q.position,d); continue
    k=c.loc[i] if i in c.index else None
    dr=q.draft_year; yy=int(dr) if dr==dr else int(x.entry_year)%10000
    draft=f"{yy%100:02d} {int(q.draft_round):02d} {int(q.draft_pick):03d}" if q.draft_pick==q.draft_pick else f"{yy%100:02d} CFA"
    seas=[]
    for y in st:
        if i in st[y].index:
            s=st[y].loc[i]; s=s.iloc[0] if isinstance(s,pd.DataFrame) else s
            tm=s.get('recent_team',x.team); seas.append([y,tm]+[round(float(s[z]),1) if z in s.index and s[z]==s[z] else 0 for z in keys])
    seas=[[int(v) if isinstance(v,float) and v==int(v) else v for v in a] for a in seas]
    h=int(x.height) if x.height==x.height else 74; dob=x.birth_date; age=2026-int(dob[:4])-(dob[5:]>'12-28')
    why=''
    if i in inj.index:
        why=inj.loc[i].report_primary_injury if inj.loc[i].report_primary_injury==inj.loc[i].report_primary_injury else inj.loc[i].practice_primary_injury
        if 'Not injury' in why: why=''
    played=sorted(r[(r.gsis_id==i)&(r.status=='ACT')].week.unique())
    team={'LA':'LAR'}.get(x.team,x.team)
    ln=q.last_name; fn=x.full_name
    out.append(dict(bio=dict(i=n,team=team,num=int(x.jersey_number) if x.jersey_number==x.jersey_number else 0,name=fn,pos=pos,dob=f"{dob[5:7]}/{dob[8:]}/{dob[:4]}",age=age,ht=f"{h//12}' {h%12:02d}\"",wt=int(x.weight),college=x.college if x.college==x.college else '',original='' if x.draft_club!=x.draft_club else x.draft_club,draft=draft,exp='R' if x.years_exp==0 else str(int(x.years_exp)),section='Reserves'),
      meta=dict(id=i,name=fn,dob=dob,head=x.headshot_url if x.headshot_url==x.headshot_url else '',seasons=seas),
      con=[int(round(k.apy*1e6)),int(min(2031,k.year_signed+k.years-1))] if k is not None and k.apy==k.apy and k.year_signed==k.year_signed else None, inj=str(why).lower(), wks=len(played), snap=round(float(sn.get(q.pfr_id,0)),2)));n+=1
keep=None
if os.path.exists(D+'keep.json') and len(sys.argv)>1: keep=set(json.load(open(D+'keep.json')))
rows=[o for o in out if keep is None or o['bio']['i'] in keep]
print(len(out),len(rows))
json.dump(out,open(D+'out.json','w'))
slim=[{k:v for k,v in o.items() if k not in('wks','snap')} for o in rows]
open(J+'nfl-out-data.js','w').write("""// Real players who are out for the rest of 2026: on injured reserve or another season-ending list on December 28, 2026, and good enough to matter.
// Made by scripts/nfl-overalls/out.py from nflverse rosters, stats, injuries and contracts. con is salary a year and the last year of the deal.
const NFL_OUT = """+json.dumps(slim,separators=(',',':'),ensure_ascii=False)+""";
for (const x of NFL_OUT) NFL2026.bios[x.bio.i] = x.bio;
""")
