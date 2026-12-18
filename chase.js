/* An original perspective arcade runner, with localized audio and no external dependencies. */
(()=>{
'use strict';
const canvas=document.getElementById('chaseCanvas'),ctx=canvas.getContext('2d'),W=1000,H=570;
const by=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=a=>a[Math.floor(Math.random()*a.length)];
let theme='court',storyBackdrop='market',storyFinish=null,collected=0;
let state='ready',last=0,clock=0,distance=0,score=0,heat=28,lane=0,playerX=0,jump=0,slide=0,inv=0,travel=0,spawn=0,objects=[],callTimer=0,voiceTimer=0,muted=false,fxContext=null,voice=null,best=0;
try{best=Number(localStorage.getItem('useless-court-best')||0)||0}catch{}
by('runBest').textContent=best;
let gameGoal=420;const playerZ=2.3,road=4.55,lanes=[-2.5,0,2.5];
const proj=(x,y,z)=>{const s=470/(Math.max(-1.4,z)+5.3);return{x:W/2+x*s,y:164+(3.4-y)*s,s}};
function polygon(points,fill,stroke,line=1){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(points[i].x,points[i].y):ctx.moveTo(points[i].x,points[i].y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}}
function line(a,b,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
function quad(points,color,stroke){polygon(points.map(p=>proj(...p)),color,stroke)}
function gradient(x0,y0,x1,y1,colors){const g=ctx.createLinearGradient(x0,y0,x1,y1);colors.forEach(([s,c])=>g.addColorStop(s,c));return g}
function box(x,y,z,w,h,d,colors){const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;quad([[a,y,e],[b,y,e],[b,t,e],[a,t,e]],colors[1]);quad([[a,y,c],[a,y,e],[a,t,e],[a,t,c]],colors[2]);quad([[b,y,c],[b,y,e],[b,t,e],[b,t,c]],colors[3]||colors[2]);quad([[a,t,c],[b,t,c],[b,t,e],[a,t,e]],colors[0]);quad([[a,y,c],[b,y,c],[b,t,c],[a,t,c]],colors[1],'#231b1880')}
function ellipse(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,Math.max(.2,rx),Math.max(.2,ry),0,0,Math.PI*2);ctx.fill()}
function textShadow(str,x,y,size,fill='#fbe7bd'){ctx.save();ctx.font='bold '+size+'px Georgia';ctx.textAlign='center';ctx.fillStyle='#120c08';ctx.fillText(str,x,y+2);ctx.fillStyle=fill;ctx.fillText(str,x,y);ctx.restore()}
function scenery(){
 const lobby=distance>215,room=distance<120;
 ctx.fillStyle=gradient(0,0,0,H,[[0,'#19120e'],[.31,'#9f744a'],[1,'#34251e']]);ctx.fillRect(0,0,W,H);
 const glow=ctx.createRadialGradient(500,154,10,500,180,400);glow.addColorStop(0,'#e9bc7766');glow.addColorStop(1,'#37200d00');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
 const wall= lobby?'#b6a88e':'#704124',darkWall=lobby?'#807461':'#412719';
 // perspective ceiling and corridor walls
 quad([[-road,5.5,-1.2],[road,5.5,-1.2],[road,5.5,80],[-road,5.5,80]],'#4e3528');
 quad([[-road,0,-1.2],[-road,5.5,-1.2],[-road,5.5,80],[-road,0,80]],darkWall);
 quad([[road,0,-1.2],[road,5.5,-1.2],[road,5.5,80],[road,0,80]],wall);
 quad([[-road,0,-1.3],[road,0,-1.3],[road,0,85],[-road,0,85]],lobby?'#9b988d':'#86634a');
 let shift=travel%4;
 for(let i=20;i>=0;i--){
    let a=i*4-shift,b=a+4;if(b<=-1.1)continue;a=Math.max(a,-1.15);
    for(let col=0;col<6;col++){
      const x1=-road+col*road/3,x2=x1+road/3;
      const even=(i+col+Math.floor(travel/4))%2===0;
      let c=lobby?(even?'#b5ad98':'#ded4b9'):(even?'#93765c':'#b99a77');
      quad([[x1,0,a],[x2,0,a],[x2,0,b],[x1,0,b]],c,'#49382d');
      // thin subtle marble reflections
      if(i<4){const p=proj((x1+x2)/2,0,a+1),q=proj(x2-.1,0,b-.2);line(p,q,'#e7d6ac25',1)}
    }
    // real wood paneled walls or stone corridor.
    for(let side of [-1,1]){
      const wx=side*road,face=side===-1?'#654323':'#865a34';
      quad([[wx,0,a],[wx,2.1,a],[wx,2.1,b],[wx,0,b]],lobby?'#66513a':face,'#38281c');
      quad([[wx,2.14,a],[wx,2.25,a],[wx,2.25,b],[wx,2.14,b]],'#c19758');
      quad([[wx,4.5,a],[wx,4.67,a],[wx,4.67,b],[wx,4.5,b]],'#d5b27a');
      if(b>1&&i%2===0){
        const z=b-.1;box(side*(road-.1),0,z,.35,4.9,.28,[lobby?'#e0ceb1':'#96683e',lobby?'#b9ab91':'#744a29','#4e3824']);
        const p=proj(side*(road-.18),3.15,b-1.6);
        const light=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,Math.max(3,p.s*.7));light.addColorStop(0,'#ffdc86aa');light.addColorStop(1,'#f8a34100');ctx.fillStyle=light;ctx.beginPath();ctx.arc(p.x,p.y,p.s*.7,0,Math.PI*2);ctx.fill();ellipse(p.x,p.y,p.s*.09,p.s*.15,'#ffe8a1');
      }
      if(room&&a>0){box(side*3.84,0,a+1.2,1.22,.58,.72,['#b27842','#754521','#58331d']);box(side*3.84,.58,a+1.48,1.22,.63,.14,['#bd8854','#8a5029','#55301a']);box(side*4.38,0,a+1.2,.14,.87,.85,['#b7834b','#6e4125','#462a17']);}else if(!lobby&&i%2===0&&a>0){box(side*3.95,0,a+1.6,1.15,.52,2.6,['#a96e39','#694020','#4e2817']);box(side*4.28,.5,a+1.6,.12,.72,2.6,['#b17743','#81502e','#4a2a17']);}
    }
    if(i%2===0&&b>0){quad([[-1.1,5.18,b],[1.1,5.18,b],[1.1,5.18,b+1],[-1.1,5.18,b+1]],'#f6d59a')}
 }
 // far arch and exit
 let far=53;const door=proj(0,0,far),top=proj(0,3.7,far),sz=door.s;
 ctx.fillStyle='#2b1b12';ctx.fillRect(door.x-sz*3,top.y,sz*6,door.y-top.y);
 ctx.strokeStyle='#d1a467';ctx.lineWidth=Math.max(1,sz*.2);ctx.strokeRect(door.x-sz*3,top.y,sz*6,door.y-top.y);
 ctx.fillStyle='#3f5d38';ctx.fillRect(door.x-sz*1.8,top.y-sz*.7,sz*3.6,sz*.6);textShadow(room?'COURTROOM':lobby?'EXIT':'GRAND HALL',door.x,top.y-sz*.24,Math.max(6,sz*.45),'#fff3b5');
 // center carpet ribbon court mode
 if(!lobby){quad([[-1.02,0.007,-1.1],[1.02,0.007,-1.1],[1.02,0.007,56],[-1.02,0.007,56]],'#6a2429a8');quad([[-1.02,.008,-1.1],[-.93,.008,-1.1],[-.93,.008,56],[-1.02,.008,56]],'#c59b58');quad([[.93,.008,-1.1],[1.02,.008,-1.1],[1.02,.008,56],[.93,.008,56]],'#c59b58')}
}

function marketScenery(){
 ctx.fillStyle=gradient(0,0,0,310,[[0,'#657c91'],[.4,'#d3bb88'],[1,'#efc589']]);ctx.fillRect(0,0,W,H);ellipse(780,70,42,42,'#f7d59a');
 // Original street facades and canvas-awning stalls; perspective floor advances with the chase.
 quad([[-road,0,-1.2],[road,0,-1.2],[road,0,80],[-road,0,80]],'#7c6953');
 const shift=travel%4,colors=['#b98e5b','#a96a4c','#829477','#a8976d','#be805c'];
 for(let i=19;i>=0;i--){let a=i*4-shift,b=a+4;if(b<=-1.1)continue;a=Math.max(a,-1.15);
  for(let c=0;c<6;c++){const x=-road+c*road/3;quad([[x,0,a],[x+road/3,0,a],[x+road/3,0,b],[x,0,b]],(i+c+Math.floor(travel/4))%2?'#ae9270':'#bda482','#695741')}
  for(const side of [-1,1]){
    const x=side*5.1,col=colors[(i+Math.floor(travel/4)+(side===1?2:0))%colors.length];
    box(x,0,a+1.5,1.55,4.6,3.85,['#c4a47b',col,'#6f4b36','#a17b56']);
    const front=side*(road-.05);quad([[front,.7,a],[front,2.8,a],[front,2.8,b],[front,.7,b]],'#44362c');
    if(i%2===0){box(side*4.04,0,a+1.35,.87,.95,2.3,['#cb9a5d','#795333','#513722']);const awning=side===1?'#a84532':'#52705a';
      quad([[side*4.65,2.95,a],[side*3.48,2.7,a],[side*3.48,2.7,b],[side*4.65,2.95,b]],awning);
      for(let stripe=0;stripe<4;stripe++){const q=a+(b-a)*stripe/4;if(stripe%2===0)quad([[side*4.65,2.95,q],[side*3.48,2.7,q],[side*3.48,2.7,q+(b-a)/4],[side*4.65,2.95,q+(b-a)/4]],'#f3d5a4')}
      for(let j=0;j<4;j++){let pt=proj(side*4.0,1.04,a+.45+j*.4);ellipse(pt.x,pt.y,pt.s*.12,pt.s*.09,j%2?'#db9b3c':'#628754')}
    }
    if(i%3===0){let p=proj(side*4.5,3.4,b-1);ctx.fillStyle='#f1c781';ctx.fillRect(p.x-p.s*.43,p.y-p.s*.11,p.s*.86,p.s*.21);textShadow(side===1?'CHAI':'SNACKS',p.x,p.y+p.s*.04,Math.max(5,p.s*.1),'#3e2413')}
  }
  if(i%3===0&&b>0){let left=proj(-4.32,4.55,b),right=proj(4.32,4.55,b);line(left,right,'#4d3728',Math.max(1,left.s*.02));for(let j=1;j<7;j++){const x=-4.32+j*1.23,pt=proj(x,4.55,b);polygon([{x:pt.x-pt.s*.13,y:pt.y},{x:pt.x+pt.s*.13,y:pt.y},{x:pt.x,y:pt.y+pt.s*.22}],j%2?'#d95c39':'#eac05c')}}
 }
 const van=proj(0,0,65);ellipse(van.x,van.y,van.s*2,van.s*.22,'#6f624e77');
}
function portrait(x,y,size,type,expr='neutral'){
 ctx.save();ctx.translate(x,y);const s=size;
 ellipse(0,s*.66,s*.43,s*.09,'#100c0b77');
 const coat=type==='judge'?'#201b1d':type==='police'?'#244a69':type==='mom'?'#99494e':type==='vendor'?'#527b61':'#cb752c';
 const light=type==='judge'?'#4b4042':type==='police'?'#4d7491':type==='mom'?'#c87977':type==='vendor'?'#83a183':'#efa858';
 const skin=type==='judge'?'#e7bd9a':'#c78d63';
 const g=gradient(-s*.5,0,s*.5,0,[[0,coat],[.5,light],[1,coat]]);
 polygon([{x:-s*.29,y:-s*.08},{x:s*.29,y:-s*.08},{x:s*.40,y:s*.57},{x:-s*.40,y:s*.57}],g,'#251b17');
 for(const side of [-1,1]){const lift=side===1&&['judge','mom','police'].includes(type);const a={x:side*s*.26,y:-s*.06},b={x:side*s*.40,y:s*.22},c={x:side*s*.49,y:lift?-s*.18:s*.40};limb(a,b,s*.055,coat,light);limb(b,c,s*.048,coat,light);ellipse(c.x,c.y,s*.065,s*.07,skin);
  if(type==='judge'&&side===1){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(.4+Math.sin(clock*3)*.05);ctx.fillStyle='#c38a42';ctx.fillRect(-s*.02,-s*.27,s*.04,s*.29);ctx.fillStyle='#e4b66e';ctx.fillRect(-s*.12,-s*.3,s*.24,s*.10);ctx.restore()}
 }
 if(type==='culprit'){ctx.fillStyle='#edd19e';ctx.fillRect(-s*.12,s*.11,s*.24,s*.17);ctx.font='bold '+s*.07+'px Arial';ctx.textAlign='center';ctx.fillStyle='#7a461c';ctx.fillText('SNACK',0,s*.22)}
 if(type==='judge'){polygon([{x:-s*.14,y:-s*.09},{x:s*.14,y:-s*.09},{x:s*.07,y:s*.20},{x:-s*.07,y:s*.20}],'#e6dccd')}
 // Head sculpted with highlights, ears, hair and expressive brows.
 ellipse(0,-s*.1,s*.09,s*.11,skin);
 const hg=ctx.createRadialGradient(-s*.08,-s*.44,0,0,-s*.31,s*.28);hg.addColorStop(0,'#f1c49b');hg.addColorStop(.75,skin);hg.addColorStop(1,'#9f6544');ellipse(0,-s*.30,s*.205,s*.25,hg);
 ellipse(-s*.20,-s*.29,s*.045,s*.062,skin);ellipse(s*.20,-s*.29,s*.045,s*.062,skin);
 if(type==='judge'){ellipse(0,-s*.46,s*.25,s*.22,'#c9c1b5');for(let i=-3;i<=3;i++)ellipse(i*s*.063,-s*.43,s*.046,s*.17,i%2?'#e1d9cc':'#f0e8db');ellipse(0,-s*.27,s*.19,s*.23,hg)}
 else if(type==='police'){ellipse(0,-s*.51,s*.26,s*.09,'#172b43');ellipse(0,-s*.54,s*.22,s*.13,'#294e72');ellipse(0,-s*.48,s*.20,s*.027,'#e2bd75')}
 else if(type==='mom'){ellipse(0,-s*.49,s*.24,s*.16,'#372821');ellipse(-s*.18,-s*.30,s*.066,s*.24,'#372821');ellipse(s*.18,-s*.30,s*.066,s*.24,'#372821');ellipse(0,-s*.4,s*.022,s*.025,'#a82f36')}
 else{ellipse(0,-s*.48,s*.21,s*.125,'#382b23');ellipse(-s*.12,-s*.45,s*.095,s*.08,'#382b23')}
 for(let k of [-1,1]){ellipse(k*s*.075,-s*.31,s*.049,s*.026,'#f4e9d8');ellipse(k*s*.075+Math.sin(clock*.75)*s*.012,-s*.31,s*.018,s*.022,'#302c24');line({x:k*s*.07-s*.052,y:-s*.375+(expr==='angry'?k*s*.02:0)},{x:k*s*.07+s*.052,y:-s*.375-(expr==='angry'?k*s*.02:0)},'#4b2f22',s*.015)}
 ellipse(0,-s*.25,s*.027,s*.04,'#a96b4b');if(expr==='shock')ellipse(0,-s*.16,s*.043,s*.047,'#5c2f25');else line({x:-s*.047,y:-s*.16},{x:s*.048,y:-s*.16+(expr==='angry'?-s*.009:s*.009)},'#5a3327',s*.014);
 if(type==='police'){ellipse(0,-s*.205,s*.08,s*.017,'#35251d')}
 ctx.restore()
}
function drawStoryScene(){
 const scene=storyBackdrop;travel=0;distance=0;
 if(scene==='market'||scene==='news'||scene==='ending'){
   marketScenery();ctx.fillStyle='#2b1b0b44';ctx.fillRect(0,0,W,H);
   // street stall counter, samosas, original animated cast
   ctx.fillStyle=gradient(620,235,925,490,[[0,'#725039'],[.5,'#a86e3b'],[1,'#513323']]);ctx.fillRect(632,345,310,135);ctx.strokeStyle='#dfac69';ctx.lineWidth=4;ctx.strokeRect(632,345,310,135);ctx.fillStyle='#edc57a';ctx.fillRect(630,338,314,13);
   for(let i=0;i<6;i++)polygon([{x:658+i*46,y:336},{x:680+i*46,y:301},{x:701+i*46,y:336}],gradient(650,300,700,337,[[0,'#f9d76c'],[.5,'#d48b2e'],[1,'#8e4e18']]),'#80531e');
   portrait(665,282,160,'vendor','shock');portrait(815,360,195,'culprit','shock');portrait(934,300,145,'police','angry');
   if(scene==='ending'){textShadow('₹10',788,205,73,'#ffe397')}
 }else if(scene==='court'){
   scenery();const back=gradient(550,115,950,490,[[0,'#6a4229'],[.5,'#885c32'],[1,'#362016']]);ctx.fillStyle=back;ctx.fillRect(566,110,400,360);ctx.strokeStyle='#c18b49';ctx.lineWidth=7;ctx.strokeRect(566,110,400,360);
   ctx.fillStyle='#3b2519';ctx.beginPath();ctx.ellipse(766,193,111,125,0,Math.PI,2*Math.PI);ctx.fill();textShadow('⚖',766,175,55,'#eec16c');portrait(770,257,195,'judge','angry');ctx.fillStyle=gradient(560,290,940,390,[[0,'#be884a'],[.4,'#81502c'],[1,'#50301c']]);ctx.fillRect(588,311,354,104);ctx.strokeStyle='#d5a86a';ctx.lineWidth=5;ctx.strokeRect(595,316,340,92);textShadow('YOUR HONOUR',766,367,22);portrait(880,445,140,'culprit','shock')
 }else{
   ctx.fillStyle=gradient(0,0,0,H,[[0,'#243039'],[.55,'#617178'],[1,'#242d32']]);ctx.fillRect(0,0,W,H);for(let r=0;r<8;r++)for(let col=0;col<12;col++){ctx.strokeStyle='#28383b';ctx.lineWidth=2;ctx.strokeRect(col*92+(r%2?46:0)-46,r*48,92,48)}
   polygon([{x:0,y:390},{x:W,y:390},{x:W,y:H},{x:0,y:H}],gradient(0,390,0,H,[[0,'#565a58'],[1,'#252b2d']]));
   ctx.fillStyle='#121b20';ctx.fillRect(615,60,349,352);ctx.strokeStyle='#98a4a6';ctx.lineWidth=6;ctx.strokeRect(615,60,349,352);ctx.fillStyle='#b8bcb5';ctx.fillRect(691,98,90,14);textShadow('CELL 10',791,48,24);
   portrait(732,318,183,'culprit','shock');portrait(871,319,178,'mom','angry');
   for(let x=630;x<960;x+=54){ctx.fillStyle=gradient(x,0,x+12,0,[[0,'#26363e'],[.5,'#a3b3b5'],[1,'#37474e']]);ctx.fillRect(x,62,12,352)}ctx.fillStyle='#687c83';ctx.fillRect(615,182,349,8);ctx.fillRect(615,360,349,8);
   if(scene==='chai'){ctx.fillStyle='#744b32';ctx.fillRect(681,399,212,72);ctx.fillStyle='#b48d5d';ctx.fillRect(673,390,228,15);ellipse(780,390,52,15,'#6a4126');ctx.fillStyle='#e8d5b5';ctx.fillRect(754,349,49,41);ellipse(778,349,24,7,'#c18c64');ctx.strokeStyle='#e1d0a9';ctx.lineWidth=6;ctx.beginPath();ctx.arc(807,365,13,-Math.PI*.5,Math.PI*.5);ctx.stroke();for(let i=0;i<4;i++){const t=clock*26+i*12;ctx.strokeStyle='#dfddd0'+(i%2?'77':'aa');ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(768+i*7,342-t%30);ctx.quadraticCurveTo(758+i*8,332-t%30,774+i*8,322-t%30);ctx.stroke()}}
 }
 const dark=ctx.createRadialGradient(740,240,90,740,240,530);dark.addColorStop(0,'#0000');dark.addColorStop(1,'#09070688');ctx.fillStyle=dark;ctx.fillRect(0,0,W,H)
}
function object(o){const x=lanes[o.lane+1],z=o.z;if(z<-1.3||z>63)return;
 if(o.type==='snack'){const p=proj(x,1.08+Math.sin(clock*6+z)*.12,z),r=p.s*.27;ellipse(p.x,p.y+r*2.5,r,Math.max(1,r*.16),'#1a100c55');ctx.save();ctx.translate(p.x,p.y);ctx.scale(.35+.65*Math.abs(Math.sin(clock*4+z)),1);const coin=ctx.createRadialGradient(-r*.3,-r*.3,0,0,0,r);coin.addColorStop(0,'#fff5ab');coin.addColorStop(.55,'#ffc44c');coin.addColorStop(1,'#ad6a12');ellipse(0,0,r,r,coin);ctx.strokeStyle='#edb644';ctx.lineWidth=r*.11;ctx.stroke();ctx.font='bold '+r*1.1+'px Georgia';ctx.textAlign='center';ctx.fillStyle='#8d4917';ctx.fillText('§',0,r*.36);ctx.restore();return}
 const p=proj(x,0,z);ellipse(p.x,p.y,p.s*.84,p.s*.13,'#180e0b6e');
 if(o.type==='bench'){box(x,0,z,1.72,.16,.65,['#bb8044','#71451e','#4f321b']);box(x,.13,z,1.7,.55,.15,['#9f683c','#6b4229','#57351f']);box(x,.55,z,1.82,.12,.75,['#c79456','#764826','#523222']);box(x,.66,z+.29,1.8,.32,.11,['#bc8050','#8e5833','#55351d']);const q=proj(x,1.14,z);textShadow('JUMP',q.x,q.y,Math.max(8,p.s*.14),'#f3dd8f')}
 else if(o.type==='cart'){box(x,0,z,1.5,1.14,.8,['#9e7947','#6b4a31','#433222']);box(x,.9,z,1.32,.37,.7,['#e8d5a5','#ae9878','#6d5a47']);for(let t=-1;t<=1;t++){let q=proj(x+t*.43,.14,z-.43);ellipse(q.x,q.y,q.s*.13,q.s*.13,'#252525');ellipse(q.x,q.y,q.s*.05,q.s*.05,'#a19685')}const q=proj(x,1.55,z);textShadow('DODGE',q.x,q.y,Math.max(8,p.s*.14),'#ffd0ad')}
 else{box(x-.84,0,z,.11,2.45,.18,['#b58b4d','#806337','#503d27']);box(x+.84,0,z,.11,2.45,.18,['#b58b4d','#806337','#503d27']);box(x,1.05,z,1.8,.25,.2,['#e4b84c','#c33c34','#742720']);const q=proj(x,1.7,z);textShadow('SLIDE',q.x,q.y,Math.max(8,p.s*.14),'#ffd4a7')}
}
// Running figures rendered with shaded joints and animated limbs. Every position is responsive to camera depth.
function limb(a,b,r,color,highlight){ctx.lineCap='round';ctx.strokeStyle='#16120f';ctx.lineWidth=r*2+2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=r*2;ctx.stroke();if(highlight){ctx.strokeStyle=highlight;ctx.lineWidth=r*.65;ctx.stroke()}ctx.lineCap='butt'}
function actor(x,z,type,phase,up=0,isSlide=false){
 const p=proj(x,up,z),s=p.s,ground=proj(x,0,z),t=clock*12+phase;
 const run=state==='running'?Math.sin(t):Math.sin(clock*2+phase)*.25;
 const bob=isSlide?0:Math.abs(run)*.065;
 const h=isSlide?.81:1.77,baseY=p.y-bob*s;
 ellipse(ground.x,ground.y+2,s*.44,s*.105,'#170e0c69');
 ctx.save();ctx.translate(p.x,baseY);if(isSlide)ctx.rotate(-.12);
 const coat=type==='culprit'?'#db8430':type==='police'?'#1c3959':'#262223',coatLight=type==='culprit'?'#f7b356':type==='police'?'#395a7b':'#494244',pants=type==='culprit'?'#aa551f':type==='police'?'#20364c':'#1f1a1a',skin=type==='judge'?'#f0c6a1':'#c68d63';
 const top=-s*h,hips=-s*h*.46,shoulder=-s*h*.72,waist=hips-3,armR=s*.077,legR=s*.103;
 if(type==='judge'){// flying robe
    polygon([{x:-s*.33,y:shoulder},{x:s*.32,y:shoulder},{x:s*.49,y:hips+s*.43},{x:-s*.46,y:hips+s*.45}],gradient(-s*.4,0,s*.4,0,[[0,'#0c0c0e'],[.45,'#403a3d'],[1,'#171518']]),'#151013');
 }
 for(let side of [-1,1]){const motion=run*side;let knee={x:side*s*.15+motion*s*.035,y:hips+(h*.23-motion*.10)*s},foot={x:side*s*.19-motion*s*.055,y:isSlide?-s*.10:Math.min(0,-Math.max(0,motion)*s*.20)};limb({x:side*s*.13,y:hips},knee,legR,pants,coatLight+'55');limb(knee,foot,legR*.78,pants);ellipse(foot.x,foot.y,s*.13,s*.07,'#1c1613')}
 for(let side of [-1,1]){let armSwing=Math.sin(t+Math.PI*(side>0?1:0));if(type==='judge'&&side===1)armSwing=.9;const a={x:side*s*.25,y:shoulder+s*.02},b={x:side*(s*.38+armSwing*s*.1),y:shoulder+s*(.24-armSwing*.09)},c={x:side*(s*.31+armSwing*s*.09),y:b.y-s*(.17+armSwing*.1)};limb(a,b,armR,coat,coatLight);limb(b,c,armR*.85,coat,coatLight);ellipse(c.x,c.y,s*.086,s*.096,skin);
   if(type==='judge'&&side===1){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(.5+Math.sin(t)*.28);ctx.fillStyle='#c0853b';ctx.fillRect(-s*.032,-s*.35,s*.064,s*.35);ctx.fillStyle='#d5a35b';ctx.fillRect(-s*.18,-s*.40,s*.36,s*.13);ctx.strokeStyle='#80532b';ctx.lineWidth=2;ctx.strokeRect(-s*.18,-s*.40,s*.36,s*.13);ctx.restore()}
 }
 // tapered torso, back seams and police belt
 polygon([{x:-s*.23,y:shoulder-s*.035},{x:s*.23,y:shoulder-s*.035},{x:s*.19,y:hips},{x:-s*.19,y:hips}],gradient(-s*.26,0,s*.26,0,[[0,coat],[.48,coatLight],[1,coat]]),'#231d19');
 line({x:0,y:shoulder},{x:0,y:hips},type==='culprit'?'#a65c29':'#111a23',Math.max(1,s*.016));
 if(type==='culprit'){ctx.fillStyle='#fae0a4';ctx.fillRect(-s*.13,shoulder+s*.1,s*.26,s*.21);ctx.fillStyle='#6f4826';ctx.font='bold '+s*.10+'px Arial';ctx.textAlign='center';ctx.fillText('CON',0,shoulder+s*.23)}
 if(type==='police'){ctx.fillStyle='#141921';ctx.fillRect(-s*.2,waist-s*.05,s*.4,s*.09);ctx.fillStyle='#d9be7f';ctx.font='bold '+s*.105+'px Arial';ctx.textAlign='center';ctx.fillText('POLICE',0,shoulder+s*.20)}
 if(type==='judge'){polygon([{x:-s*.11,y:shoulder},{x:s*.11,y:shoulder},{x:s*.06,y:shoulder+s*.27},{x:-s*.06,y:shoulder+s*.27}],'#dbd3c3')}
 // neck, rounded head with shaded hair, wig or cap
 ellipse(0,shoulder-s*.065,s*.09,s*.12,skin);
 const headY=top+s*.15,r=s*.17;
 const headG=ctx.createRadialGradient(-r*.35,headY-r*.25,0,0,headY,r*1.2);headG.addColorStop(0,'#e5b58b');headG.addColorStop(1,'#9c6545');ellipse(0,headY,r,r*1.13,headG);
 if(type==='judge'){ellipse(0,headY-s*.05,s*.2,s*.18,'#c9c2b4');for(let i=-2;i<=2;i++)ellipse(i*s*.073,headY-s*.04,s*.044,s*.18, i%2?'#dcd4c5':'#f0e7d5')}
 else if(type==='police'){ellipse(0,headY-r*.45,s*.22,s*.09,'#182b3f');ellipse(0,headY-r*.68,s*.18,s*.11,'#314c69');ctx.fillStyle='#101c29';ctx.fillRect(-s*.2,headY-r*.37,s*.4,s*.042)}
 else{ellipse(0,headY-r*.40,r*.96,r*.73,'#2a211c');}
 ctx.restore();
 const label=type==='culprit'?'YOU':type==='police'?'POLICE':'JUDGE';const center=proj(x,up+h+.18,z);ctx.font='700 '+clamp(s*.16,10,16)+'px Arial';ctx.textAlign='center';const tw=ctx.measureText(label).width+12;ctx.fillStyle=type==='culprit'?'#f1bb61':'#211b16dd';ctx.fillRect(center.x-tw/2,center.y-14,tw,19);ctx.fillStyle=type==='culprit'?'#38200e':'#ffe2b0';ctx.fillText(label,center.x,center.y);
}
function draw(){
 if(state==='story'){drawStoryScene();return}
 if(theme==='market')marketScenery();else scenery();
 // depth-order all entities, including pursuing judge and police.
 const up=jump>0?Math.sin((1-jump/.83)*Math.PI)*1.25:0;
 const pursuerZ=-.28+heat*.019;
 const entities=objects.filter(o=>o.z>-1.4).map(o=>({z:o.z,fn:()=>object(o)}));
 entities.push({z:playerZ,fn:()=>actor(playerX,playerZ,'culprit',0,up,slide>0)});
 entities.push({z:pursuerZ,fn:()=>actor(clamp(playerX*.28-1.3,-3.1,3.1),pursuerZ,'police',2.1)});
 if(theme!=='market')entities.push({z:pursuerZ-.4,fn:()=>actor(clamp(playerX*.22+1.35,-3.1,3.1),pursuerZ-.4,'judge',4.2)});
 entities.sort((a,b)=>b.z-a.z);entities.forEach(v=>v.fn());
 // cinematic edge vignette
 const vignette=ctx.createRadialGradient(W/2,H*.45,W*.28,W/2,H*.53,W*.72);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#150b08b0');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
 if(inv>0&&Math.floor(inv*10)%2===0){ctx.fillStyle='#d93f3024';ctx.fillRect(0,0,W,H)}
}
function playVoice(key){if(muted)return;try{if(voice)voice.pause();voice=new Audio(audioAssets['game-audio/'+key+'.mp3']);voice.volume=.75;voice.play().catch(()=>{})}catch{}}
function beep(type){if(muted)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!fxContext)fxContext=new AC();if(fxContext.state==='suspended')fxContext.resume().catch(()=>{});const o=fxContext.createOscillator(),g=fxContext.createGain(),now=fxContext.currentTime;o.type=type==='hit'?'triangle':'sine';o.frequency.setValueAtTime(type==='hit'?120:550,now);o.frequency.exponentialRampToValueAtTime(type==='hit'?50:970,now+.14);g.gain.setValueAtTime(.15,now);g.gain.exponentialRampToValueAtTime(.001,now+.21);o.connect(g);g.connect(fxContext.destination);o.start();o.stop(now+.23)}catch{}}
function call(s){by('gameCallout').textContent=s;by('gameCallout').classList.add('show');callTimer=1.7}
function hud(){by('runScore').textContent=Math.floor(score+distance*2);by('runDistance').textContent=Math.floor(distance)+' / '+gameGoal+' m';by('runProgress').style.width=clamp(distance/gameGoal*100,0,100)+'%';by('runHeat').textContent=Math.max(0,Math.round((100-heat)/12))+' m';by('heatProgress').style.width=clamp(heat,0,100)+'%'}
function newRow(z){const blocked=rand([-1,0,1]),types=['bench','cart','barrier'];objects.push({lane:blocked,z,type:rand(types),checked:false});const open=rand([-1,0,1].filter(n=>n!==blocked));objects.push({lane:open,z:z+.6,type:'snack',checked:false});if(distance>130&&Math.random()<.34){const spare=[-1,0,1].find(n=>n!==blocked&&n!==open);objects.push({lane:spare,z,type:rand(types),checked:false})}}
function start(opts={}){theme=opts.theme||'court';gameGoal=opts.goal||420;storyFinish=opts.onFinish||null;collected=0;state='running';distance=0;score=0;heat=28;lane=0;playerX=0;jump=0;slide=0;inv=0;travel=0;spawn=0;callTimer=0;voiceTimer=8;objects=[];newRow(20);newRow(35);newRow(49);by('gameBrief').hidden=true;by('gameEnd').hidden=true;by('gamePaused').hidden=true;by('gamePause').disabled=false;by('gamePause').textContent='Ⅱ Pause';hud();call(theme==='market'?'STOP! THAT IS MY SAMOSA!':'ORDER! GET BACK HERE!');playVoice(theme==='market'?'police':'order');beep('snack');canvas.focus?.()}
function stop(win){state='ended';const result=Math.floor(score+distance*2);if(storyFinish){const finish=storyFinish;storyFinish=null;by('gamePause').disabled=true;by('gameCallout').classList.remove('show');if(voice)voice.pause();finish({win,score:result,distance:Math.floor(distance),collected});return}if(result>best){best=result;by('runBest').textContent=best;try{localStorage.setItem('useless-court-best',best)}catch{}}by('gamePause').disabled=true;by('gameCallout').classList.remove('show');by('gameEnd').hidden=false;by('endEyebrow').textContent=win?'COURT ADJOURNED':'CASE REOPENED';by('endTitle').textContent=win?'You escaped!':'Caught!';by('endText').textContent=win?'The judge has filed a complaint against your unusually fast legs. You live to dodge another verdict.':'The judge caught you. Your new sentence is twenty cups of chai and a dramatic apology.';by('endScore').textContent=result;by('endDistance').textContent=Math.floor(distance)+' m';playVoice(win?'win':'caught')}
function action(kind){if(state!=='running')return;if(kind==='left')lane=Math.max(-1,lane-1);if(kind==='right')lane=Math.min(1,lane+1);if(kind==='jump'&&jump<=0&&slide<=0){jump=.83;beep('snack')}if(kind==='slide'&&slide<=0&&jump<=0)slide=.83}
function pause(){if(state==='running'){state='paused';if(voice)voice.pause();by('gamePaused').hidden=false;by('gamePause').textContent='▶ Resume'}else if(state==='paused'){state='running';by('gamePaused').hidden=true;by('gamePause').textContent='Ⅱ Pause'}}
function tick(dt){
 const speed=10+Math.min(distance/90,4.7);const before=distance;distance+=speed*1.44*dt;travel+=speed*dt;if(theme==='court'&&before<120&&distance>=120)call('COURTHOUSE CORRIDOR');if(theme==='court'&&before<215&&distance>=215)call('GRAND HALL — KEEP RUNNING!');
 playerX+=(lanes[lane+1]-playerX)*Math.min(1,dt*10);
 jump=Math.max(0,jump-dt);slide=Math.max(0,slide-dt);inv=Math.max(0,inv-dt);
 for(const o of objects){o.z-=speed*dt;if(!o.checked&&o.z<playerZ+.35&&o.z>playerZ-.9){o.checked=true;const same=Math.abs(playerX-lanes[o.lane+1])<.91;if(!same)continue;if(o.type==='snack'){score+=120;collected++;heat=Math.max(10,heat-8);call('+120 GOLDEN SNACKS');beep('snack');o.z=-3;continue}
 const safe=(o.type==='bench'&&jump>.12&&jump<.72)||(o.type==='barrier'&&slide>.05);if(safe){score+=45;call('NICE ESCAPE!');beep('snack')}else if(!inv){heat=Math.min(100,heat+26);inv=1.04;call(theme==='market'?'THE POLICE ARE CLOSING IN!':'THE JUDGE IS CLOSING IN!');beep('hit');by('gameFrame').classList.remove('shake');void by('gameFrame').offsetWidth;by('gameFrame').classList.add('shake')}}
 }
 objects=objects.filter(o=>o.z>-1.5);spawn+=speed*dt;if(spawn>13){spawn-=13;newRow(50)}
 heat=Math.max(10,heat-dt*.7);voiceTimer-=dt;if(voiceTimer<=0){voiceTimer=10;playVoice(rand(['police','objection']));call(rand(theme==='market'?['STOP RIGHT THERE!','THE SAMOSA IS EVIDENCE!']:['OBJECTION!','STOP RIGHT THERE!','THE JUDGE IS FURIOUS!']))}
 if(callTimer>0){callTimer-=dt;if(callTimer<=0)by('gameCallout').classList.remove('show')}
 hud();if(heat>=99.9)stop(false);else if(distance>=gameGoal){distance=gameGoal;hud();stop(true)}
}
function loop(ts){const dt=Math.min(.04,(ts-last)/1000||0);last=ts;if(state!=='paused'&&state!=='ended')clock+=dt;if(state==='running')tick(dt);draw();requestAnimationFrame(loop)}
by('runStart').onclick=()=>start();by('runAgain').onclick=()=>start();by('gamePause').onclick=pause;by('gameResume').onclick=pause;
by('gameSound').onclick=()=>{muted=!muted;by('gameSound').setAttribute('aria-pressed',String(!muted));by('gameSound').textContent=muted?'♫ Off':'♫ On';if(muted&&voice)voice.pause()};
[['moveLeft','left'],['moveRight','right'],['jumpRun','jump'],['slideRun','slide']].forEach(([id,key])=>by(id).addEventListener('click',()=>action(key)));
document.addEventListener('keydown',e=>{if(state!=='running'&&state!=='paused')return;if(document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const k=e.key.toLowerCase(),keys={arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowup:'jump',w:'jump',' ':'jump',arrowdown:'slide',s:'slide'};if(keys[k]){e.preventDefault();if(!e.repeat)action(keys[k])}else if(k==='p'||k==='escape'){e.preventDefault();if(!e.repeat)pause()}});
let touch=null;canvas.addEventListener('pointerdown',e=>{touch={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointerup',e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))action(dx>0?'right':'left');else if(Math.abs(dy)>23)action(dy<0?'jump':'slide')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='running')pause()});
window.pauseCourtEscape=()=>{if(state==='running')pause()};
window.startCourtEscape=()=>{window.openArcadeMode?.();window.scrollTo({top:0,behavior:'smooth'});start()};
window.launchStoryChase=(options)=>{if(voice)voice.pause();start(options)};
window.showStoryBackdrop=(scene)=>{if(voice)voice.pause();storyFinish=null;storyBackdrop=scene;state='story';by('gameBrief').hidden=true;by('gameEnd').hidden=true;by('gamePaused').hidden=true;by('gamePause').disabled=true;by('gameCallout').classList.remove('show')};
window.showArcadeBackdrop=()=>{if(voice)voice.pause();storyFinish=null;theme='court';state='ready';distance=0;score=0;heat=28;gameGoal=420;objects=[{lane:-1,z:12,type:'bench'},{lane:1,z:18,type:'cart'},{lane:0,z:15,type:'snack'},{lane:-1,z:29,type:'barrier'},{lane:1,z:34,type:'snack'}];by('gameBrief').hidden=false;by('gameEnd').hidden=true;by('gamePaused').hidden=true;by('gamePause').disabled=true;hud()};
objects=[{lane:-1,z:12,type:'bench'},{lane:1,z:18,type:'cart'},{lane:0,z:15,type:'snack'},{lane:-1,z:29,type:'barrier'},{lane:1,z:34,type:'snack'}];hud();requestAnimationFrame(loop);
})();
