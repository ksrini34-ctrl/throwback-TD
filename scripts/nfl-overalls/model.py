import pandas as pd,numpy as np,json,re,sys
D='/tmp/nfl/'
b=pd.DataFrame(json.load(open(D+'bios.json')))
b['g']=np.where(b.pos=='DL',b.spot.fillna('IDL'),np.where(b.pos=='DB',b.spot.fillna('CB'),b.pos))
b.loc[(b.pos=='RB')&(b.cp=='FB'),'g']='FB'
pl=pd.read_csv(D+'players.csv',usecols=['gsis_id','pfr_id','draft_year','draft_pick'],low_memory=False).dropna(subset=['gsis_id']).drop_duplicates('gsis_id')
b=b.merge(pl,left_on='id',right_on='gsis_id',how='left')
W={2026:.5,2025:.32,2024:.18}
st={y:pd.read_csv(D+f'stats_player_reg_{y}.csv',low_memory=False).set_index('player_id') for y in W}
adv={k:pd.read_csv(D+f'advstats_season_{k}.csv',low_memory=False) for k in ['def','rush','rec','pass']}
adv={k:{y:v[v.season==y].drop_duplicates('pfr_id').set_index('pfr_id') for y in W} for k,v in adv.items()}
sn=[]
for y in (2025,2026):
    s=pd.read_csv(D+f'snap_counts_{y}.csv',low_memory=False);s=s[s.game_type=='REG'];s['pct']=s[['offense_pct','defense_pct']].max(axis=1)
    sn.append(s.groupby('pfr_player_id').pct.agg(['mean','count']).rename(columns={'mean':f'sn{y}','count':f'gp{y}'}))
b=b.join(sn[0],on='pfr_id').join(sn[1],on='pfr_id')
c=pd.read_csv(D+'historical_contracts.csv.gz',low_memory=False);c=c.dropna(subset=['gsis_id']).sort_values('year_signed').drop_duplicates('gsis_id',keep='last').set_index('gsis_id')
b=b.join(c[['apy_cap_pct','year_signed']],on='id')
def n(r,k): 
    v=r.get(k,0) if r is not None else 0
    try: v=float(v)
    except: return 0
    return 0 if v!=v else v
def prod(r):
    tot=w=0
    for y,wy in W.items():
        s=st[y].loc[r.id] if r.id in st[y].index else None
        if s is None: continue
        if isinstance(s,pd.DataFrame): s=s.iloc[0]
        gm=n(s,'games'); 
        if gm<1: continue
        A={k:(adv[k][y].loc[r.pfr_id] if r.pfr_id in adv[k][y].index else None) for k in adv}
        g=r.g
        if g=='QB':
            db=n(s,'attempts')+n(s,'sacks_suffered')
            if db<60: continue
            e=(n(s,'passing_epa')+n(s,'rushing_epa'))/db; v=e*18+n(s,'passing_cpoe')*.12+(n(s,'passing_yards')/gm-220)*.012+(n(s,'passing_tds')-n(s,'passing_interceptions')*1.1)/gm*.9+n(s,'rushing_yards')/gm*.02; x=min(1,db/300)
        elif g in('RB','FB'):
            c_=n(s,'carries'); rd=A['rush']
            v=n(s,'rushing_yards')/gm*.035+n(s,'receiving_yards')/gm*.03+(n(s,'rushing_yards')/max(c_,20)-4.2)*.9*min(1,c_/120)+(n(s,'rushing_tds')+n(s,'receiving_tds'))/gm*1.2+n(rd,'brk_tkl')/gm*.35; x=min(1,gm/9)
        elif g in('WR','TE'):
            t=n(s,'targets');ry=n(s,'receiving_yards')
            v=ry/gm*(.045 if g=='WR' else .055)+n(s,'receiving_epa')/gm*.35+n(s,'target_share')*6+(ry/max(t,15)-7.8)*.25*min(1,t/60)+n(s,'receiving_tds')/gm*1; x=min(1,gm/9)
        elif g in('EDGE','IDL'):
            d=A['def']; v=n(s,'def_sacks')/gm*3+n(s,'def_qb_hits')/gm*1.1+n(d,'prss')/gm*.9+n(s,'def_tackles_for_loss')/gm*1.2+(n(s,'def_tackles_solo')+.5*n(s,'def_tackle_assists'))/gm*(.12 if g=='EDGE' else .28)+n(s,'def_fumbles_forced')/gm*1.5; x=min(1,gm/9)
        elif g=='LB':
            d=A['def']; v=(n(s,'def_tackles_solo')+.5*n(s,'def_tackle_assists')+n(s,'def_tackles_with_assist')*.5)/gm*.28+n(s,'def_tackles_for_loss')/gm*1.2+n(s,'def_sacks')/gm*1.5+n(s,'def_pass_defended')/gm*1.5+n(s,'def_interceptions')/gm*2.5-(n(d,'m_tkl_percent')-.1)*5-(n(d,'rat')-100)*.006*min(1,n(d,'tgt')/30); x=min(1,gm/9)
        elif g in('CB','S'):
            d=A['def']; tg=n(d,'tgt'); q=min(1,tg/35)
            v=-(n(d,'rat')-92)*.02*q-(n(d,'yds_tgt')-7.6)*.25*q-(n(d,'yds')/gm-35)*(.02 if g=='CB' else .008)+n(s,'def_pass_defended')/gm*1.3+n(s,'def_interceptions')/gm*2.5+(n(s,'def_tackles_solo')/gm)*(.08 if g=='CB' else .25)+n(s,'def_tackles_for_loss')/gm*.7+n(s,'def_sacks')/gm*1-(n(d,'m_tkl_percent')-.12)*2; x=min(1,gm/9)
        elif g=='K':
            v=(n(s,'fg_pct')-.84)*12+n(s,'fg_made_50_59')/gm*1.5+n(s,'fg_made_60_')/gm*2; x=min(1,n(s,'fg_att')/18)
        else: return np.nan,0
        tot+=v*wy*x; w+=wy*x
    return (tot/w if w else np.nan),w
P=b.apply(prod,axis=1,result_type='expand');b['p']=P[0];b['pw']=P[1]
def hon(h):
    v=0
    for x in h if isinstance(h,list) else []:
        ys=[int(q) for q in re.findall(r'20\d\d',x)]
        for y in ys:
            f={2026:1,2025:1,2024:.7,2023:.45,2022:.3}.get(y,.15)
            v+=f*(1.0 if 'First-team' in x or 'Player of the Year' in x or re.search(r'\bMVP',x) and 'Bowl' not in x else .6 if 'Second-team' in x else .35 if 'Pro Bowl' in x else .15)
    return v
b['h']=b.hon.map(hon)
out=[]
N=dict(QB=32,RB=32,FB=32,WR=80,TE=32,OT=64,IOL=96,EDGE=64,IDL=64,LB=80,CB=70,S=64,K=32)
def z(s): return (s-s.mean())/(s.std() or 1)
for g,d in b.groupby('g'):
    d=d.copy(); 
    d['zp']=z(d.p).clip(-2.5,3.2)*np.sqrt((d.pw/.7).clip(0,1)); d['zp']=d.zp.fillna(-.8)
    base=np.where(d.p.notna()&(d.pw>.25),d.st.mean()+d.zp*d.st.std()*.85,np.where(d.apy_cap_pct.fillna(0)>.03,d.st.mean()+.5,1.6+(d['rank']==1)*.7))
    base=pd.Series(base,index=d.index); d['st_']=d.st.fillna(base); d['now_']=d.now.fillna(base-.1)
    d['zs']=z(d.st_); d['zn']=z(d.now_)
    vet=(d.draft_year.fillna(2020)<=2022)
    d['za']=z(np.log(d.apy_cap_pct.fillna(.003).clip(.003))); 
    d['zd']=((90-d.draft_pick.fillna(260))/80).clip(-1.5,1.1)
    d['zc']=np.where(d.year_signed-d.draft_year.fillna(0)>=3,d.za,d.zd*.8+.1)
    sn_=d.sn2026.fillna(0)*np.minimum(1,d.gp2026.fillna(0)/8)*.6+d.sn2025.fillna(0)*.4; d['zsn']=z(sn_)
    if g in('OT','IOL'): s=.38*d.zs+.30*d.zn+.17*d.zc+.15*d.zsn+.38*d.h
    else: s=.30*d.zp+.27*d.zs+.18*d.zn+.15*d.zc+.10*d.zsn+.30*d.h
    d['score']=s; d=d.sort_values('score',ascending=False); d['rk']=range(1,len(d)+1); out.append(d)
b=pd.concat(out); b.to_pickle(D+'m.pkl')
if __name__=='__main__':
    for g in sys.argv[1:] or N:
        d=b[b.g==g]; print('\n##',g,len(d))
        print('; '.join(f"{r.rk} {r.n} {r.team} {r.age} [{r.old}] {r.score:.2f}(p{r.zp:.1f} s{r.st} n{r.now} c{r.zc:.1f} h{r.h:.1f})" for r in d.head(int(N[g]*.55) if g!='FB' else 5).itertuples()))
