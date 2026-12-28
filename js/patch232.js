// 2.5.2: manual local checkpoint, Pro Bowl substitutions, and draft profiles.
{const old=ACT.ros;ACT.ros=function(k){if(k==='Players'&&!$('#modal').hidden)closeModal();return old.call(this,k)}}
ACT.saveNow=()=>{
  if(!L||R23.ex||Tut.on)return;
  if(typeof Web!=='undefined'&&Web.off)return nope('Local saving is disabled in this session.');
  const live=!$('#game').hidden&&Game.G&&!Game.G.over;
  // The existing between-play checkpoint is safe even during an active play.
  if(live&&!L.live)return nope('Wait until the first play checkpoint.');
  if(save())toast(live?'Saved at the last play checkpoint.':'Career saved.');
  else nope('Save failed. Use Backup before leaving.');
};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key?.toLowerCase()==='s'&&L&&!R23.ex&&!Tut.on){e.preventDefault();ACT.saveNow()}});
// Initial fictional players have generated career histories; assign unique fictional
// overall picks when the new fictional league is created. Never invent past picks in old saves.
{const old=createLeague;createLeague=function(...a){const out=old.apply(this,a);const used={};for(const p of Object.values(L.pl)){const d=p.dr;if(!d||d.r>3||p.realKey)continue;const k=d.y+':'+d.r;const slots=used[k]|| (used[k]=shuffle(Array.from({length:32},(_,i)=>(d.r-1)*32+i+1)));if(!d.n&&slots.length)d.n=slots.pop()}return out}}
// Rotate real selected all-stars in the active football lineup, including reserves.
// All changes are exhibition-only: no regular-season statistics or roster changes.
function pbRotate(G){
 if(!G||G.h<32||G.a<32||!L.stars||G.over)return;
 const key=G.log.length;
 if(G.r232PBKey===key && G.tm.every(s=>s.r232PBKey===key))return;
 G.r232PBKey=key;
 for(let i=0;i<2;i++){
  const old=G.tm[i], team=STAR_TEAM[old.tid-32], cf=team.conf;
  for(const pos of POS){
   const selected=(L.stars.c[cf][pos]||[]).map(P).filter(p=>p&&p.tid>=0&&healthy(p)&&T(p.tid).conf===cf).sort((a,b)=>Number(b.tid===me())-Number(a.tid===me()));
   const base=team.pbBase[pos].map(id=>P(id)||team.lu[pos].find(p=>p.id===id)).filter(Boolean);
   const pool=[...new Map([...selected,...base].map(p=>[p.id,p])).values()];
   const n=LIMIT[pos];if(pool.length<n)continue;
   // Selected players rotate through each slot every few snaps; specialists keep their natural positions.
   const own=G.log.filter(l=>l.s===i).length, opp=key-own;
   const off=Math.floor((OFF_POS.includes(pos)?own:opp)/2);
   if(['DL','DB'].includes(pos)){
    const got=[];for(const sp of NAT[pos]){const a=pool.filter(p=>p.spot===sp);for(let j=0;j<Math.min(2,a.length);j++)got.push(a[(off+j)%a.length])}for(const p of pool)if(got.length<n&&!got.includes(p))got.push(p);team.lu[pos]=got;
   }else team.lu[pos]=Array.from({length:n},(_,j)=>pool[(off+j)%pool.length]);
  }
  const next=side(old.tid,G.ex?.[i]||0);Object.assign(next.tr,old.tr);next.adv=old.adv;next.r232PBKey=key;G.tm[i]=next;
 }
}
{const old=simStep;simStep=function(G){pbRotate(G);return old(G)}}
{const old=Game.next;Game.next=function(...a){if(!Tut.on)pbRotate(this.G);return old.apply(this,a)}}
R23.version='2.5.2';render();
