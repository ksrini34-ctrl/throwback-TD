# Every player against the others at his position. How he plays in 2026 drives the number. What came before only fills in for the games
# he has not played this year, and is a small nudge for everybody else.
import re
src=open('/tmp/nfl/model.py').read()
exec(src[:src.index("P=b.apply(prod")])      # data and prod() from model.py
def py(r,ys):
    global W; keep=W; W={y:1.0 for y in ys}; v=prod(r); W=keep; return v
A=b.apply(lambda r:py(r,[2026]),axis=1,result_type='expand'); b['p26'],b['w26']=A[0],A[1]
B=b.apply(lambda r:py(r,[2025]),axis=1,result_type='expand'); b['p25'],b['w25']=B[0],B[1]
def hon(h):
    v=0
    for x in h if isinstance(h,list) else []:
        for y in [int(q) for q in re.findall(r'20\d\d',x)]:
            f={2026:1.2,2025:.8,2024:.5,2023:.3}.get(y,.12); v+=f*(1.0 if 'First-team' in x or 'Player of the Year' in x or re.search(r'\bMVP',x) and 'Bowl' not in x else .6 if 'Second-team' in x else .35 if 'Pro Bowl' in x else .1)
    return min(v,3)
b['h']=b.hon.map(hon)
def zz(s,m): # against regulars only (m), so a crowd of backups does not turn everybody who plays into a star
    q=s[m]; return ((s-q.mean())/(q.std() or 1)).clip(-3,3)
out=[]
for g,d in b.groupby('g'):
    d=d.copy(); d['pl26']=(d.sn2026.fillna(0)*np.minimum(1,d.gp2026.fillna(0)/14)); ln=g in('OT','IOL'); reg=(d.sn2026.fillna(0)>=(.35 if g in('RB','TE','IDL','EDGE','WR') else .55))&(d.gp2026.fillna(0)>=6)
    if g in('K','FB'): reg=d.p26.notna()
    base=d.now.where(d.now.notna(),np.where(d.p26.notna(),np.nan,np.nan))
    d['z26']=zz(d.p26,reg&d.p26.notna()) if not ln else np.nan
    d['zn']=zz(d.now,reg&d.now.notna())
    d['z25']=zz(d.p25,(d.w25>.8)&d.p25.notna()) if not ln else np.nan
    d['zs']=zz(d.st,reg&d.st.notna())
    vet=d.year_signed-d.draft_year.fillna(0)>=3
    zpay=((np.log(d.apy_cap_pct.fillna(.003).clip(.003))-np.log(.03))/.9).clip(-1.6,1.6); zdr=((70-d.draft_pick.fillna(260))/70).clip(-1.6,1.0)
    d['zc']=np.where(vet,zpay,zdr); d['age_']=d.age.astype(float)
    now=pd.concat([d.z26*(1.0),d.zn*1.0],axis=1)
    d['now2']=np.where(d.z26.notna()&d.zn.notna(),(.42 if g in('LB','CB','S') else .55)*d.z26+(.58 if g in('LB','CB','S') else .45)*d.zn,np.where(d.zn.notna(),d.zn,d.z26))
    past=np.where(d.z25.notna()&d.zs.notna(),.5*d.z25+.5*d.zs,np.where(d.zs.notna(),d.zs,d.z25)); past=pd.Series(past,index=d.index)
    d['past']=past.where(past.notna(),np.where(vet&(d.zc>.8),d.zc-.4,-1.3+.5*d.zc))*.8+.2*d.zc+.45*d.h
    share=d.gp2026.fillna(0)*np.minimum(1,d.sn2026.fillna(0)/(.75 if g in('QB','OT','IOL','CB','S','LB') else .55))
    if g=='K': share=np.where(d.p26.notna(),d.w26*14,0)
    if g=='FB': share=d.gp2026.fillna(0)*.5
    d['rel']=np.clip(np.asarray(share,dtype=float)/12,0,1); d.loc[d.now2.isna(),'rel']=0
    k=(.5 if g in('CB','S') else .52 if g=='LB' else .56)*d.rel; d['score']=k*d.now2.fillna(0)+(1-k)*d.past.where(d.past<0,d.past*(.72+.28*d.rel))+(.10*d.h)
    # somebody who hardly plays although he is healthy is a backup, whatever he did in the snaps he got
    use=np.clip(d.pl26/(.6 if g in('QB','OT','IOL','CB','S','LB') else .4),0,1); hurt=(d.sec=='Reserves')|(d.gp2026.fillna(0)<8)&(d.sn2026.fillna(0)>.6)
    if g not in('K','FB'): d['score']-=np.where(hurt,0,(1-use)*(1.3 if g=='QB' else .9))
    d=d.sort_values('score',ascending=False); d['rk']=range(1,len(d)+1); out.append(d)
b=pd.concat(out); b.to_pickle(D+'m.pkl')
