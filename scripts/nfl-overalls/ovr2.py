import pandas as pd,numpy as np,json,sys,os
b=pd.read_pickle('/tmp/nfl/m.pkl')
N=dict(QB=33,RB=34,WR=68,TE=33,OT=66,IOL=98,EDGE=66,IDL=66,LB=76,CB=76,S=62,K=33,FB=32)
X=[0,.04,.1,.2,.35,.5,.7,1,1.3,1.7,2.4]; Y=[99,95,90,86,82,78.5,74.5,70,67.5,65.5,64]
# Calls made by hand, all from KS (December 29 and 30, 2026). KS named who goes up or down and set Smith-Njigba 99 and Styles 90; the other numbers are Claude's.
H=json.load(open('/tmp/nfl/hand.json')) if os.path.exists('/tmp/nfl/hand.json') else {"Jaxon Smith-Njigba":99,"Sonny Styles":90,"Drake Maye":91,"Dak Prescott":89,"Matthew Stafford":87,"Jayden Daniels":86,"C.J. Stroud":85,"Brock Purdy":99,
 "Bijan Robinson":99,"James Cook":97,"Chuba Hubbard":91,"Bucky Irving":90,"Ashton Jeanty":88,"Chris Olave":88,"Jordan Mailata":91,"Micah Parsons":98,"Zack Baun":90,"Derwin James":90,
 "Denzel Ward":96,"Pat Surtain II":98,"Christian Gonzalez":94,"Kevin Byard":84,"Dillon Thieneman":83,"DeShon Elliott":80,"Evan Williams":92,"Cam Little":90,
 "Jalen Ramsey":89,"Nick Cross":84,"Amik Robertson":84,"A.J. Terrell":84,"Derrick Brown":90,"Justin Jefferson":97}
# How many players sit in the 90s, 80s, 70s and 60s, by position: the balance of Madden NFL 27 (position lists on maddenratings.com, December 30,
# 2026), as [rank, overall]. Only the shape, never his rating there. DIV: ranks that are one list there and several spots here (LT + RT and so on).
M=dict(QB=[(1,98),(2,97),(3,96),(4,95),(6,94),(8,91),(10,89),(12,87),(14,85),(16,82),(18,80),(20,79),(24,77),(28,74),(32,73),(38,71),(44,69),(53,67),(64,66),(75,64)],
 RB=[(1,98),(3,97),(4,96),(5,94),(7,92),(9,90),(11,88),(14,86),(18,85),(22,84),(26,83),(30,82),(34,81),(39,80),(44,79),(49,78),(55,77),(61,76),(65,75),(71,74),(75,73),(83,72),(89,71),(95,70),(100,69)],
 WR=[(1,99),(2,99),(3,98),(4,97),(5,96),(6,95),(7,93),(8,92),(10,91),(12,90),(14,89),(17,88),(20,87),(23,86),(27,85),(30,84),(34,83),(38,82),(42,81),(47,80),(54,79),(62,78),(73,77),(85,76),(98,75),(130,72),(170,69)],
 TE=[(1,99),(3,97),(4,93),(5,90),(7,88),(9,86),(12,84),(15,82),(17,81),(20,80),(22,79),(25,78),(28,77),(32,76),(36,75),(40,74),(44,73),(49,72),(56,71),(62,70),(71,69)],
 OT=[(1,98),(2,97),(3,96),(4,95),(5,94),(6,93),(7,92),(8,91),(10,90),(12,87),(14,86),(17,85),(19,82),(23,80),(26,79),(28,78),(30,77),(31,76),(34,74),(39,73),(42,71),(45,70),(50,69)],
 IOL=[(1,96),(2,95),(3,91),(4,89),(5,86),(7,83),(9,81),(11,80),(14,79),(17,77),(21,76),(26,74),(28,73),(32,72),(37,71),(44,70),(49,68)],
 EDGE=[(1,99),(2,97),(3,92),(4,90),(6,88),(8,86),(10,86),(12,85),(14,83),(16,81),(17,80),(21,79),(26,78),(32,77),(40,76),(45,75),(52,74),(59,73),(61,72)],
 IDL=[(1,97),(2,96),(3,95),(5,94),(6,93),(8,91),(10,90),(12,89),(14,87),(16,86),(19,85),(21,84),(24,83),(27,82),(30,81),(34,80),(37,79),(46,78),(56,77),(65,76),(76,75),(86,74),(100,73),(126,70)],
 LB=[(1,98),(2,93),(3,91),(4,89),(6,87),(8,86),(10,85),(12,84),(16,83),(20,81),(23,80),(25,79),(27,78),(29,77),(31,76),(34,75),(37,74),(39,73),(42,71),(46,70),(51,69),(56,67),(63,65),(70,64)],
 CB=[(1,97),(2,96),(3,95),(4,94),(5,93),(6,92),(7,90),(8,89),(11,88),(14,87),(17,86),(20,85),(24,84),(27,83),(34,82),(40,81),(46,80),(51,79),(59,78),(72,77),(82,76),(93,75),(100,74),(125,71)],
 S=[(1,95),(2,93),(3,92),(4,91),(5,88),(7,87),(9,85),(10,84),(11,81),(12,80),(19,79),(22,78),(28,77),(33,76),(38,75),(42,74),(47,73),(53,72),(59,71)],
 K=[(1,85),(3,84),(5,83),(8,81),(10,80),(12,79),(14,78),(16,77),(20,76),(25,75),(29,74),(31,73),(33,70),(45,66)])
DIV=dict(RB=.8,OT=1.75,IOL=3,EDGE=2,LB=2,S=2)
o=[]
for g,d in b.groupby('g'):
    d=d.sort_values('score',ascending=False); n=np.arange(1,len(d)+1)
    if g=='FB': v=np.clip(72-np.arange(len(d))*1.0,64,72)
    else: r=(n-.5)/DIV.get(g,1)+.5; v=np.interp(r,*zip(*M[g])); v=np.where(v<87,87-(87-v)*1.33,v); v=np.clip(v+(3 if g=='K' else 0),64,99) # KS: backups and mid players further behind than there
    o.append(d.assign(new=v))
b=pd.concat(o); b['new']=[H.get(n,x) for n,x in zip(b.n,b.new)]; b['new']=b.new.round().astype(int)
# First-round rookies: a year of evidence at most, so the pick keeps them from sinking to the end of a bench.
pk=b.draft.astype(str).str.extract(r'^26 01 (\d+)')[0].astype(float); b['old']=pd.Series({r.i:r.new for r in pd.read_pickle('/tmp/nfl/second.pkl').itertuples()}).reindex(b.i).to_numpy(); b['new']=np.maximum(b.new,np.select([pk<=5,pk<=15,pk<=32],[76,73,70],0))
b.to_pickle('/tmp/nfl/new.pkl')
print('mean',b[b.ro==1].old.mean(),b[b.ro==1].new.mean(),'missing',[k for k in H if k not in set(b.n)])
ks=b[(b.i>=2700)].sort_values(['team','new'],ascending=[True,False]); ks=ks[(ks.new>=73)|((ks.new>=70)&(ks.apy_cap_pct>.02))]; ks=ks[ks.groupby('team').cumcount()<7]
ks=b[b.i.isin(json.load(open('/tmp/nfl/keep.json')))] # the players who are out stay the same: they are in saves; print('out kept',len(ks),ks.groupby('team').size().to_dict())
if '-w' in sys.argv:
    keep=set(ks.i); w=b[(b.i<2700)|b.i.isin(keep)]; a=[0]*(int(w.i.max())+1)
    for i,v in zip(w.i,w.new): a[int(i)]=int(v)
    f='/home/claude/throwback-td/js/nfl-ovr-data.js'; import re; t=open(f).read(); open(f,'w').write(re.sub(r'const NFL_OVR = .*', 'const NFL_OVR = ['+','.join(map(str,a))+'];', t))
for a_ in sys.argv[1:]:
    if ':' in a_:
        g,n=a_.split(':'); d=b[b.g==g].sort_values(['new','score'],ascending=False); print('\n##',g,', '.join(f"{r.n}{'*' if r.i>=2700 else ''} {r.old}>{r.new}" for r in d.head(int(n)).itertuples()))
