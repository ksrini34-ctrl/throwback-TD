// Auto difficulty: off by default, moves in quarter steps after streaks in games you played, never in exhibitions or online leagues. Run: node tests/auto-difficulty.cjs
require('./load.cjs')(`{
render=()=>{};boxCard=()=>{};createLeague(0,1,1);L.mode='franchise';startSeasonForTest();function startSeasonForTest(){L.phase='pre';kickoffSeason()}
const play=(mine,theirs,played=true)=>{let g=myGame();while(!g&&L.phase==='reg'){finishWeek();g=myGame()}const G=newGame(g.h,g.a,{Q:120,spp:11,play:played});simOut(G);const m=g.h===me()?0:1;G.sc[m]=mine;G.sc[1-m]=theirs;wrapUp(g,G)};
check(!autoOn()&&dLv()===1&&dRow()===DIFF[1],'off by default, the level is the one picked');play(40,0);play(40,0);check(dLv()===1&&!L.adapt,'off: nothing moves');
ACT.autodiff('1');check(autoOn()&&dLv()===1,'on: starts at the picked level');play(30,10);check(dLv()===1,'one big win is not a streak');play(30,10);check(dLv()===1.25,'second big win in a row: harder');
const r=dRow();check(r.react<DIFF[1].react&&r.react>DIFF[2].react&&dAt(SIM_LV)<SIM_LV[1],'a level in between');play(20,17);check(dLv()===1.25,'a close win keeps it');play(30,10);check(dLv()===1.25,'and ends the streak');
play(0,30,false);play(0,30,false);check(dLv()===1.25,'games you sim do not count');play(10,13);play(10,13);play(10,13);check(dLv()===.75,'second and third loss in a row: easier '+dLv());
{const g=myGame();const G=newGame(g.h,g.a,{Q:120,spp:11,play:true});Game.bound=true;Game.start(g,G);check(F.D.n==='Rookie'&&F.D.ring>DIFF[1].ring&&F.D.ring<DIFF[0].ring,'the field uses the level in between');F.stop()}
L.online={};check(dLv()===1&&!autoOn(),'not in an online league');delete L.online;R23.ex={};check(dLv()===1,'not in an exhibition');R23.ex=null;check(dLv()===.75,'back in the save');
{const k=JSON.parse(JSON.stringify(L));check(k.adapt.v===-.25,'saved with the game')}ACT.cxdiff('3');check(dLv()===3,'picking a level starts over from it');for(let i=0;i<9;i++)autoAfter(20);check(dLv()===4,'never past GOAT');for(let i=0;i<30;i++)autoAfter(-3);check(dLv()===0,'never below Rookie');ACT.autodiff('0');check(dLv()===3&&!L.adapt,'off again: back to the picked level');
console.log('PASS auto difficulty');
}`);
