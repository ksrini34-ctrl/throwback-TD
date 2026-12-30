import pandas as pd,numpy as np,json,sys,os
b=pd.read_pickle('/tmp/nfl/m.pkl')
N=dict(QB=33,RB=34,WR=68,TE=33,OT=66,IOL=98,EDGE=66,IDL=66,LB=76,CB=76,S=62,K=33,FB=32)
X=[0,.04,.1,.2,.35,.5,.7,1,1.3,1.7,2.4]; Y=[99,97,95,91,86,81.5,76,70.5,68,66,64]
# Calls made by hand. KS set the first two. The rest are for this year only, where a number misses what happened on the field.
H=json.load(open('/tmp/nfl/hand.json')) if os.path.exists('/tmp/nfl/hand.json') else {"Pat Surtain II":96,"Jaxon Smith-Njigba":99}
o=[]
for g,d in b.groupby('g'):
    d=d.sort_values('score',ascending=False); f=(np.arange(1,len(d)+1)-.7)/N[g]; v=np.interp(f,X,Y)
    if g=='QB': v=np.interp(f,X[:7]+[1,1.15,1.6,2.2],Y[:7]+[70,67.5,65.5,64])
    if g=='FB': v=np.clip(72-np.arange(len(d))*1.0,61,72)
    if g=='K': v=np.clip(v-1,60,95)
    d=d.assign(new=v); o.append(d)
b=pd.concat(o); b['new']=[H.get(n,x) for n,x in zip(b.n,b.new)]; b['new']=b.new.round().astype(int)
# First-round rookies: a year of evidence at most, so the pick keeps them from sinking to the end of a bench.
pk=b.draft.astype(str).str.extract(r'^26 01 (\d+)')[0].astype(float); b['new']=np.maximum(b.new,np.select([pk<=5,pk<=15,pk<=32],[78,75,72],0))
b.to_pickle('/tmp/nfl/new.pkl')
print('mean',b[b.ro==1].old.mean(),b[b.ro==1].new.mean(),'missing',[k for k in H if k not in set(b.n)])
ks=b[(b.i>=2700)].sort_values(['team','new'],ascending=[True,False]); ks=ks[(ks.new>=73)|((ks.new>=70)&(ks.apy_cap_pct>.02))]; ks=ks[ks.groupby('team').cumcount()<7]
json.dump([int(i) for i in ks.i],open('/tmp/nfl/keep.json','w')); print('out kept',len(ks),ks.groupby('team').size().to_dict())
if '-w' in sys.argv:
    keep=set(ks.i); w=b[(b.i<2700)|b.i.isin(keep)]; a=[0]*(int(w.i.max())+1)
    for i,v in zip(w.i,w.new): a[int(i)]=int(v)
    f='/home/claude/throwback-td/js/nfl-ovr-data.js'; import re; t=open(f).read(); open(f,'w').write(re.sub(r'const NFL_OVR = .*', 'const NFL_OVR = ['+','.join(map(str,a))+'];', t))
for a_ in sys.argv[1:]:
    if ':' in a_:
        g,n=a_.split(':'); d=b[b.g==g].sort_values(['new','score'],ascending=False); print('\n##',g,', '.join(f"{r.n}{'*' if r.i>=2700 else ''} {r.old}>{r.new}" for r in d.head(int(n)).itertuples()))
