import * as THREE from 'three';


/* Hand-painted glam portrait, drawn with canvas paths and gradients. Design space 1024x1280. */
const PW=1024,PH=1280;
const rgbOf=h=>{h=h.replace('#','');return [parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)];};
const mixc=(a,b,t)=>{const A=rgbOf(a),B=rgbOf(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const rgba=(h,a)=>{const c=rgbOf(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';};
const mir=p=>[PW-p[0],p[1]];
function crom(pts,n){
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    for(let j=0;j<n;j++){
      const t=j/n,t2=t*t,t3=t2*t;
      out.push([
        .5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
        .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);
    }
  }
  out.push(pts[pts.length-1]);return out;
}
const HAIRS={
  gold:{root:'#7a5224',mid:'#d4a455',tip:'#f0cd8a',hi:'#fff1c6',lo:'#4e3314',brow:'#8a6030'},
  rose:{root:'#7d3320',mid:'#c9693f',tip:'#ea9f6e',hi:'#ffd8b8',lo:'#4a1c10',brow:'#8a4a2e'},
  night:{root:'#0a070c',mid:'#201318',tip:'#38222a',hi:'#8a6676',lo:'#030204',brow:'#1d1114'},
  caramel:{root:'#33200f',mid:'#7e4d29',tip:'#bb8049',hi:'#efc592',lo:'#1f1208',brow:'#4a2c17'}
};
const SKIN={a:'#f8d9c6',b:'#efbea5',c:'#dca58b',deep:'#c98a70'};

function newCanvas(){const c=document.createElement('canvas');c.width=PW;c.height=PH;return c;}
function fadeBottom(ctx){
  ctx.save();ctx.globalCompositeOperation='destination-out';
  const g=ctx.createLinearGradient(0,960,0,1190);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,1)');
  ctx.fillStyle=g;ctx.fillRect(0,960,PW,PH-960);ctx.restore();
}
function poly(ctx,pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();}

function ringlet(ctx,x,y,r,H,angle){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(-r*.9,r*.5);
  ctx.bezierCurveTo(-r*1.4,-r*.8,r*.4,-r*1.5,r*.95,-r*.35);
  ctx.bezierCurveTo(r*1.35,r*.75,-r*.75,r*1.35,-r*.72,r*.12);
  ctx.bezierCurveTo(-r*.68,-r*.58,r*.35,-r*.72,r*.45,-r*.08);
  ctx.strokeStyle=rgba(H.lo,.48);ctx.lineWidth=5;ctx.lineCap='round';ctx.stroke();
  ctx.translate(-2,-2);
  ctx.strokeStyle=rgba(H.hi,.68);ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
}

/* hair lock between two edge polylines (top to bottom), with flowing strands */
function lock(ctx,outer,inner,H,opt){
  const n=Math.min(outer.length,inner.length);
  const poly_=[];for(let i=0;i<n;i++)poly_.push(outer[i]);for(let i=n-1;i>=0;i--)poly_.push(inner[i]);
  const g=ctx.createLinearGradient(0,opt.y0,0,opt.y1);
  g.addColorStop(0,H.root);g.addColorStop(.28,H.mid);g.addColorStop(.75,mixc(H.mid,H.tip,.6));g.addColorStop(1,H.tip);
  ctx.save();poly(ctx,poly_);ctx.fillStyle=g;ctx.fill();ctx.clip();
  // cross-lock shading: darker toward the outer side and under the part
  const sg=ctx.createLinearGradient(opt.sx0,0,opt.sx1,0);sg.addColorStop(0,rgba(H.lo,opt.shadeOuter||.35));sg.addColorStop(.5,rgba(H.lo,0));sg.addColorStop(1,rgba(H.lo,opt.shadeInner||.15));
  ctx.fillStyle=sg;ctx.fillRect(0,0,PW,PH);
  const m=opt.strands||70;
  let seed=opt.seed||1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let k=0;k<m;k++){
    const u=(k+rnd()*.8)/m,ph=rnd()*6.28,amp=9+rnd()*12,fr=.026+rnd()*.014;
    const line=[];
    for(let i=0;i<n;i++){
      const x=outer[i][0]+(inner[i][0]-outer[i][0])*u,y=outer[i][1]+(inner[i][1]-outer[i][1])*u;
      line.push([x+Math.sin(y*fr+ph)*amp,y]);
    }
    ctx.beginPath();line.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    const light=rnd()>.42;
    ctx.strokeStyle=light?rgba(H.hi,.14+rnd()*.3):rgba(H.lo,.12+rnd()*.22);
    ctx.lineWidth=1+rnd()*3.2;ctx.lineCap='round';ctx.stroke();
  }
  for(let y=235,row=0;y<1190;y+=190,row++){
    const i=Math.min(n-1,Math.round((y-90)/1190*n));
    const u=row%2?.3:.72;
    const x=outer[i][0]+(inner[i][0]-outer[i][0])*u;
    ringlet(ctx,x,y,18+(row%3)*2,H,row%2?.2:-.2);
  }
  // broad glossy ribbon highlight following the wave
  for(let r=0;r<(opt.ribbons||2);r++){
    const u=.25+r*.38+(opt.seed%3)*.03,line=[];
    for(let i=0;i<n;i++)line.push([outer[i][0]+(inner[i][0]-outer[i][0])*u+Math.sin(outer[i][1]*.011+r)*8,outer[i][1]]);
    const lg=ctx.createLinearGradient(0,opt.y0,0,opt.y1);lg.addColorStop(0,rgba(H.hi,0));lg.addColorStop(.3,rgba(H.hi,.55));lg.addColorStop(.7,rgba(H.hi,.3));lg.addColorStop(1,rgba(H.hi,0));
    ctx.beginPath();line.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
    ctx.strokeStyle=lg;ctx.lineWidth=22;ctx.lineCap='round';ctx.globalAlpha=.55;ctx.stroke();
    ctx.lineWidth=8;ctx.globalAlpha=.8;ctx.stroke();ctx.globalAlpha=1;
  }
  ctx.restore();
}

function drawBack(ctx,L){
  const H=HAIRS[L.hair];ctx.clearRect(0,0,PW,PH);
  // voluminous hair behind the head and shoulders
  const outerL=crom([[512,96],[330,120],[190,250],[118,470],[100,760],[128,1020],[96,1280]],14);
  const innerL=crom([[512,150],[470,200],[400,320],[378,560],[392,900],[360,1100],[340,1280]],14);
  lock(ctx,outerL,innerL,H,{y0:90,y1:1280,sx0:90,sx1:512,seed:3,strands:90,ribbons:3,shadeOuter:.4,shadeInner:.1});
  const outerR=outerL.map(mir),innerR=innerL.map(mir);
  lock(ctx,outerR,innerR,H,{y0:90,y1:1280,sx0:934,sx1:512,seed:7,strands:90,ribbons:3,shadeOuter:.4,shadeInner:.1});
  // fill the centre behind the neck so no gap shows
  const g=ctx.createLinearGradient(0,150,0,1280);g.addColorStop(0,mixc(H.root,H.lo,.4));g.addColorStop(.4,mixc(H.mid,H.lo,.65));g.addColorStop(1,H.lo);
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(380,150);ctx.lineTo(644,150);ctx.lineTo(660,1280);ctx.lineTo(364,1280);ctx.closePath();ctx.fill();
  fadeBottom(ctx);
}

function skinGrad(ctx,x0,y0,x1,y1){const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,SKIN.a);g.addColorStop(.6,SKIN.b);g.addColorStop(1,SKIN.c);return g;}

function drawFace(ctx,L){
  const H=HAIRS[L.hair];ctx.clearRect(0,0,PW,PH);
  // --- neck, shoulders ---
  const R=[[584,790],[584,930],[598,1000],[690,1050],[850,1100],[1024,1160],[1024,1280]];
  ctx.beginPath();ctx.moveTo(440,790);R.forEach(p=>ctx.lineTo(p[0],p[1]));ctx.lineTo(0,1280);ctx.lineTo(0,1160);
  R.slice(0,6).reverse().forEach(p=>{const m=mir(p);ctx.lineTo(m[0],m[1]);});ctx.closePath();
  // rebuild with smooth curves instead
  ctx.beginPath();ctx.moveTo(440,780);
  ctx.bezierCurveTo(442,930,434,990,350,1042);ctx.bezierCurveTo(250,1090,110,1110,0,1170);ctx.lineTo(0,1280);ctx.lineTo(1024,1280);ctx.lineTo(1024,1170);
  ctx.bezierCurveTo(914,1110,774,1090,674,1042);ctx.bezierCurveTo(590,990,582,930,584,780);ctx.closePath();
  let g=ctx.createLinearGradient(0,780,0,1280);g.addColorStop(0,SKIN.c);g.addColorStop(.18,SKIN.b);g.addColorStop(1,SKIN.a);
  ctx.fillStyle=g;ctx.fill();
  // neck shadow under the chin and soft side shading
  ctx.save();ctx.clip();
  g=ctx.createRadialGradient(512,900,20,512,905,170);g.addColorStop(0,rgba('#8a4f3d',.55));g.addColorStop(1,rgba('#8a4f3d',0));ctx.fillStyle=g;ctx.fillRect(300,780,424,330);
  [-1,1].forEach(s=>{g=ctx.createLinearGradient(512+s*70,0,512+s*150,0);g.addColorStop(0,rgba('#9a5c48',0));g.addColorStop(1,rgba('#9a5c48',.35));ctx.fillStyle=g;ctx.fillRect(s>0?582:360,800,s>0?150:152,200);});
  // collarbones
  ctx.lineCap='round';
  [-1,1].forEach(s=>{
    ctx.beginPath();ctx.moveTo(512+s*40,1068);ctx.bezierCurveTo(512+s*120,1058,512+s*190,1074,512+s*260,1098);
    ctx.strokeStyle=rgba('#a0624c',.28);ctx.lineWidth=6;ctx.stroke();
    ctx.beginPath();ctx.moveTo(512+s*46,1078);ctx.bezierCurveTo(512+s*120,1070,512+s*190,1086,512+s*258,1108);
    ctx.strokeStyle=rgba('#fff2e6',.35);ctx.lineWidth=4;ctx.stroke();
  });
  // shoulder highlight
  g=ctx.createRadialGradient(512,1130,10,512,1130,330);g.addColorStop(0,rgba('#fff0e2',.35));g.addColorStop(1,rgba('#fff0e2',0));ctx.fillStyle=g;ctx.fillRect(0,1000,PW,280);
  ctx.restore();
  // satin gown
  ctx.beginPath();ctx.moveTo(0,1214);ctx.bezierCurveTo(200,1176,380,1188,470,1222);ctx.bezierCurveTo(490,1232,502,1246,512,1250);
  ctx.bezierCurveTo(522,1246,534,1232,554,1222);ctx.bezierCurveTo(644,1188,824,1176,1024,1214);ctx.lineTo(1024,1280);ctx.lineTo(0,1280);ctx.closePath();
  g=ctx.createLinearGradient(0,1180,0,1280);g.addColorStop(0,'#2a1a22');g.addColorStop(1,'#0a0608');ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();g=ctx.createLinearGradient(200,1190,420,1280);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,230,240,.25)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,1180,PW,100);ctx.restore();

  // --- face ---
  const face=()=>{ctx.beginPath();ctx.moveTo(512,228);
    ctx.bezierCurveTo(666,228,754,360,754,512);ctx.bezierCurveTo(758,638,716,772,604,858);
    ctx.bezierCurveTo(580,886,546,910,512,910);ctx.bezierCurveTo(478,910,444,886,420,858);
    ctx.bezierCurveTo(308,772,266,638,270,512);ctx.bezierCurveTo(270,360,358,228,512,228);ctx.closePath();};
  face();
  g=ctx.createRadialGradient(512,500,60,512,560,430);g.addColorStop(0,SKIN.a);g.addColorStop(.6,SKIN.b);g.addColorStop(1,SKIN.c);ctx.fillStyle=g;ctx.fill();
  ctx.save();face();ctx.clip();
  // contour: temples, under cheekbones, jaw
  [-1,1].forEach(s=>{
    g=ctx.createLinearGradient(512+s*200,0,512+s*250,0);g.addColorStop(0,rgba('#b87258',0));g.addColorStop(1,rgba('#b87258',.4));
    ctx.fillStyle=g;ctx.fillRect(s>0?712:262,240,60,700);
    g=ctx.createRadialGradient(512+s*250,720,10,512+s*250,720,150);g.addColorStop(0,rgba('#b06a50',.28));g.addColorStop(1,rgba('#b06a50',0));ctx.fillStyle=g;ctx.fillRect(512+s*100,560,300*s>0?300:-300,300);
  });
  // forehead under hair
  g=ctx.createLinearGradient(0,228,0,380);g.addColorStop(0,rgba('#7a4a30',.5));g.addColorStop(1,rgba('#7a4a30',0));ctx.fillStyle=g;ctx.fillRect(250,220,520,170);
  // jaw/chin soft shading
  g=ctx.createLinearGradient(0,830,0,925);g.addColorStop(0,rgba('#b87258',0));g.addColorStop(1,rgba('#b87258',.35));ctx.fillStyle=g;ctx.fillRect(380,830,264,100);
  // highlights: forehead, nose bridge, cheekbones, chin
  const hl=(x,y,rx,ry,a,col)=>{ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);const q=ctx.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,rgba(col||'#fff7ee',a));q.addColorStop(1,rgba(col||'#fff7ee',0));ctx.fillStyle=q;ctx.beginPath();ctx.arc(0,0,rx,0,6.3);ctx.fill();ctx.restore();};
  hl(512,330,130,70,.55);hl(512,620,24,110,.45);hl(512,925,60,28,.35);
  [-1,1].forEach(s=>{
    hl(512+s*215,625,60,30,.3,'#ffe7c0');
    // blush
    ctx.save();ctx.translate(512+s*196,700);ctx.scale(1.2,.88);
    const q=ctx.createRadialGradient(0,0,0,0,0,112);q.addColorStop(0,rgba(L.blush,.62));q.addColorStop(.6,rgba(L.blush,.28));q.addColorStop(1,rgba(L.blush,0));ctx.fillStyle=q;ctx.beginPath();ctx.arc(0,0,112,0,6.3);ctx.fill();ctx.restore();
    // eye socket depth
    hl(512+s*152,568,118,64,.28,'#a8654e');
    // under-eye brighten
    hl(512+s*150,618,70,26,.4,'#fff1e4');
  });
  ctx.restore();

  // --- nose ---
  ctx.lineCap='round';
  [-1,1].forEach(s=>{
    ctx.beginPath();ctx.moveTo(512+s*22,590);ctx.bezierCurveTo(512+s*32,630,512+s*40,670,512+s*44,706);
    ctx.strokeStyle=rgba('#b87258',.06);ctx.lineWidth=14;ctx.stroke();
    ctx.beginPath();ctx.moveTo(512+s*44,708);ctx.bezierCurveTo(512+s*58,722,512+s*50,744,512+s*32,744);
    ctx.strokeStyle=rgba('#a85f48',.4);ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.ellipse(512+s*21,742,11,6.5,s*-.25,0,6.3);ctx.fillStyle=rgba('#6e3a2c',.5);ctx.fill();
  });
  hl(512,704,26,32,.5,'#fff7ee');hl(512,756,70,16,.25,'#a85f48');
  // philtrum
  [-1,1].forEach(s=>{ctx.beginPath();ctx.moveTo(512+s*14,760);ctx.lineTo(512+s*18,780);ctx.strokeStyle=rgba('#b87258',.2);ctx.lineWidth=5;ctx.stroke();});

  // --- brows ---
  const browC=H.brow;
  [-1,1].forEach(s=>{
    const top=crom([[512+s*62,462],[512+s*120,426],[512+s*190,402],[512+s*246,422],[512+s*270,460]],12);
    const bot=crom([[512+s*62,476],[512+s*120,450],[512+s*190,432],[512+s*240,444],[512+s*270,462]],12);
    ctx.save();ctx.shadowColor=rgba(browC,.7);ctx.shadowBlur=5;
    poly(ctx,top.concat(bot.slice().reverse()));ctx.fillStyle=rgba(browC,.9);ctx.fill();ctx.restore();
    let sd=11+s;
    const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
    for(let k=0;k<70;k++){
      const i=Math.floor(rn()*(top.length-1)),u=.15+rn()*.7;
      const x=top[i][0]+(bot[i][0]-top[i][0])*u,y=top[i][1]+(bot[i][1]-top[i][1])*u;
      ctx.beginPath();ctx.moveTo(x,y+4);ctx.lineTo(x+s*(7+rn()*5),y-4-rn()*3);
      ctx.strokeStyle=rn()>.5?rgba(mixc(browC,'#000000',.35),.5):rgba(mixc(browC,'#ffffff',.25),.4);ctx.lineWidth=1.6;ctx.stroke();
    }
  });

  // --- lips: soft smile ---
  const lc=L.lip,lipDark=mixc(lc,'#000000',.38),lipLight=mixc(lc,'#ffffff',.22);
  // upper lip
  ctx.beginPath();ctx.moveTo(420,792);
  ctx.bezierCurveTo(444,775,486,770,512,783);ctx.bezierCurveTo(538,770,580,775,604,792);
  ctx.bezierCurveTo(580,807,546,813,512,813);ctx.bezierCurveTo(478,813,444,807,420,792);ctx.closePath();
  g=ctx.createLinearGradient(0,770,0,814);g.addColorStop(0,lipDark);g.addColorStop(.55,lc);g.addColorStop(1,mixc(lc,lipDark,.55));ctx.fillStyle=g;ctx.fill();
  // lower lip
  ctx.beginPath();ctx.moveTo(420,792);
  ctx.bezierCurveTo(444,808,478,814,512,814);ctx.bezierCurveTo(546,814,580,808,604,792);
  ctx.bezierCurveTo(588,835,552,846,512,846);ctx.bezierCurveTo(472,846,436,835,420,792);ctx.closePath();
  g=ctx.createLinearGradient(0,808,0,846);g.addColorStop(0,mixc(lc,lipDark,.25));g.addColorStop(.5,lipLight);g.addColorStop(1,mixc(lc,lipDark,.3));ctx.fillStyle=g;ctx.fill();
  // lip line and corners
  ctx.beginPath();ctx.moveTo(416,790);ctx.bezierCurveTo(444,809,478,815,512,815);ctx.bezierCurveTo(546,815,580,809,608,790);
  ctx.strokeStyle=rgba(mixc(lc,'#000000',.6),.75);ctx.lineWidth=3.2;ctx.lineCap='round';ctx.stroke();
  [-1,1].forEach(s=>{ctx.beginPath();ctx.arc(512+s*100,790,8,s>0?-1.2:-1.94,s>0?.5:Math.PI+1.2,s<0);});
  // gloss
  const gl=(x,y,rx,ry,a)=>{ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);const q=ctx.createRadialGradient(0,0,0,0,0,rx);q.addColorStop(0,'rgba(255,255,255,'+a+')');q.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=q;ctx.beginPath();ctx.arc(0,0,rx,0,6.3);ctx.fill();ctx.restore();};
  gl(512,832,50,9,.7);gl(478,828,20,5,.45);gl(546,828,20,5,.45);gl(472,780,18,5,.45);gl(552,780,18,5,.45);
  // cupid's bow highlight above lip and dimples
  hl(512,768,18,7,.5);
  [-1,1].forEach(s=>{ctx.beginPath();ctx.moveTo(512+s*108,780);ctx.quadraticCurveTo(512+s*118,794,512+s*108,806);ctx.strokeStyle=rgba('#b87258',.3);ctx.lineWidth=3;ctx.stroke();});
  // necklace
  ctx.beginPath();ctx.moveTo(448,972);ctx.bezierCurveTo(470,1047,554,1047,576,972);
  ctx.strokeStyle='#e6c783';ctx.lineWidth=3.5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(448,973);ctx.bezierCurveTo(470,1049,554,1049,576,973);ctx.strokeStyle='rgba(255,246,210,.7)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(512,1029);ctx.lineTo(512,1056);ctx.strokeStyle='#e6c783';ctx.lineWidth=2.5;ctx.stroke();
  const pg=ctx.createRadialGradient(505,1063,2,512,1070,17);pg.addColorStop(0,'#fffdf5');pg.addColorStop(.7,'#efe3cf');pg.addColorStop(1,'#b8a98e');
  ctx.beginPath();ctx.arc(512,1070,15,0,6.3);ctx.fillStyle=pg;ctx.fill();
  ctx.beginPath();ctx.arc(512,1048,5,0,6.3);ctx.fillStyle='#e6c783';ctx.fill();
  fadeBottom(ctx);
}

/* eyes: open amount a (1 open .. 0 closed), gaze offset */
const EYE={xi:70,xo:234,yi:560,yo:538};
function eyeCurves(s,a){
  const N=44,up=[],lo=[],cr=[];
  for(let k=0;k<=N;k++){
    const t=k/N,x=512+s*(EYE.xi+(EYE.xo-EYE.xi)*t),base=EYE.yi+(EYE.yo-EYE.yi)*t;
    const su=Math.pow(Math.sin(Math.PI*Math.pow(t,.78)),.85),sl=Math.pow(Math.sin(Math.PI*t),1.05);
    const yOpen=base-52*su,yLow=base+26*sl;
    up.push([x,yLow+(yOpen-yLow)*a]);lo.push([x,yLow]);
    cr.push([x+s*(t>.8?(t-.8)*60:0),base-98*Math.pow(Math.sin(Math.PI*Math.pow(t,.9)),.75)-(t>.8?(t-.8)*40:0)]);
  }
  return {up,lo,cr};
}
function drawEyes(ctx,L,a,gx,gy){
  ctx.clearRect(0,0,PW,PH);
  const H=HAIRS[L.hair];
  [-1,1].forEach(s=>{
    const {up,lo,cr}=eyeCurves(s,a);
    const N=up.length-1;
    // eyeshadow region from crease to lid edge
    let miny=1e9,maxy=-1e9;cr.forEach(p=>{miny=Math.min(miny,p[1]);});lo.forEach(p=>{maxy=Math.max(maxy,p[1]);});
    ctx.save();
    poly(ctx,cr.concat(up.slice().reverse()));
    let g=ctx.createLinearGradient(0,miny,0,maxy);
    g.addColorStop(0,rgba(L.crease,0));g.addColorStop(.18,rgba(L.crease,.7));g.addColorStop(.5,rgba(L.lid,.97));g.addColorStop(1,rgba(L.lid,1));
    ctx.fillStyle=g;ctx.fill();
    // outer-corner deepening
    ctx.clip();
    const ox=512+s*EYE.xo;g=ctx.createRadialGradient(ox,EYE.yo-30,4,ox,EYE.yo-30,100);g.addColorStop(0,rgba(L.crease,.7));g.addColorStop(1,rgba(L.crease,0));ctx.fillStyle=g;ctx.fillRect(ox-120,EYE.yo-140,240,200);
    // inner-corner shimmer
    const ix=512+s*(EYE.xi+10);g=ctx.createRadialGradient(ix,EYE.yi-8,0,ix,EYE.yi-8,34);g.addColorStop(0,rgba(L.glit,.95));g.addColorStop(1,rgba(L.glit,0));ctx.fillStyle=g;ctx.fillRect(ix-40,EYE.yi-50,80,80);
    // centre-lid shimmer
    const mx_=512+s*150,my_=EYE.yi-62*a-8+ (1-a)*58;g=ctx.createRadialGradient(mx_,my_,0,mx_,my_,60);g.addColorStop(0,rgba(L.glit,.55));g.addColorStop(1,rgba(L.glit,0));ctx.fillStyle=g;ctx.fillRect(mx_-70,my_-60,140,120);
    ctx.restore();
    // eyeball
    if(a>.03){
      ctx.save();poly(ctx,up.concat(lo.slice().reverse()));ctx.clip();
      g=ctx.createLinearGradient(0,EYE.yo-60,0,EYE.yo+30);g.addColorStop(0,'#c9bab5');g.addColorStop(.45,'#f3ebe7');g.addColorStop(1,'#ffffff');ctx.fillStyle=g;ctx.fillRect(0,0,PW,PH);
      // inner corner tint
      const ic=512+s*(EYE.xi+6);g=ctx.createRadialGradient(ic,EYE.yi,0,ic,EYE.yi,34);g.addColorStop(0,rgba('#e8a1a0',.8));g.addColorStop(1,rgba('#e8a1a0',0));ctx.fillStyle=g;ctx.fillRect(ic-40,EYE.yi-40,80,80);
      // iris
      const cx=512+s*152+gx,cy=EYE.yo+10-24+gy+(1-a)*0;
      const R=39;
      g=ctx.createRadialGradient(cx,cy,2,cx,cy,R);
      g.addColorStop(0,L.iris[0]);g.addColorStop(.5,L.iris[1]);g.addColorStop(.86,L.iris[2]);g.addColorStop(1,L.iris[3]);
      ctx.beginPath();ctx.arc(cx,cy,R,0,6.3);ctx.fillStyle=g;ctx.fill();
      for(let k=0;k<46;k++){const ang=k/46*6.283;ctx.beginPath();ctx.moveTo(cx+Math.cos(ang)*13,cy+Math.sin(ang)*13);ctx.lineTo(cx+Math.cos(ang)*(R-4),cy+Math.sin(ang)*(R-4));ctx.strokeStyle=k%2?rgba(L.iris[0],.35):rgba('#0b1a28',.25);ctx.lineWidth=1.3;ctx.stroke();}
      ctx.beginPath();ctx.arc(cx,cy,R,0,6.3);ctx.strokeStyle='rgba(8,18,30,.8)';ctx.lineWidth=4;ctx.stroke();
      ctx.beginPath();ctx.arc(cx,cy,14.5,0,6.3);ctx.fillStyle='#04070a';ctx.fill();
      // lid shadow on the eye
      g=ctx.createLinearGradient(0,EYE.yo-62,0,EYE.yo-8);g.addColorStop(0,'rgba(40,20,20,.55)');g.addColorStop(1,'rgba(40,20,20,0)');ctx.fillStyle=g;ctx.fillRect(0,0,PW,PH);
      // catchlights
      ctx.beginPath();ctx.ellipse(cx-13,cy-14,10,8,-.5,0,6.3);ctx.fillStyle='rgba(255,255,255,.95)';ctx.fill();
      ctx.beginPath();ctx.arc(cx+14,cy+14,4.5,0,6.3);ctx.fillStyle='rgba(255,255,255,.75)';ctx.fill();
      ctx.beginPath();ctx.arc(cx,cy+R-12,R-14,.2,2.9);ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=5;ctx.stroke();
      ctx.restore();
    }
    // liner with wing
    const w=i=>4+7*Math.pow(i/N,1.4);
    const top=up.map((p,i)=>[p[0],p[1]-w(i)]);
    const tip=[up[N][0]+s*60,up[N][1]-46*Math.max(.35,a)+ (1-a)*30];
    const lp=top.concat([[up[N][0]+s*26,up[N][1]-14],tip,[up[N][0]+s*22,up[N][1]+4]]).concat(up.slice().reverse());
    poly(ctx,lp);ctx.fillStyle='#120a0d';ctx.fill();
    // lashes
    const nl=20;
    for(let k=0;k<nl;k++){
      const t=.05+.97*k/(nl-1),i=Math.min(N-1,Math.max(1,Math.round(t*N))),P=up[i];
      const Tx=up[i+1>N?N:i+1][0]-up[i-1][0],Ty=up[i+1>N?N:i+1][1]-up[i-1][1],tl=Math.hypot(Tx,Ty)||1;
      const nx=Ty/tl*s,ny=-Tx/tl*s;
      const ox=s*(.12+.95*Math.pow(t,1.6));
      let dx=nx*a+(s*.25*t)*(1-a)+ox*a, dy=ny*a+(1-a)*1;
      const dl=Math.hypot(dx,dy);dx/=dl;dy/=dl;
      const len=(13+30*Math.pow(t,1.25)+(k%2?6:0))*(.8+.2*a);
      const px=-dy,py=dx;
      const curl=(a>.5?-1:1)*s*0;
      const tipx=P[0]+dx*len+px*s*6*a*(-1)*0,tipy=P[1]+dy*len;
      const cxp=P[0]+dx*len*.5+(-py*0)+s*(-3*(1-a)),cyp=P[1]+dy*len*.5;
      const bend=(a>.3?1:-1)*s*-7*a;
      ctx.beginPath();ctx.moveTo(P[0]+px*1.8,P[1]+py*1.8);
      ctx.quadraticCurveTo(cxp+bend*(-1)*0+px*bend*.3,cyp+py*bend*.3,tipx+ s*8*a*t,tipy-4*a);
      ctx.quadraticCurveTo(cxp-px*1.2,cyp-py*1.2,P[0]-px*1.8,P[1]-py*1.8);ctx.closePath();
      ctx.fillStyle='#0d070a';ctx.fill();
    }
    // lower lash line and few lower lashes
    ctx.beginPath();lo.forEach((p,i)=>{if(i>N*.15){i===Math.round(N*.15)+1?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1]);}});
    ctx.strokeStyle='rgba(60,30,28,.55)';ctx.lineWidth=2.4;ctx.stroke();
    if(a>.4){ctx.beginPath();for(let i=Math.round(N*.3);i<=N-2;i+=3){const p=lo[i];ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+s*3,p[1]+11+i/N*5);}ctx.strokeStyle='rgba(40,20,20,.55)';ctx.lineWidth=1.6;ctx.stroke();}
  });
}

/* hair in front of the face and shoulders, plus earrings */
function drawFront(ctx,L){
  const H=HAIRS[L.hair];ctx.clearRect(0,0,PW,PH);
  const oL=crom([[512,92],[400,104],[270,170],[180,300],[140,470],[126,640],[150,800],[140,960],[170,1120],[150,1250]],12);
  const iL=crom([[512,226],[440,228],[356,262],[300,330],[270,430],[258,540],[260,680],[290,820],[300,1000],[310,1200]],12);
  const paintLock=(o,i,seed,sx0,sx1)=>lock(ctx,o,i,H,{y0:92,y1:1230,sx0:sx0,sx1:sx1,seed:seed,strands:90,ribbons:2,shadeOuter:.36,shadeInner:.05});
  paintLock(oL,iL,11,130,420);
  paintLock(oL.map(mir),iL.map(mir),23,894,604);
  // centre part line
  ctx.beginPath();ctx.moveTo(512,226);ctx.lineTo(512,98);ctx.strokeStyle=rgba(H.lo,.55);ctx.lineWidth=3;ctx.stroke();
  // A rounded classic fringe carries the same soft curls as the long hair.
  ctx.save();ctx.beginPath();ctx.moveTo(266,365);
  ctx.bezierCurveTo(280,262,356,181,429,151);
  ctx.bezierCurveTo(480,130,544,130,595,151);
  ctx.bezierCurveTo(668,181,744,262,758,365);
  ctx.bezierCurveTo(743,386,724,374,705,363);
  ctx.bezierCurveTo(682,349,668,380,646,385);
  ctx.bezierCurveTo(620,390,614,360,590,357);
  ctx.bezierCurveTo(565,354,558,389,532,391);
  ctx.bezierCurveTo(507,393,499,361,474,358);
  ctx.bezierCurveTo(448,354,440,389,414,386);
  ctx.bezierCurveTo(389,383,382,352,358,356);
  ctx.bezierCurveTo(334,360,325,389,302,382);
  ctx.bezierCurveTo(283,377,278,354,266,365);ctx.closePath();
  const fringe=ctx.createLinearGradient(0,138,0,394);
  fringe.addColorStop(0,H.root);fringe.addColorStop(.32,H.mid);
  fringe.addColorStop(.76,mixc(H.mid,H.tip,.55));fringe.addColorStop(1,H.tip);
  ctx.fillStyle=fringe;ctx.fill();ctx.clip();
  for(let k=0;k<42;k++){
    const t=(k+.5)/42,x=286+t*452,sway=Math.sin(t*15)*8;
    ctx.beginPath();ctx.moveTo(x,160+Math.abs(t-.5)*44);
    ctx.bezierCurveTo(x+18+sway,215,x-12+sway,286,x+10+sway,342);
    ctx.bezierCurveTo(x+17+sway,361,x-7+sway,371,x+3+sway,379);
    ctx.strokeStyle=k%3?rgba(H.hi,.3):rgba(H.lo,.34);ctx.lineWidth=2.2;ctx.lineCap='round';ctx.stroke();
  }
  for(let k=0;k<7;k++){
    const x=310+k*67,y=370+Math.sin(k*1.7)*5;
    ringlet(ctx,x,y,12,H,k%2?.22:-.22);
  }
  ctx.restore();
  // thin face-framing strands crossing the temples
  [-1,1].forEach(s=>{for(let k=0;k<7;k++){
    ctx.beginPath();ctx.moveTo(512+s*(70+k*6),226+k*2);
    ctx.bezierCurveTo(512+s*(170+k*8),224+k*5,512+s*(236+k*3),300+k*12,512+s*(246+k*3),430+k*30);
    ctx.strokeStyle=k%2?rgba(H.hi,.3):rgba(H.lo,.35);ctx.lineWidth=2;ctx.stroke();}});
  // Earrings sit beside the jaw, with their drops below the earlobes.
  [-1,1].forEach(s=>{
    const x=512+s*268,y=646;
    ctx.beginPath();ctx.arc(x,y,7,0,6.3);ctx.fillStyle='#e8c97f';ctx.fill();
    ctx.beginPath();ctx.moveTo(x,y+7);ctx.lineTo(x,y+31);ctx.strokeStyle='#e8c97f';ctx.lineWidth=3;ctx.stroke();
    const pg=ctx.createRadialGradient(x-4,y+34,2,x,y+42,15);pg.addColorStop(0,'#ffffff');pg.addColorStop(.7,'#efe3cf');pg.addColorStop(1,'#b8a98e');
    ctx.beginPath();ctx.arc(x,y+42,14,0,6.3);ctx.fillStyle=pg;ctx.fill();
  });
  // A maang tikka follows the centre part and rests above the brows.
  ctx.beginPath();ctx.moveTo(512,145);ctx.bezierCurveTo(510,212,514,281,512,344);
  ctx.strokeStyle='#d8b361';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.moveTo(512,344);ctx.bezierCurveTo(526,352,527,367,512,379);
  ctx.bezierCurveTo(497,367,498,352,512,344);ctx.closePath();
  const jewel=ctx.createRadialGradient(507,354,1,512,361,19);
  jewel.addColorStop(0,'#fff4c9');jewel.addColorStop(.45,'#e0bd7e');jewel.addColorStop(1,'#9f672c');
  ctx.fillStyle=jewel;ctx.fill();
  ctx.beginPath();ctx.arc(512,361,4,0,6.3);ctx.fillStyle='#a30f26';ctx.fill();
  fadeBottom(ctx);
  // Forearms emerge from the shoulders, with stacked gold bangles at each wrist.
  [-1,1].forEach(s=>{
    const shoulder=512+s*178,wrist=512+s*280;
    ctx.beginPath();ctx.moveTo(shoulder,1006);
    ctx.bezierCurveTo(512+s*224,1025,512+s*251,1062,wrist,1090);
    ctx.bezierCurveTo(512+s*302,1110,512+s*312,1128,512+s*302,1140);
    ctx.bezierCurveTo(512+s*286,1148,512+s*270,1130,512+s*252,1112);
    ctx.bezierCurveTo(512+s*222,1082,512+s*202,1050,shoulder,1006);ctx.closePath();
    ctx.fillStyle=skinGrad(ctx,shoulder,1006,wrist,1140);ctx.fill();
    ctx.strokeStyle=rgba('#a0624c',.28);ctx.lineWidth=3;ctx.stroke();
    const cx=512+s*282,angle=s*.55;
    for(let band=0;band<3;band++){
      ctx.beginPath();ctx.ellipse(cx,1100+band*10,23,8,angle,0,Math.PI*2);
      ctx.strokeStyle='#b4873d';ctx.lineWidth=6;ctx.stroke();
      ctx.strokeStyle=band===1?'#fff0bb':'#f1d48a';ctx.lineWidth=2;ctx.stroke();
    }
    ctx.beginPath();ctx.arc(cx+s*17,1105,3.5,0,Math.PI*2);ctx.fillStyle='#fff4d3';ctx.fill();
  });
}

const LOOK_STYLE=[
  {hair:'gold',iris:['#9fd3e8','#4a93bd','#1d4a6e','#0f2a42']},
  {hair:'rose',iris:['#bfe2c8','#5aa88a','#256448','#10321f']},
  {hair:'night',iris:['#c9a678','#8a5a30','#4a2a14','#24120a']},
  {hair:'caramel',iris:['#e0c08a','#a8742e','#5e3a14','#2e1a08']}
];



(function(){
'use strict';
const $=s=>document.querySelector(s);
const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
const C=h=>new THREE.Color(h).convertSRGBToLinear();

/* ---------- copy-driven UI ---------- */
const LOOKS=[
  {name:'Noir Gala',lip:'#a30f26',lid:'#c9973f',crease:'#6b3b1d',blush:'#d9776c',glow:'#3b0a17',glit:'#ffd98a'},
  {name:'Rose Aurora',lip:'#d9577f',lid:'#e3a08f',crease:'#9b4f5c',blush:'#f0899b',glow:'#3d1228',glit:'#ffd0c2'},
  {name:'Midnight Silk',lip:'#5b1636',lid:'#8ea6d8',crease:'#2b3a6b',blush:'#b9608f',glow:'#0f1433',glit:'#cfe0ff'},
  {name:'Nude Halo',lip:'#b5654f',lid:'#e3bf96',crease:'#8a5a3b',blush:'#d79a82',glow:'#34210f',glit:'#fff0c8'}
];
const SHADES=[['Rouge Éternel','#a30f26'],['Rose Satin','#d9577f'],['Plum Noir','#5b1636'],['Terracotta','#b5654f'],['Berry Lacquer','#8b1e5a']];
const toast=$('#toast');let toastT=0;
function say(t){toast.textContent=t;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),2200);}

/* ---------- renderer ---------- */
const canvas=$('#gl');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}
catch(e){document.documentElement.classList.add('nogl');return;}
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
renderer.setClearColor(0x000000,0);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(35,1,0.1,100);
camera.position.set(0,0,11);
const stage=new THREE.Group();scene.add(stage);

function makeEnv(){
  const s=new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(34,34,34),new THREE.MeshBasicMaterial({color:new THREE.Color(0.05,0.03,0.04),side:THREE.BackSide})));
  const panel=(w,h,pos,col,k)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(pos[0],pos[1],pos[2]);m.lookAt(0,0,0);s.add(m);};
  panel(16,6,[0,13,4],'#ffffff',6);
  panel(3,16,[-12,2,6],'#ffd9a8',5);
  panel(3,16,[12,2,5],'#ffc4e4',4);
  panel(12,3,[0,-6,10],'#ffffff',1.6);
  panel(14,9,[0,3,-13],'#ff7aa8',2);
  const pm=new THREE.PMREMGenerator(renderer);
  const rt=pm.fromScene(s,0.03);pm.dispose();
  return rt.texture;
}
scene.environment=makeEnv();
const key=new THREE.DirectionalLight(0xfff0e0,1.1);key.position.set(4,6,9);scene.add(key);
const rim=new THREE.DirectionalLight(0xff5d8f,0.9);rim.position.set(-7,3,-5);scene.add(rim);
const fill=new THREE.DirectionalLight(0x9db6ff,0.3);fill.position.set(6,-2,4);scene.add(fill);

/* ---------- materials ---------- */
const DS=THREE.DoubleSide;
const M={
  gold:new THREE.MeshStandardMaterial({color:C('#d9b370'),metalness:1,roughness:.22,side:DS}),
  black:new THREE.MeshPhysicalMaterial({color:C('#0b0809'),metalness:.1,roughness:.2,clearcoat:1,clearcoatRoughness:.06,side:DS}),
  chrome:new THREE.MeshStandardMaterial({color:C('#f2f2f6'),metalness:1,roughness:.06,side:DS}),
  rouge:new THREE.MeshPhysicalMaterial({color:C('#b01129'),roughness:.28,clearcoat:.9,clearcoatRoughness:.12,side:DS}),
  beige:new THREE.MeshPhysicalMaterial({color:C('#d9a57f'),roughness:.35,clearcoat:.6,clearcoatRoughness:.2}),
  glass:new THREE.MeshPhysicalMaterial({color:C('#ffffff'),metalness:0,roughness:.03,transparent:true,opacity:.26,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.8,depthWrite:false})
};
M.glass.userData.glass=true;
function lathe(pts,seg){seg=seg||72;const g=new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);g._np=pts.length;g._seg=seg;return g;}
function seamFix(g){ // average normals across the lathe seam
  const n=g.attributes.normal,np=g._np,sg=g._seg;
  for(let j=0;j<np;j++){const a=j,b=sg*np+j;const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b);const l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l);}
  n.needsUpdate=true;return g;
}
const mesh=(g,m)=>new THREE.Mesh(g,m);
function rrect(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0,false);
  s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2,false);
  s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI,false);
  s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5,false);return s;}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}

/* ---------- products ---------- */
const prods=[];
function addProd(body,cfg){const root=new THREE.Group(),spin=new THREE.Group();root.add(spin);spin.add(body);stage.add(root);const P=Object.assign({root,spin,cur:0},cfg);prods.push(P);return P;}

// Lipstick
const L={};
(function(){
  const b=new THREE.Group();b.position.y=-1.7;
  b.add(mesh(lathe([[.001,0],[.52,0],[.55,.05],[.55,1.5]]),M.gold));
  b.add(mesh(lathe([[.55,1.5],[.575,1.52],[.575,1.72],[.52,1.78],[.46,1.76],[.46,1.2]]),M.black));
  // knurl rings
  for(let i=0;i<5;i++){const r=mesh(new THREE.TorusGeometry(.552,.012,8,72),M.chrome);r.rotation.x=Math.PI/2;r.position.y=.25+i*.2;b.add(r);}
  const bullet=new THREE.Group();
  const bg=lathe([[.001,0],[.43,0],[.43,1.1],[.40,1.4],[.30,1.55],[.1,1.62],[.001,1.63]],72);
  const bp=bg.attributes.position;
  for(let i=0;i<bp.count;i++){const x=bp.getX(i),y=bp.getY(i);if(y>.9)bp.setY(i,y+x*.7*sstep(.9,1.5,y));}
  bg.computeVertexNormals();seamFix(bg);
  const bm=mesh(bg,M.rouge);bullet.add(bm);bullet.position.y=1.0;b.add(bullet);
  const cap=new THREE.Group();
  cap.add(mesh(lathe([[.55,-1],[.62,-1],[.62,.85],[.56,.97],[.3,1.0],[.001,1.0]]),M.gold));
  const band=mesh(lathe([[.62,-1],[.635,-.98],[.635,-.8],[.62,-.78]]),M.black);cap.add(band);
  cap.position.set(0,2.45,0);b.add(cap);
  L.bullet=bullet;L.cap=cap;
  L.P=addProd(b,{s:1.3,tilt:0,rz:0,rp:[-3.4,2.1,0],rs:.8,rtilt:0,rrz:.3,ry:.5});
})();

// Foundation
const F={};
(function(){
  const b=new THREE.Group();b.position.y=-2.0;
  const gg=new THREE.ExtrudeGeometry(rrect(1.5,1.5,.36),{depth:2.8,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:6,curveSegments:18});
  gg.rotateX(-Math.PI/2);
  const glass=mesh(gg,M.glass);glass.renderOrder=3;b.add(glass);
  const lg=new THREE.ExtrudeGeometry(rrect(1.3,1.3,.3),{depth:1.95,bevelEnabled:false,curveSegments:18});
  lg.rotateX(-Math.PI/2);lg.translate(0,.2,0);
  const liq=mesh(lg,M.beige);liq.renderOrder=1;b.add(liq);
  const labelTex=canvasTex(256,320,(x,w,h)=>{
    x.clearRect(0,0,w,h);x.textAlign='center';x.fillStyle='#e6c78c';
    x.font='500 20px Georgia, serif';x.fillText('M A I S O N',w/2,70);x.fillText('V E L O U R S',w/2,98);
    x.fillRect(w/2-30,118,60,1.5);
    x.font='italic 400 58px Georgia, serif';x.fillText('Skin',w/2,190);x.fillText('Veil',w/2,246);
    x.font='400 15px Arial, sans-serif';x.fillText('SERUM FOUNDATION · 30 ML',w/2,288);
  });
  const lab=mesh(new THREE.PlaneGeometry(1.15,1.44),new THREE.MeshBasicMaterial({map:labelTex,transparent:true,depthWrite:false}));
  lab.position.set(0,1.35,.88);lab.renderOrder=4;lab.userData.noSample=true;b.add(lab);
  b.add(mesh(lathe([[.5,2.9],[.58,2.92],[.58,3.28],[.4,3.32],[.15,3.3]]),M.gold));
  const stem=mesh(new THREE.CylinderGeometry(.1,.1,.6,24),M.chrome);stem.position.y=3.55;b.add(stem);
  const head=new THREE.Group();
  const hd=mesh(lathe([[.001,3.78],[.32,3.78],[.32,4.0],[.26,4.1],[.001,4.12]]),M.black);head.add(hd);
  const noz=mesh(new THREE.CylinderGeometry(.075,.075,1.0,16),M.black);noz.rotation.x=Math.PI/2;noz.position.set(0,3.95,.62);head.add(noz);
  b.add(head);
  const drop=mesh(new THREE.SphereGeometry(.1,20,16),M.beige);drop.visible=false;drop.userData.noSample=true;b.add(drop);
  F.head=head;F.drop=drop;
  F.P=addProd(b,{s:1.05,tilt:0,rz:0,rp:[3.3,2.0,0],rs:.8,rtilt:0,rrz:-.25,ry:-.4});
})();

// Compact
const K={};
(function(){
  const b=new THREE.Group();b.position.y=-.3;
  const lidTex=canvasTex(512,512,(x,w,h)=>{
    const g=x.createRadialGradient(w*.4,h*.35,20,w/2,h/2,w*.7);g.addColorStop(0,'#f1d9a4');g.addColorStop(1,'#b4883f');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(90,60,20,.22)';x.lineWidth=1.2;
    for(let r=40;r<250;r+=9){x.beginPath();x.arc(w/2,h/2,r,0,TAU);x.stroke();}
    x.beginPath();for(let a=0;a<TAU;a+=TAU/72){x.moveTo(w/2+Math.cos(a)*40,h/2+Math.sin(a)*40);x.lineTo(w/2+Math.cos(a)*245,h/2+Math.sin(a)*245);}x.strokeStyle='rgba(90,60,20,.10)';x.stroke();
    x.fillStyle='#e9cf98';x.beginPath();x.arc(w/2,h/2,92,0,TAU);x.fill();
    x.textAlign='center';x.textBaseline='middle';x.fillStyle='#74501c';x.font='italic 400 96px Georgia, serif';x.fillText('MV',w/2,h/2+4);
  });
  const powTex=canvasTex(512,512,(x,w,h)=>{
    x.fillStyle='#e8c8aa';x.fillRect(0,0,w,h);
    x.lineWidth=3;
    for(let i=-w;i<w*2;i+=44){x.strokeStyle='rgba(120,80,50,.22)';x.beginPath();x.moveTo(i,0);x.lineTo(i+h,h);x.stroke();x.beginPath();x.moveTo(i,h);x.lineTo(i+h,0);x.stroke();
      x.strokeStyle='rgba(255,240,225,.28)';x.beginPath();x.moveTo(i+4,0);x.lineTo(i+4+h,h);x.stroke();x.beginPath();x.moveTo(i+4,h);x.lineTo(i+4+h,0);x.stroke();}
    const g=x.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,w*.55);g.addColorStop(0,'rgba(255,235,215,.25)');g.addColorStop(1,'rgba(120,80,60,.25)');x.fillStyle=g;x.fillRect(0,0,w,h);
  });
  b.add(mesh(lathe([[.001,0],[1.48,0],[1.55,.06],[1.55,.45],[1.5,.5],[1.36,.5],[1.36,.36],[.001,.36]],96),M.gold));
  const edge=mesh(new THREE.TorusGeometry(1.53,.05,12,96),M.gold);edge.rotation.x=Math.PI/2;edge.position.y=.45;b.add(edge);
  const powMat=new THREE.MeshStandardMaterial({map:powTex,bumpMap:powTex,bumpScale:2.2,roughness:.92,metalness:0});
  powMat.userData.pc='#e8c8aa';
  const pw=mesh(new THREE.CylinderGeometry(1.3,1.3,.14,96),[M.gold,powMat,M.gold]);pw.position.y=.43;pw.userData.pc='#e8c8aa';b.add(pw);
  const hinge=new THREE.Group();hinge.position.set(0,.5,-1.55);
  const lidMat=new THREE.MeshStandardMaterial({map:lidTex,metalness:.9,roughness:.3});
  const lid=mesh(new THREE.CylinderGeometry(1.55,1.55,.3,96),[M.gold,lidMat,M.gold]);lid.position.set(0,.15,1.55);lid.userData.pc='#d9b370';hinge.add(lid);
  [0,.3].forEach(y=>{const t=mesh(new THREE.TorusGeometry(1.53,.05,12,96),M.gold);t.rotation.x=Math.PI/2;t.position.set(0,y,1.55);hinge.add(t);});
  const mir=mesh(new THREE.CircleGeometry(1.36,72),new THREE.MeshStandardMaterial({color:C('#ffffff'),metalness:1,roughness:.02}));
  mir.rotation.x=Math.PI/2;mir.position.set(0,-.012,1.55);mir.userData.pc='#c7c9d6';hinge.add(mir);
  const hb=mesh(new THREE.CylinderGeometry(.09,.09,.9,16),M.gold);hb.rotation.z=Math.PI/2;hb.position.set(0,.03,-.05);hinge.add(hb);
  b.add(hinge);K.lid=hinge;
  K.P=addProd(b,{s:1.2,tilt:.95,rz:0,rp:[-3.0,-2.5,0],rs:.85,rtilt:.9,rrz:.2,ry:.3});
})();

// Brush
const B={};
(function(){
  const b=new THREE.Group();b.position.y=-3.3;
  const holder=new THREE.Group();b.add(holder);
  holder.add(mesh(lathe([[.001,0],[.09,0],[.11,.3],[.17,2.0],[.22,3.4],[.2,3.9]],48),M.black));
  const band=mesh(new THREE.CylinderGeometry(.225,.225,.14,40),M.gold);band.position.y=3.62;holder.add(band);
  const fer=mesh(new THREE.CylinderGeometry(.3,.22,1.0,48),M.chrome);fer.position.y=4.4;holder.add(fer);
  const bg=lathe([[.3,4.85],[.36,5.2],[.45,5.7],[.41,6.1],[.25,6.45],[.001,6.58]],56);
  const bp=bg.attributes.position,cols=new Float32Array(bp.count*3),c1=C('#f3e3d6'),c2=C('#e59aa3'),tc=new THREE.Color();
  for(let i=0;i<bp.count;i++){
    const y=bp.getY(i),j=1+(Math.random()-.5)*.07;bp.setX(i,bp.getX(i)*j);bp.setZ(i,bp.getZ(i)*j);
    tc.copy(c1).lerp(c2,sstep(5.1,6.5,y));cols[i*3]=tc.r;cols[i*3+1]=tc.g;cols[i*3+2]=tc.b;
  }
  bg.setAttribute('color',new THREE.BufferAttribute(cols,3));bg.computeVertexNormals();seamFix(bg);
  holder.add(mesh(bg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,side:DS})));
  B.holder=holder;b.userData.tip=6.58;
  // pigment dust
  const N=160,dp=new Float32Array(N*3),dc=new Float32Array(N*3),dir=[],rnd=[];
  for(let i=0;i<N;i++){const a=Math.random()*TAU,u=Math.random()*.9;dir.push(new THREE.Vector3(Math.cos(a)*u,.6+Math.random()*.8,Math.sin(a)*u).normalize());rnd.push(Math.random());}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('color',new THREE.BufferAttribute(dc,3));
  const spr=canvasTex(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({size:.2,map:spr,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  dust.frustumCulled=false;dust.visible=false;holder.add(dust);
  B.dust={pts:dust,dp,dc,dir,rnd,N,g:dg};
  B.P=addProd(b,{s:.85,tilt:0,rz:.45,rp:[3.5,-2.3,0],rs:.8,rtilt:0,rrz:-.9,ry:0});
})();

/* ---------- the portrait: four painted layers with a little depth between them ---------- */
const FACE={group:new THREE.Group(),lookIdx:0,lipOverride:null,open:1,gx:0,gy:0,key:''};
const PLANE_H=6.6,PLANE_W=PLANE_H*PW/PH,FSCALE=1.25;
const ER={x:190,y:350,w:644,h:330};
(function(){
  const cv=FACE.cv={back:newCanvas(),face:newCanvas(),front:newCanvas(),eyes:document.createElement('canvas')};
  cv.eyes.width=ER.w;cv.eyes.height=ER.h;
  FACE.tex={};FACE.mats={};
  const defs=[['back',-.55,0,0,PLANE_W,PLANE_H],['face',0,0,0,PLANE_W,PLANE_H],
    ['eyes',.03,((ER.x+ER.w/2)-PW/2)/PW*PLANE_W,-((ER.y+ER.h/2)-PH/2)/PH*PLANE_H,ER.w/PW*PLANE_W,ER.h/PH*PLANE_H],
    ['front',.4,0,0,PLANE_W,PLANE_H]];
  defs.forEach((d,i)=>{
    const t=new THREE.CanvasTexture(cv[d[0]]);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
    const m=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false});
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(d[4],d[5]),m);pl.position.set(d[2],d[3],d[1]);pl.renderOrder=10+i;
    FACE.group.add(pl);FACE.tex[d[0]]=t;FACE.mats[d[0]]=m;
  });
})();
function faceLook(){
  const L=Object.assign({},LOOKS[FACE.lookIdx],LOOK_STYLE[FACE.lookIdx]);if(FACE.lipOverride)L.lip=FACE.lipOverride;return L;
}
function paintEyes(){
  const L=faceLook(),ctx=FACE.cv.eyes.getContext('2d');
  ctx.setTransform(1,0,0,1,-ER.x,-ER.y);drawEyes(ctx,L,FACE.open,FACE.gx,FACE.gy);FACE.tex.eyes.needsUpdate=true;
}
function paintAll(){
  const L=faceLook();
  drawBack(FACE.cv.back.getContext('2d'),L);drawFace(FACE.cv.face.getContext('2d'),L);drawFront(FACE.cv.front.getContext('2d'),L);
  FACE.tex.back.needsUpdate=FACE.tex.face.needsUpdate=FACE.tex.front.needsUpdate=true;paintEyes();
}
paintAll();
FACE.group.visible=false;
FACE.group.position.set(0,-.2,0);FACE.group.scale.setScalar(FSCALE);
stage.add(FACE.group);
function faceOpacity(o){Object.keys(FACE.mats).forEach(k=>{FACE.mats[k].opacity=o;});}
faceOpacity(0);
/* portrait pixel -> stage space, used by the particle cloud */
function samplePortrait(N){
  const w=256,h=320,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  x.drawImage(FACE.cv.back,0,0,w,h);x.drawImage(FACE.cv.face,0,0,w,h);
  x.drawImage(FACE.cv.eyes,ER.x/PW*w,ER.y/PH*h,ER.w/PW*w,ER.h/PH*h);x.drawImage(FACE.cv.front,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,pos=new Float32Array(N*3),col=new Float32Array(N*3);
  const gp=FACE.group.position;let n=0,guard=0;
  while(n<N&&guard<N*60){
    guard++;const foc=Math.random()<.4,px=foc?Math.floor(w*(.22+Math.random()*.56)):Math.floor(Math.random()*w),py=foc?Math.floor(h*(.3+Math.random()*.44)):Math.floor(Math.random()*h),i=(py*w+px)*4,al=d[i+3]/255;
    if(Math.random()>al*al)continue;
    pos[n*3]=((px+Math.random())/w-.5)*PLANE_W*FSCALE+gp.x;
    pos[n*3+1]=-((py+Math.random())/h-.5)*PLANE_H*FSCALE+gp.y;
    pos[n*3+2]=(Math.random()-.5)*.5;
    col[n*3]=d[i]/255;col[n*3+1]=d[i+1]/255;col[n*3+2]=d[i+2]/255;n++;
  }
  return {pos,col};
}
/* places for the sparkle overlay: lids, cheekbones and a few strands of hair */
(function(){
  const gl=[];
  const put=(px,py,z)=>gl.push((px/PW-.5)*PLANE_W,-(py/PH-.5)*PLANE_H,z);
  for(let i=0;i<150;i++){const s=i%2?1:-1,t=Math.random();put(512+s*(80+t*150),EYE.yi-30-Math.random()*70,.1);}
  for(let i=0;i<70;i++){const s=i%2?1:-1,a=Math.random()*6.28,r=Math.random()*46;put(512+s*215+Math.cos(a)*r,625+Math.sin(a)*r*.6,.1);}
  for(let i=0;i<60;i++){const s=i%2?1:-1;put(512+s*(300+Math.random()*260),260+Math.random()*700,.42);}
  FACE.glitter=gl;
})();

/* ---------- particle cloud: products -> face ---------- */
const pVert=`
attribute vec3 aFrom;attribute vec3 aTo;attribute vec3 aFromC;attribute vec3 aToC;attribute vec4 aRand;
uniform float uMix,uTime,uSize;
varying vec3 vC;varying float vT;
void main(){
  float e=clamp((uMix-aRand.x*0.45)/0.55,0.,1.);e=e*e*(3.-2.*e);
  vec3 p=mix(aFrom,aTo,e);
  float arc=sin(e*3.14159265);
  vec3 sw=vec3(sin(uTime*1.3+aRand.y*6.2831),cos(uTime*1.1+aRand.z*6.2831),sin(uTime*0.9+aRand.w*6.2831));
  p+=sw*arc*1.4+(aRand.yzw-0.5)*arc*5.0;
  p+=(aRand.yzw-0.5)*0.03*sin(uTime*2.+aRand.x*30.);
  vC=mix(aFromC,aToC,e);
  vT=0.55+0.45*sin(uTime*4.+aRand.x*60.);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*(0.6+aRand.w*0.8)*(1.+arc*0.6)/(-mv.z);
}`;
const pFrag=`
uniform float uAlpha;varying vec3 vC;varying float vT;
void main(){
  float d=length(gl_PointCoord-.5);
  float a=smoothstep(.5,.05,d);
  gl_FragColor=vec4(vC*(1.+vT*.6),a*uAlpha*(.6+.4*vT));
}`;
function collect(root){
  const tris=[];let total=0;root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.userData.noSample)return;
    let p=o;while(p){if(!p.visible)return;p=p.parent;}
    const mats=Array.isArray(o.material)?o.material:[o.material];
    if(mats[0].userData.glass)return;
    const g=o.geometry,P=g.attributes.position,I=g.index,Cc=g.attributes.color,nT=I?I.count/3:P.count/3;
    const bc=o.userData.pc?new THREE.Color(o.userData.pc):(mats[0].color?mats[0].color.clone().convertLinearToSRGB():new THREE.Color(1,1,1));
    for(let t=0;t<nT;t++){
      const i0=I?I.getX(t*3):t*3,i1=I?I.getX(t*3+1):t*3+1,i2=I?I.getX(t*3+2):t*3+2;
      const a=new THREE.Vector3().fromBufferAttribute(P,i0).applyMatrix4(o.matrixWorld);
      const b=new THREE.Vector3().fromBufferAttribute(P,i1).applyMatrix4(o.matrixWorld);
      const c=new THREE.Vector3().fromBufferAttribute(P,i2).applyMatrix4(o.matrixWorld);
      const ar=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).length()*.5;
      if(ar<1e-9)continue;
      total+=ar;
      const col=Cc?[i0,i1,i2].map(i=>new THREE.Color(Cc.getX(i),Cc.getY(i),Cc.getZ(i)).convertLinearToSRGB()):[bc,bc,bc];
      tris.push({a,b,c,col,cum:total});
    }
  });
  return {tris,total};
}
function sample(S,N){
  const pos=new Float32Array(N*3),col=new Float32Array(N*3),tc=new THREE.Color();
  for(let i=0;i<N;i++){
    const r=Math.random()*S.total;let lo=0,hi=S.tris.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(S.tris[mid].cum<r)lo=mid+1;else hi=mid;}
    const T=S.tris[lo],r1=Math.sqrt(Math.random()),r2=Math.random();
    const wa=1-r1,wb=r1*(1-r2),wc=r1*r2;
    pos[i*3]=T.a.x*wa+T.b.x*wb+T.c.x*wc;pos[i*3+1]=T.a.y*wa+T.b.y*wb+T.c.y*wc;pos[i*3+2]=T.a.z*wa+T.b.z*wb+T.c.z*wc;
    tc.setRGB(T.col[0].r*wa+T.col[1].r*wb+T.col[2].r*wc,T.col[0].g*wa+T.col[1].g*wb+T.col[2].g*wc,T.col[0].b*wa+T.col[1].b*wb+T.col[2].b*wc);
    col[i*3]=tc.r;col[i*3+1]=tc.g;col[i*3+2]=tc.b;
  }
  return {pos,col};
}

/* ---------- pose system ---------- */
const MQ=()=>innerWidth/innerHeight<.9;
let SP=8;
const dt0=1/60;
function pose(f,tm,g1,g2,intro,dt,snap){
  const c=Math.floor(clamp(f,0,2.999)),lt=clamp(f-c,0,1);
  const act=f>=3?3:c+sstep(.55,1,lt);
  const shrink=1-sstep(0,.3,g2),g=sstep(0,1,g1);
  prods.forEach((P,i)=>{
    const d=i-act,ad=Math.min(1,Math.abs(d));
    const cx=d*SP,cs=lerp(1,.55,ad),cz=-ad*2.5;
    let sc=lerp(P.s*cs,P.rs,g)*shrink;
    let py=lerp(RM?0:Math.sin(tm*.8+i*1.7)*.1,P.rp[1],g);
    if(i===0){const e=1-Math.pow(1-intro,3);sc*=.72+.28*e;py-=(1-e)*2.2;}
    P.root.position.set(lerp(cx,P.rp[0],g),py,lerp(cz,0,g));
    P.root.scale.setScalar(Math.max(sc,.0001));
    P.root.rotation.set(lerp(P.tilt,P.rtilt,g),0,lerp(P.rz,P.rrz,g));
    P.root.visible=shrink>.01&&(g>.001||Math.abs(d)<1.45);
    if(snap){P.cur=P.ry;}
    else if(g1>.001){const tgt=P.ry+TAU*Math.round((P.cur-P.ry)/TAU);P.cur+=(tgt-P.cur)*Math.min(1,dt*(2+g*8));}
    else{P.cur+=RM?0:dt*.35;}
    P.spin.rotation.y=P.cur;
  });
  // lipstick: cap lifts off, bullet twists up
  const ca=sstep(.05,.45,f),tw=sstep(.35,.8,f);
  L.cap.position.set(ca*3.2,2.45+ca*4.5,0);L.cap.rotation.z=-ca*1.1;L.cap.visible=ca<.995;
  L.bullet.position.y=1.0+tw*.95;
  // foundation pump + falling drop
  const ph=(snap?0:(tm%3.2)/3.2);
  const press=ph<.12?sstep(0,.12,ph):(ph<.25?1-sstep(.12,.25,ph):0);
  F.head.position.y=-press*.22;
  if(ph>.2&&ph<.9){const tipY=3.95;let y=tipY,s=1;
    if(ph<.35)s=sstep(.2,.35,ph);else{const u=(ph-.35)/.55;y=tipY-u*u*3.1;s=1-sstep(.85,1,u);}
    F.drop.visible=true;F.drop.position.set(0,y,1.12);F.drop.scale.setScalar(Math.max(s,.001));}
  else F.drop.visible=false;
  // compact lid
  K.lid.rotation.x=-sstep(1.8,2.4,f)*1.95;
  // brush sweep + dust
  const sw=snap?0:sstep(2.4,3.0,f);
  B.holder.rotation.z=Math.sin(tm*1.6)*.16*sw;
  const D=B.dust,show=!snap&&act>2.75&&g1<.5;D.pts.visible=show;
  if(show){const tip=6.58;for(let k=0;k<D.N;k++){const p=(tm*.35+D.rnd[k])%1,dd=D.dir[k];
    D.dp[k*3]=dd.x*p*1.5;D.dp[k*3+1]=tip+dd.y*p*1.5;D.dp[k*3+2]=dd.z*p*1.5;
    const a=Math.pow(1-p,1.5);D.dc[k*3]=.95*a;D.dc[k*3+1]=.55*a;D.dc[k*3+2]=.62*a;}
    D.g.attributes.position.needsUpdate=true;D.g.attributes.color.needsUpdate=true;}
}

/* ---------- build particles (needs final poses) ---------- */
const NP=24000;
let cloud,sparkle,uTime={value:0},uSize={value:30};
function buildParticles(){
  pose(6,0,1,0,1,0,true);
  const from=sample(collect(stage),NP);
  const to=samplePortrait(NP);
  const geo=new THREE.BufferGeometry(),rnd=new Float32Array(NP*4);
  for(let i=0;i<rnd.length;i++)rnd[i]=Math.random();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(NP*3),3));
  geo.setAttribute('aFrom',new THREE.BufferAttribute(from.pos,3));
  geo.setAttribute('aTo',new THREE.BufferAttribute(to.pos,3));
  geo.setAttribute('aFromC',new THREE.BufferAttribute(from.col,3));
  geo.setAttribute('aToC',new THREE.BufferAttribute(to.col,3));
  geo.setAttribute('aRand',new THREE.BufferAttribute(rnd,4));
  const mat=new THREE.ShaderMaterial({vertexShader:pVert,fragmentShader:pFrag,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uMix:{value:0},uTime:uTime,uSize:uSize,uAlpha:{value:0}}});
  cloud=new THREE.Points(geo,mat);cloud.frustumCulled=false;cloud.visible=false;stage.add(cloud);
  // sparkle overlay that lives on the face
  const gl=FACE.glitter,m=gl.length/3,sp=new Float32Array(m*3),sc=new Float32Array(m*3),sr=new Float32Array(m*4);
  for(let i=0;i<gl.length;i++)sp[i]=gl[i];
  for(let i=0;i<sr.length;i++)sr[i]=Math.random();
  const sgeo=new THREE.BufferGeometry();
  sgeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(m*3),3));
  sgeo.setAttribute('aFrom',new THREE.BufferAttribute(sp,3));sgeo.setAttribute('aTo',new THREE.BufferAttribute(sp,3));
  sgeo.setAttribute('aFromC',new THREE.BufferAttribute(sc,3));sgeo.setAttribute('aToC',new THREE.BufferAttribute(sc,3));
  sgeo.setAttribute('aRand',new THREE.BufferAttribute(sr,4));
  FACE.sparkleColor=sc;FACE.sparkleGeo=sgeo;
  const smat=new THREE.ShaderMaterial({vertexShader:pVert,fragmentShader:pFrag,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uMix:{value:1},uTime:uTime,uSize:{value:16},uAlpha:{value:0}}});
  sparkle=new THREE.Points(sgeo,smat);sparkle.frustumCulled=false;FACE.group.add(sparkle);
  tintSparkle();
}
function tintSparkle(){
  if(!FACE.sparkleColor)return;const c=new THREE.Color(LOOKS[FACE.lookIdx].glit),a=FACE.sparkleColor;
  for(let i=0;i<a.length;i+=3){const v=.75+Math.random()*.25;a[i]=c.r*v;a[i+1]=c.g*v;a[i+2]=c.b*v;}
  FACE.sparkleGeo.attributes.aFromC.needsUpdate=true;FACE.sparkleGeo.attributes.aToC.needsUpdate=true;
}
buildParticles();

/* ---------- look controls ---------- */
const GLOWS=[[0,'#3b0a17'],[1,'#3a2315'],[2,'#32250f'],[3,'#3b1523'],[4,'#1d1034'],[5,'#1d1034'],[6,null],[7,null]];
const glowCols=GLOWS.map(g=>g[1]?new THREE.Color(g[1]):null);
let glowLive=new THREE.Color(LOOKS[0].glow);
function setLook(i){
  FACE.lookIdx=i;FACE.lipOverride=null;paintAll();tintSparkle();
  document.querySelectorAll('#looks-list .chip').forEach((b,j)=>b.classList.toggle('on',j===i));
  document.querySelectorAll('#swatches .sw').forEach((b,j)=>b.classList.toggle('on',j===(i===0?0:-1)));
  glowTarget=new THREE.Color(LOOKS[i].glow);
}
let glowTarget=new THREE.Color(LOOKS[0].glow);
$('#looks-list').addEventListener('click',e=>{const b=e.target.closest('[data-look]');if(b)setLook(+b.dataset.look);});
$('#swatches').addEventListener('click',e=>{const b=e.target.closest('[data-sh]');if(!b)return;const i=+b.dataset.sh;FACE.lipOverride=SHADES[i][1];paintAll();
  document.querySelectorAll('#swatches .sw').forEach((x,j)=>x.classList.toggle('on',j===i));say(SHADES[i][0]);});

/* ---------- scroll mapping ---------- */
const secs=[...document.querySelectorAll('[data-i]')].sort((a,b)=>a.dataset.i-b.dataset.i);
let tops=[];
function measure(){tops=secs.map(s=>s.getBoundingClientRect().top+scrollY);}
function getF(){
  const y=scrollY;let i=0;
  for(let k=0;k<tops.length;k++){if(y>=tops[k]-1)i=k;}
  const t0=tops[i],t1=i<tops.length-1?tops[i+1]:t0+innerHeight;
  return i+clamp((y-t0)/Math.max(1,t1-t0),0,1.2);
}
const panels=[...document.querySelectorAll('.panel')];
const dots=[...document.querySelectorAll('#dots i')];
let mx=0,my=0;
addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5)*2;my=(e.clientY/innerHeight-.5)*2;},{passive:true});
function resize(){
  const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  uSize.value=30*renderer.getPixelRatio()*(h/900);
  if(MQ()){stage.position.set(0,1.7,0);stage.scale.setScalar(.8);SP=6.5;}
  else{stage.position.set(Math.min(2.6,w/h*1.5),0,0);stage.scale.setScalar(1);SP=8;}
  measure();
}
addEventListener('resize',resize);
resize();
addEventListener('load',measure);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measure);

/* ---------- frame loop ---------- */
let fS=-1,last=performance.now(),tm=0,introT=RM?1:0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;tm+=dt;uTime.value=tm;
  introT=Math.min(1,introT+dt/2.2);
  const ft=getF();fS=fS<0?ft:fS+(ft-fS)*Math.min(1,dt*7);const f=fS;
  const g1=sstep(3.7,4.5,f),g2=sstep(4.35,5.2,f),g3=sstep(5,5.6,f);
  pose(f,tm,g1,g2,introT,dt,false);
  // particles
  const pa=sstep(0,.06,g2)*(1-.8*g3);
  cloud.visible=pa>.002;cloud.material.uniforms.uMix.value=g2;cloud.material.uniforms.uAlpha.value=pa;
  // face reveal
  const fv=g3>.002;FACE.group.visible=fv;
  if(fv){faceOpacity(g3);const e=1-Math.pow(1-g3,3);
    FACE.group.scale.setScalar(FSCALE*lerp(.93,1,e));
    const fin=sstep(5.6,6,f);
    const b1=tm%3.9,b2=(tm+1.7)%7.1,bk=RM?0:Math.max(b1<.22?Math.sin(b1/.22*Math.PI):0,b2<.2?Math.sin(b2/.2*Math.PI):0);
    const open=1-bk*.98,gx=Math.round(mx*10*fin),gy=Math.round(my*5*fin),key=Math.round(open*16)+'|'+gx+'|'+gy;
    if(key!==FACE.key){FACE.key=key;FACE.open=open;FACE.gx=gx;FACE.gy=gy;paintEyes();}
    FACE.group.rotation.y=RM?0:(Math.sin(tm*.45)*.1*fin+mx*.22*fin);
    FACE.group.rotation.x=my*.06*fin;
    sparkle.material.uniforms.uAlpha.value=sstep(.6,1,g3)*.95;}
  // camera
  const cz=lerp(11,16.5,g1)-g3*1.5-sstep(5.6,6.2,f)*.6;
  camera.position.set(mx*.35,-my*.2,cz*(MQ()?1.18:1));camera.lookAt(0,0,0);
  // backdrop tone
  const fi=Math.min(5,Math.floor(f)),ff=f-fi;
  const ca=glowCols[Math.min(fi,5)],cb=glowCols[Math.min(fi+1,5)];
  glowLive.lerp(glowTarget,Math.min(1,dt*3));
  const col=new THREE.Color();
  if(f>=6)col.copy(glowLive);
  else{const a=(fi>=6)?glowLive:ca,b=(fi+1>=6)?glowLive:cb;col.copy(a).lerp(b,clamp(ff,0,1));}
  document.documentElement.style.setProperty('--glow','#'+col.getHexString());
  // copy panels
  panels.forEach(p=>{const at=+p.dataset.at,d=f-at,v=1-sstep(.28,.8,Math.abs(d));
    p.style.opacity=v.toFixed(3);p.style.transform=`translateY(${(d>0?-1:1)*(1-v)*26}px)`;p.style.pointerEvents=v>.4?'auto':'none';});
  const ch=f<1?0:f<2?1:f<3?2:f<4?3:f<6?4:5;
  dots.forEach((d,i)=>d.classList.toggle('on',i===ch));
  $('#cue').style.opacity=f<.15?1:0;
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
