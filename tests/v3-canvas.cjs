require('./load.cjs')(`
let canvas;try{canvas=require('@napi-rs/canvas')}catch{console.log('SKIP v3 PNG test: optional @napi-rs/canvas not installed');process.exit(0)}
const {createCanvas,GlobalFonts}=canvas,fs=require('fs'),path=require('path');GlobalFonts.registerFromPath(path.resolve('fonts/jersey-15-400.woff2'),'Jersey 15');
const card=createCanvas(1080,720),sample={y:2026,name:'Sample Quarterback',team:'Sample Team',record:'13-4',title:true,status:'CHAMPIONS',stats:[['Pass yards','4,258'],['Pass TD','35'],['Interceptions','8'],['Rush yards','687'],['Rush TD','9'],['Completion','68%']],aw:['League MVP','Championship winner','First-team All-Pro','Passing leader'],color:'#e5c549',accent:'#5a2e67',mode:'NFL MY CAREER'};
v3DrawSummary(sample,card);const image=card.toBuffer('image/png');check(image[0]===137&&image.readUInt32BE(16)===1080&&image.readUInt32BE(20)===720&&image.length>5000,'season card renders to actual 1080x720 PNG');
const replay=createCanvas(960,430),clip={title:'Touchdown · 27 yd',match:'AAA vs BBB',colors:['#fc6c28','#172849'],w:533,los:300,togo:100,players:[[0,1,'QB'],[0,82,'WR'],[1,23,'DB']],frames:[[0,0,322,180,322,180,340,210,390,225],[1000,1,561,200,322,180,561,200,535,205]]};v3DrawClip(clip,0,replay);const first=replay.toBuffer('image/png');v3DrawClip(clip,1,replay);const last=replay.toBuffer('image/png');check(last[0]===137&&last.length>2000&&!first.equals(last),'recorded frames actually render differently');
if(process.env.V3_IMAGE_DIR){fs.writeFileSync(path.join(process.env.V3_IMAGE_DIR,'v3-summary-test.png'),image);fs.writeFileSync(path.join(process.env.V3_IMAGE_DIR,'v3-clip-test.png'),last)}
console.log('PASS native canvas season PNG and recorded replay drawing');
`);
