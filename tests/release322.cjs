require('./load.cjs')(String.raw`
olMake(true);L.online=0;L.me=5;L.auto=0;L.mode='franchise';L.phase='reg';L.week=1;
const p=Object.values(L.pl).find(p=>p.tid>=0&&p.tid!==me()&&!noTrade(p)&&!p.nflExtra);
check(plActs(p).main.some(x=>x.includes('target321|'+p.id)),'direct profile trade shortcut');
check(!plActs(roster(me())[0]).main.some(x=>x.includes('target321|')),'not offered on your players');
check(plPage(p).includes('Find trade packages'),'action rendered on profile');L.week=15;check(!plActs(p).main.some(x=>x.includes('target321|')),'no shortcut after deadline');L.week=1;
const a=faData322(false);check(a.all.length>0,'free agency pool');
const s=faState322();s.q=full(a.all[0].p);check(faData322(false).items.some(x=>x.p.id===a.all[0].p.id),'FA search');s.q='';s.filter='affordable';check(faData322(false).items.every(x=>x.ask.sal<=a.available+(x.offer?.sal||0)),'affordable search');s.filter='all';s.sort='price';const b=faData322(false).items;check(b.every((x,i)=>!i||b[i-1].ask.sal<=x.ask.sal),'salary sort');s.min='85';check(faData322(false).items.every(x=>x.ovr>=85),'overall filter');s.min='any';check(V.agency().includes('Starter upgrades')&&V.fa().includes('Maximum annual ask'),'FA menu renders');
FC322.user='me';FC322.messages=[{id:1,sender:'me',body:'<img src=x onerror=alert(1)>',sent_at:'2026-01-01'}];check(!fcMessages322().includes('<img')&&fcMessages322().includes('&#60;img'),'messages are escaped');FC322.unread={a:2,b:3};check(fcUnread322()===5,'unread badge count');
console.log('PASS player profile trade action, free agency search/budget/sort/OVR, chat escaping and unread');
`);
