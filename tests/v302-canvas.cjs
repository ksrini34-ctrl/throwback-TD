require('./load.cjs')(`
(async()=>{
 const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('fs'),path=require('path');
 GlobalFonts.registerFromPath(path.resolve('fonts/jersey-15-400.woff2'),'Jersey 15');
 const create=document.createElement;document.createElement=k=>k==='canvas'?createCanvas(1,1):create(k);
 const img=C302_FACES.map((_,i)=>c302FaceURL(i));
 check(new Set(img).size===12,'twelve distinct actual images');
 check(img.every(s=>s.startsWith('data:image/png;base64,')),'all rendered locally as PNG');
 const out=createCanvas(600,256),g=out.getContext('2d');g.fillStyle='#152d2b';g.fillRect(0,0,600,256);g.imageSmoothingEnabled=false;
 for(let i=0;i<12;i++){const x=i%6*100,y=Math.floor(i/6)*128;g.fillStyle='#1c3e38';g.fillRect(x+4,y+4,92,120);g.drawImage(await loadImage(img[i]),x+18,y+10,64,67);g.fillStyle='#efead6';g.font='20px Jersey 15';g.textAlign='center';g.fillText(C302_FACES[i][0],x+50,y+101);}
 if(process.env.V3_IMAGE_DIR)fs.writeFileSync(path.join(process.env.V3_IMAGE_DIR,'v302-faces.png'),out.toBuffer('image/png'));
 console.log('PASS twelve distinct native-canvas face presets');
})().catch(e=>{console.error(e);process.exit(1)})
`);
