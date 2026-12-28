/* Run with Electron. Hidden-window checks for the complete duel and both endings. */
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'fissh-duel-test-')));
app.disableHardwareAcceleration();
const errors=[];
const check=(value,message)=>{if(!value)throw new Error(message);};
async function ready(win,code){for(let i=0;i<200;i++){if(await win.webContents.executeJavaScript(code))return;await new Promise(r=>setTimeout(r,30));}throw new Error('Page not ready');}
function exerciseDuel(){
  const results=[],scaleChecks=[],frames=[],text=new Set(),winners=new Set(),paintCalls={normal:0,ink:0};
  const original=SpiderCombat.paint;
  SpiderCombat.paint=function(g,o){paintCalls[o.ink?'ink':'normal']++;return original(g,o);};
  const environments=[
    {W:1100,H:720,dpr:1,size:48,quiet:false,inside:false,cx:0,cy:0,speed:0},
    {W:760,H:480,dpr:2,size:12,quiet:true,inside:true,cx:650,cy:350,speed:0},
    {W:960,H:640,dpr:1,size:6,quiet:false,inside:false,cx:0,cy:0,speed:0}
  ];
  const chapters=['Hồi 1','Hồi 2','Hồi 3','Hồi 4','Hồi cuối','Kết'];
  try{
    const identity=document.createElement('canvas');identity.width=240;identity.height=240;
    const ig=identity.getContext('2d');
    for(const ink of [false,true]){
      ig.clearRect(0,0,240,240);SpiderCombat.paint(ig,{x:120,y:150,s:180,pose:'guard',ink});
      const data=ig.getImageData(0,0,240,240).data;let red=0,blue=0,solid=0;
      for(let i=0;i<data.length;i+=4){if(data[i+3]<220)continue;solid++;if(data[i]>110&&data[i]>data[i+1]*1.4)red++;if(data[i+2]>80&&data[i+2]>data[i]*1.3)blue++;}
      if(solid<500 || (ink ? red+blue!==0 : red<100||blue<100))throw new Error('Combat identity or silhouette differs from Spider-Man');
    }
    for(const size of [6,12,64]){
      const env={W:960,H:640,dpr:1,size,quiet:false,inside:false,cx:0,cy:0,speed:0},cv=document.createElement('canvas');
      const ninja=Ninja.create(cv);ninja.set(true);ninja.update(1/60,env);ninja.draw();const pixels=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32){const p=(i-3)/4,x=p%cv.width,y=Math.floor(p/cv.width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
      const extent=Math.max(maxX-minX+1,maxY-minY+1);if(size===6&&extent>24)throw new Error('Ninja minimum scale still has a fixed base size: '+extent);
      const scv=document.createElement('canvas'),spider=Spider.create(scv),paint=SpiderArt.paint;let units=0;SpiderArt.paint=(g,o)=>{units=o.s;return paint(g,o);};try{spider.set(true);spider.update(1/60,env);spider.draw();}finally{SpiderArt.paint=paint;}
      if(Math.abs(units-size*1.2)>1e-6)throw new Error('Spider minimum size not proportional');scaleChecks.push({size,spiderUnits:units,ninjaExtent:extent});ninja.set(false);spider.set(false);
    }
    for(const [number,env] of environments.entries()){
      const cv=document.createElement('canvas'),g=cv.getContext('2d'),duel=Duel.create(cv);
      let worldMatrix=null,backgroundRects=0,maxCoverage=0,maxWebCore=0;
      const stroke=g.stroke.bind(g);g.stroke=function(...args){if(g.strokeStyle==='#ffffff'){const m=g.getTransform();maxWebCore=Math.max(maxWebCore,g.lineWidth*Math.hypot(m.a,m.b)/env.dpr);}return stroke(...args);}; const transform=g.setTransform.bind(g);
      const fillRect=g.fillRect.bind(g);g.fillRect=function(x,y,w,h){const m=g.getTransform(),width=Math.abs(m.a*w)+Math.abs(m.c*h),height=Math.abs(m.b*w)+Math.abs(m.d*h);if(width>=cv.width*.9&&height>=cv.height*.01)backgroundRects++;return fillRect(x,y,w,h);};
      const probe=document.createElement('canvas');probe.width=80;probe.height=60;const pg=probe.getContext('2d');
      g.setTransform=function(...m){if(typeof m[0]==='number'&&Math.abs(m[0])>env.dpr*2)worldMatrix=m.slice();return transform(...m);};
      const drawText=g.fillText.bind(g);g.fillText=function(value,...args){text.add(String(value));return drawText(value,...args);};
      duel.set(true);duel.update(1/60,env);
      for(let round=0;round<2;round++){
        if(round)duel.start(0);
        const goal=duel.won+1,seen=new Set(),openingShots=new Set();let largestTeam=0,cut=0,elapsed=0,firstShotAt=null,shieldSeen=false,swingSeen=false,airMinX=Infinity,airMaxX=-Infinity,airHeight=0,airShot=false,airSwing=false;
        const stageTime=new Map();
        for(let i=0;i<10800&&duel.won<goal;i++){
          duel.update(1/60,env);elapsed+=1/60;if(duel.act)seen.add(duel.act);
          if(duel.winner)winners.add(duel.winner);
          if(duel.view.z!==1)throw new Error('Desktop battle changed the camera zoom');
          if(duel.view.u>env.size*1.2+.01)throw new Error('Duel character still has a fixed base size');
          if(duel.act==='Rượt đuổi'){const a=duel.actors[1],px=duel.view.cx+duel.view.mir*duel.view.u*a.x;airMinX=Math.min(airMinX,px);airMaxX=Math.max(airMaxX,px);airHeight=Math.max(airHeight,-a.y*duel.view.u);airShot=airShot||duel.ropes.some(r=>r.purpose==='shot');airSwing=airSwing||duel.ropes.some(r=>r.purpose==='swing');}
          stageTime.set(duel.act,(stageTime.get(duel.act)||0)+1/60);
          if(duel.act==='Hồi 1'){for(const rope of duel.ropes)if(rope.purpose==='shot'){openingShots.add(rope);if(firstShotAt===null)firstShotAt=stageTime.get(duel.act);}const spider=duel.actors[1];shieldSeen=shieldSeen||!!spider.taut;swingSeen=swingSeen||!!spider.webSwing;}
          largestTeam=Math.max(largestTeam,duel.clones.length);
          cut=Math.max(cut,duel.ropes.filter(r=>r.out>=0).length);
          for(const actor of [...duel.actors,...duel.clones]){
            if(!actor)continue;
            if(![actor.x,actor.y,actor.hy,actor.rot,...actor.cur].every(Number.isFinite))throw new Error('Invalid duel actor pose');
            if(actor.kind!=='n'&&!actor.fig.j.every(Number.isFinite))throw new Error('Invalid Spider-Man combat rig');
          }
          for(const r of duel.ropes)if(!r.pts.every(p=>p.every(Number.isFinite)))throw new Error('Invalid web endpoint');
          if(i%10===0)duel.draw();
          if(i%120===0){pg.clearRect(0,0,80,60);pg.drawImage(cv,0,0,80,60);const pixels=pg.getImageData(0,0,80,60).data;let occupied=0;for(let k=3;k<pixels.length;k+=4)if(pixels[k]>16)occupied++;maxCoverage=Math.max(maxCoverage,occupied/(80*60));}
          if(number===0&&round===0){
            const index=duel.act==='Rượt đuổi'?5:chapters.indexOf(duel.act);
            if(index>=0&&!frames[index]&&stageTime.get(duel.act)>.8&&(duel.act!=='Rượt đuổi'||stageTime.get(duel.act)>2.2)){
              duel.draw();
              const shot=document.createElement('canvas');shot.width=360;shot.height=246;
              const sg=shot.getContext('2d');for(let y=26;y<246;y+=18)for(let x=0;x<360;x+=18){sg.fillStyle=((x/18+Math.floor((y-26)/18))%2)?'#dce2e8':'#f4f6f8';sg.fillRect(x,y,18,18);}
              const [ninja,spider]=duel.actors,near=Math.abs(ninja.x-spider.x)<3&&Math.abs(ninja.hy-spider.hy)<2;
              const centerX=near?(ninja.x+spider.x)/2:spider.x,centerY=near?(ninja.hy+spider.hy)/2-.05:spider.hy-.05;
              const width=Math.max(3.2,near?Math.abs(ninja.x-spider.x)+1.8:3.2),height=width*220/360;
              const mx=worldMatrix[0],my=worldMatrix[3],cropW=width*Math.abs(mx),cropH=height*my;
              sg.drawImage(cv,worldMatrix[4]+centerX*mx-cropW/2,worldMatrix[5]+centerY*my-cropH/2,cropW,cropH,0,26,360,220);
              sg.fillStyle='#152a3d';sg.fillRect(0,0,360,26);sg.font='14px Segoe UI';sg.fillStyle='#fff';sg.fillText(duel.act+' · Ninja / Người Nhện',10,18);frames[index]=shot;
            }
          }
        }
        if(!seen.has('Rượt đuổi')||airMaxX-airMinX<120||airHeight<env.H*.35||!airShot||!airSwing)throw new Error('Missing aerial pursuit: '+JSON.stringify({width:airMaxX-airMinX,airHeight,airShot,airSwing}));
        if(openingShots.size<4||firstShotAt===null||firstShotAt>.6||!shieldSeen||!swingSeen)throw new Error('Spider-Man is not using wrist webs in the opening: '+JSON.stringify({shots:openingShots.size,firstShotAt,shieldSeen,swingSeen}));
        if(duel.won!==goal||!chapters.every(ch=>seen.has(ch))||largestTeam<2||cut<4)throw new Error('Incomplete duel: '+JSON.stringify({number,round,won:duel.won,goal,seen:[...seen],largestTeam,cut}));
        results.push({viewport:[env.W,env.H],dpr:env.dpr,quiet:env.quiet,round,seconds:Math.round(elapsed),largestTeam,cut,airTravel:Math.round(airMaxX-airMinX),airHeight:Math.round(airHeight),openingShots:openingShots.size,firstShotAt,shieldSeen,swingSeen,maxCoverage,maxWebCore,backgroundRects,completed:true});
      }
      if(maxWebCore>1||(env.size===6&&maxWebCore>.2))throw new Error('Web thread is too thick for the character: '+maxWebCore);
      for(const from of [4,5]){duel.start(from);for(let i=0;i<90;i++){duel.update(1/60,env);if(i%10===0)duel.draw();}if(!duel.act)throw new Error('Duel shortcut did not start');}
      const resized=Object.assign({},env,{size:env.size===6?64:6});duel.update(1/60,resized);duel.draw();if(duel.act!=='Mở màn'||Math.abs(duel.view.u-Math.min(resized.size*1.2,env.W/13,env.H/6.2))>.01)throw new Error('Live size change retained an obsolete combat scale');
      duel.update(1/60,Object.assign({},resized,{W:env.W-50,H:env.H-30}));duel.draw();duel.set(false);duel.update(1/60,env);duel.draw();
      if(duel.on||duel.actors.some(Boolean)||duel.clones.length)throw new Error('Duel did not stop cleanly');
      if(backgroundRects||maxCoverage>.25)throw new Error('Arena/background still covers the desktop: '+JSON.stringify({backgroundRects,maxCoverage}));
    }
    if(!winners.has('n')||!winners.has('s'))throw new Error('Missing alternate winner');
    if(text.size)throw new Error('Desktop battle still paints cinematic text');
    if(paintCalls.normal<100||paintCalls.ink<5)throw new Error('Combat did not use shared Spider-Man artwork');
    if(frames.filter(Boolean).length!==6)throw new Error('Missing duel preview phase');
    const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=492;const sg=sheet.getContext('2d');frames.forEach((f,i)=>sg.drawImage(f,i%3*360,Math.floor(i/3)*246));
    return{results,scaleChecks,paintCalls,winners:[...winners],paintedText:[...text],preview:sheet.toDataURL('image/png').split(',')[1]};
  }finally{SpiderCombat.paint=original;}
}
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1100,height:760,webPreferences:{backgroundThrottling:false}});
  win.webContents.on('console-message',(_,level,text)=>{if(level>=3)errors.push(text);});
  await win.loadFile(path.join(root,'renderer/index.html'),{query:{species:'duel',size:'48',quiet:'0'}});
  await ready(win,'Boolean(window.__school && window.__school.duel.on && window.__school.duel.actors[0])');
  const integration=await win.webContents.executeJavaScript('('+function(){const s=window.__school;const active={duel:s.duel.on,spider:s.spi.on,ninja:s.nin.actors.length,fish:s.fish.length,noOldArt:typeof SilkArt==='undefined'};s.applyConfig({species:'spider'});active.switched=!s.duel.on&&s.spi.on;s.applyConfig({species:'neon'});return active;}.toString()+')()');
  check(integration.duel&&!integration.spider&&integration.ninja===0&&integration.fish===0&&integration.noOldArt&&integration.switched,'Duel integration failed');
  const run=await win.webContents.executeJavaScript('(() => { try { return {data: ('+exerciseDuel.toString()+')()}; } catch(error) { return {error: error.stack}; } })()');
  check(!run.error,run.error); const result=run.data;
  fs.writeFileSync(path.join(root,'docs/spiderman-ninja-duel-preview.png'),Buffer.from(result.preview,'base64'));delete result.preview;
  await win.loadFile(path.join(root,'renderer/panel.html'),{query:{species:'duel'}});
  await ready(win,'Boolean(document.querySelector("input[value=duel]:checked"))');
  const panel=await win.webContents.executeJavaScript('({label:document.querySelector("input[value=duel]").getAttribute("aria-label"),old:document.body.innerText.includes("Bạch Tơ"),actions:[...document.querySelectorAll(".acts button")].map(e=>e.dataset.act)})');
  check(panel.label==='Đấu Người Nhện'&&!panel.old&&panel.actions.join(',')==='again,skill,final','Panel duel controls failed');
  check(errors.length===0,errors.join('\n'));console.log('DUEL_CHECKS',JSON.stringify({integration,...result,panel}));console.log('SPIDER_DUEL_OK');app.exit(0);
}).catch(error=>{console.error(error.stack);app.exit(1);});
