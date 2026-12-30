import pandas as pd,numpy as np,json,sys
b=pd.read_pickle('/tmp/nfl/m.pkl')
N=dict(QB=32,RB=36,FB=32,WR=72,TE=32,OT=64,IOL=90,EDGE=64,IDL=60,LB=80,CB=74,S=60,K=32)
OFF=dict(OT=3,S=3,IOL=2.5,CB=1.5,LB=1.5,IDL=1,EDGE=.5,WR=.5)
X=[0,.05,.12,.25,.5,.75,1,1.3,1.7,2.5]; Y=[99,97,94.5,90,83.5,78.5,75.5,73,70.5,66]
# Hand calls where the numbers miss what everybody can see. KS set Surtain and Smith-Njigba.
H={"Pat Surtain II":96,"Jaxon Smith-Njigba":99,
"Josh Allen":99,"Patrick Mahomes":97,"Joe Burrow":97,"Lamar Jackson":97,"Drake Maye":96,"Matthew Stafford":95,"Justin Herbert":91,"Jayden Daniels":90,
"Ja'Marr Chase":98,"Puka Nacua":97,"Justin Jefferson":97,"Malik Nabers":92,
"Bijan Robinson":98,"Jahmyr Gibbs":98,"Christian McCaffrey":97,"Derrick Henry":94,"Saquon Barkley":93,"Ashton Jeanty":87,
"Trey McBride":98,"Brock Bowers":97,"George Kittle":95,"Travis Kelce":88,
"Myles Garrett":99,"Micah Parsons":98,"Aidan Hutchinson":97,"Will Anderson Jr.":97,"Maxx Crosby":95,"Nick Bosa":93,
"Jordan Mailata":96,"Garett Bolles":95,"Darnell Wright":94,"Andrew Thomas":94,"Joe Alt":94,"Laremy Tunsil":93,"Joe Thuney":96,"Creed Humphrey":97,"Quinn Meinerz":97,"Quenton Nelson":96,"Chris Lindstrom":96,"Xavier McKinney":96,"Zack Baun":96,"Jeffery Simmons":97,"Zach Allen":96,"Chris Jones":96,"Sam Darnold":88,"Jalen Hurts":89,"Caleb Williams":89,"Cooper DeJean":93,
"Fred Warner":97,"Roquan Smith":94,"Kyle Hamilton":97,"Derwin James":95,"Christian Gonzalez":93,"Derek Stingley Jr.":95,"Trent McDuffie":95,"Quinyon Mitchell":93,
"Brandon Aubrey":95,"Trent Williams":97,"A.J. Terrell":84,"Kyle Juszczyk":74,"Patrick Ricard":74}
o=[]
for g,d in b.groupby('g'):
    d=d.sort_values('score',ascending=False); f=(np.arange(1,len(d)+1)-.6)/N[g]; f=f+OFF.get(g,0)/N[g]*np.minimum(1,np.arange(len(d))/2+.5); v=np.interp(f,X,Y); 
    if g=='FB': v=np.clip(74-np.arange(len(d))*1.0,64,74)
    if g=='K': v=np.clip(v-2,64,94)
    d=d.assign(new=v); o.append(d)
b=pd.concat(o); b['new']=[H[n] if H.get(n) else x for n,x in zip(b.n,b.new)]; b['new']=b.new.round().astype(int)
# A first-round rookie has hardly any evidence yet, so where he was picked keeps him from sinking to a backup's rating.
pk=b.draft.astype(str).str.extract(r'^26 01 (\d+)')[0].astype(float); b['new']=np.maximum(b.new,np.select([pk<=5,pk<=15,pk<=32],[82,80,78],0))
b.to_pickle('/tmp/nfl/new.pkl'); json.dump({int(i):int(v) for i,v in zip(b.i,b.new)},open('/tmp/nfl/new.json','w'))
a=[0]*(int(b.i.max())+1)
for i,v in zip(b.i,b.new): a[int(i)]=int(v)
f='/home/claude/throwback-td/js/nfl-ovr-data.js'; t=open(f).read(); open(f,'w').write(t[:t.index('const NFL_OVR')]+'const NFL_OVR = ['+','.join(map(str,a))+'];\n')
print('mean old',b.old.mean(),'new',b.new.mean(),b.groupby('g').new.mean().round(1).to_dict())
print('missing hand',[k for k in H if H[k] and k not in set(b.n)])
if len(sys.argv)>1:
  for g in N:
    d=b[b.g==g].sort_values('new',ascending=False);print('\n##',g,', '.join(f"{r.n} {r.old}>{r.new}" for r in d.head(int(N[g]*float(sys.argv[1]))).itertuples()))
