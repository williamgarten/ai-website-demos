/* Clark's Heating v4: hero footage, the draggable thermal pane, and the demo overlay for sample photos. */
(()=>{
'use strict';
const still=matchMedia('(prefers-reduced-motion:reduce)'),tall=matchMedia('(max-aspect-ratio:4/5)');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

/* muted heat scale: soot, slate, dusk, rust, ochre, bone */
const LUT=new Uint8Array(768);
{const s=[[0,24,25,28],[.25,52,62,74],[.45,92,82,92],[.62,150,76,48],[.8,201,136,72],[1,240,226,196]];
 for(let i=0;i<256;i++){const t=i/255;let k=0;while(k<s.length-2&&t>s[k+1][0])k++;const u=(t-s[k][0])/(s[k+1][0]-s[k][0]);for(let j=0;j<3;j++)LUT[i*3+j]=s[k][j+1]+(s[k+1][j+1]-s[k][j+1])*u}}
const tint=(d,o,v)=>{const j=(clamp(v,0,1)*255|0)*3;d[o]=LUT[j];d[o+1]=LUT[j+1];d[o+2]=LUT[j+2];d[o+3]=255};

/* ── video: muted loops that load late, and only play on screen ── */
const noVideo=()=>still.matches||!!navigator.connection?.saveData;
function loop(src,box){
 const v=document.createElement('video');
 v.muted=v.loop=v.playsInline=true;v.preload='none';v.tabIndex=-1;v.src=src;
 let seen=false;const sync=()=>{seen&&!still.matches?v.play().catch(()=>{}):v.pause()};
 const io=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;sync()});
 v.addEventListener('playing',()=>v.classList.add('in'),{once:true});v.addEventListener('error',()=>v.remove());
 still.addEventListener('change',sync);box.append(v);io.observe(v);
 v.stop=()=>{io.disconnect();still.removeEventListener('change',sync);v.pause();v.removeAttribute('src');v.load();v.remove()};
 return v}
document.querySelectorAll('[data-clip]').forEach(box=>{
 const io=new IntersectionObserver(e=>{if(!e.some(x=>x.isIntersecting))return;io.disconnect();
  if(!noVideo()&&innerWidth>=768)loop(box.dataset.clip,box)},{rootMargin:'100px'});io.observe(box)});

/* ── hero ── */
const hero=document.getElementById('hero'),film=document.getElementById('film'),poster=document.getElementById('poster'),lens=document.getElementById('lens');
if(hero){
 const cv=lens.querySelector('canvas'),GW=cv.width=76,GH=cv.height=95,cx=cv.getContext('2d',{willReadFrequently:true}),tiny=canvas(10,12),tx=tiny.getContext('2d'),hx=canvas(GW,GH).getContext('2d',{willReadFrequently:true});
 let media=poster,clip=null,pos=null,home,last=0,raf=0,onScreen=false;
 const size=()=>[media.videoWidth||media.naturalWidth,media.videoHeight||media.naturalHeight];
 /* read the patch of footage under the pane. Bright and warm reads as hot */
 const paint=()=>{const[mw,mh]=size();if(!mw||!pos)return;
  const bw=film.offsetWidth,bh=film.offsetHeight,s=Math.max(bw/mw,bh/mh),ax=tall.matches?.5:.6,ox=(bw-mw*s)*ax,oy=(bh-mh*s)*.5;
  cx.fillStyle='#131210';cx.fillRect(0,0,GW,GH);
  cx.drawImage(media,(pos.x-ox)/s,(pos.y-oy)/s,lens.offsetWidth/s,lens.offsetHeight/s,0,0,GW,GH);
  const im=cx.getImageData(0,0,GW,GH),d=im.data,base=new Float32Array(GW*GH);
  for(let i=0,o=0;i<base.length;i++,o+=4){const warm=Math.max(0,d[o]-d[o+2]);base[i]=.13+(d[o]*.3+d[o+1]*.5+d[o+2]*.2)*.0013+warm*.0011;d[o]=d[o+1]=d[o+2]=Math.min(255,warm*1.9)}
  /* warmth alone, shrunk and stretched back out: the soft spill of heat around each window */
  hx.putImageData(im,0,0);tx.drawImage(hx.canvas,0,0,10,12);hx.drawImage(tiny,0,0,GW,GH);
  const h=hx.getImageData(0,0,GW,GH).data;
  for(let i=0;i<base.length;i++)tint(d,i*4,base[i]+h[i*4]*.0036);
  cx.putImageData(im,0,0)};
 const move=(x,y)=>{pos={x:clamp(x,8,hero.clientWidth-lens.offsetWidth-8),y:clamp(y,8,film.offsetHeight-lens.offsetHeight-30)};lens.style.transform=`translate(${pos.x}px,${pos.y}px)`;paint()};
 /* resting spot: over the lit windows */
 const rest=()=>{const[mw,mh]=size(),bw=film.offsetWidth,bh=film.offsetHeight,s=Math.max(bw/mw,bh/mh),t=tall.matches;lens.hidden=false;
  const over=([fx,fy])=>[(bw-mw*s)*(t?.5:.6)+fx*mw*s-lens.offsetWidth/2,(bh-mh*s)*.5+fy*mh*s-lens.offsetHeight/2];
  let[x,y]=over(t?[.74,.455]:[.78,.45]);
  /* on phones the headline sits over the house: stay above it, and use the dormer when the screen is short */
  if(t){const room=hero.querySelector('.pitch').getBoundingClientRect().top-hero.getBoundingClientRect().top-lens.offsetHeight-44;if(y>room+30)[x,y]=over([.5,.34]);y=Math.min(y,room)}
  move(x,y);home=true};
 const tick=n=>{raf=0;if(!onScreen||!clip||clip.paused)return;if(n-last>100){last=n;paint()}raf=requestAnimationFrame(tick)};
 const wake=()=>{if(!raf)raf=requestAnimationFrame(tick)};
 let grab=null;
 lens.addEventListener('pointerdown',e=>{if(e.button)return;grab={x:e.clientX-pos.x,y:e.clientY-pos.y};lens.setPointerCapture(e.pointerId);lens.classList.add('held')});
 lens.addEventListener('pointermove',e=>{if(grab){home=false;move(e.clientX-grab.x,e.clientY-grab.y)}});
 ['pointerup','pointercancel'].forEach(t=>lens.addEventListener(t,()=>{grab=null;lens.classList.remove('held')}));
 const film2=()=>{if(noVideo())return;const v=clip=loop(`assets/hero-winter-hearth-${tall.matches?'9x16':'16x9'}.mp4`,film);
  v.addEventListener('playing',()=>{if(clip===v){media=v;wake()}});};
 new IntersectionObserver(e=>{onScreen=e[e.length-1].isIntersecting;if(onScreen)wake()}).observe(hero);
 const begin=async()=>{try{await poster.decode()}catch{}if(!poster.naturalWidth)return;try{rest()}catch{lens.hidden=true;return}
  new ResizeObserver(()=>home?rest():move(pos.x,pos.y)).observe(hero);
  (window.requestIdleCallback||setTimeout)(film2)};
 document.readyState==='complete'?begin():addEventListener('load',begin,{once:true});
 tall.addEventListener('change',()=>{if(clip){clip.stop();clip=null}media=poster;poster.decode().catch(()=>{}).then(()=>{rest();film2()})});
}

/* ── demo overlay: temperatures sketched over each sample photo, in that photo's own pixels.
   area [points, top, bottom] · pipe [points, width, temp] · spot [x, y, radius, strength] ── */
const MAPS={
 boiler:{w:1200,area:[[[[262,345],[325,308],[750,322],[750,640],[560,822],[285,755]],.56,.5],[[[315,410],[445,432],[445,705],[325,662]],.66,.78],[[[785,262],[918,262],[915,428],[785,428]],.34,.3]],
  pipe:[[[[558,0],[558,235]],32,.78],[[[372,45],[372,290]],28,.5],[[[312,300],[312,124],[420,128],[690,135],[690,270]],20,.86],[[[690,122],[1200,110]],20,.78],[[[465,300],[465,243],[612,236]],18,.74],[[[857,120],[857,248]],15,.5],[[[622,318],[622,211],[1200,211]],20,.27]],spot:[[385,610,120,.4]]},
 water:{w:1200,area:[[[[540,200],[843,200],[838,600],[541,600]],.74,.62],[[[541,600],[838,600],[828,725],[542,725]],.3,.27],[[[542,725],[828,725],[805,835],[665,862],[545,800]],.5,.72]],
  pipe:[[[[597,0],[597,70]],15,.8],[[[757,190],[766,14],[612,27]],18,.84],[[[727,185],[731,48],[610,48]],16,.22],[[[662,185],[662,76],[488,88],[488,149],[630,150],[634,185]],17,.5]],spot:[[675,830,110,.3]]},
 furnace:{w:1056,area:[[[[232,165],[300,75],[300,230],[232,245]],.48,.46],[[[565,45],[1056,0],[1056,100],[800,150],[565,140]],.6,.54],[[[302,150],[350,75],[460,40],[565,45],[552,305],[305,310]],.66,.76],[[[280,330],[352,317],[352,740],[280,640]],.44,.25],[[[352,317],[655,317],[655,697],[352,725]],.58,.24]],
  pipe:[[[[590,175],[590,300]],12,.26],[[[0,149],[270,158]],20,.3]],spot:[[472,425,110,.4]]}
};
const W=400,H=300,soft=(v,n)=>{for(;n--;)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;v[i]=(v[i]*2+v[i-1]+v[i+1]+v[i-W]+v[i+W])/6}return v};
/* kind: a sample photo. No kind: the visitor's own photo, tinted by brightness only */
window.drawHeat=(out,img,kind)=>{
 const t=canvas(W,H),c=t.getContext('2d',{willReadFrequently:true}),iw=img.naturalWidth,ih=img.naturalHeight,s=Math.max(W/iw,H/ih);
 c.drawImage(img,(W-iw*s)/2,(H-ih*s)/2,iw*s,ih*s);
 const im=c.getImageData(0,0,W,H),d=im.data,lum=new Float32Array(W*H);for(let i=0;i<lum.length;i++)lum[i]=(d[i*4]*.3+d[i*4+1]*.5+d[i*4+2]*.2)/255;
 let v;
 if(kind){const M=MAPS[kind],g=n=>`rgb(${n*255|0},${n*255|0},${n*255|0})`;
  c.fillStyle=g(.16);c.fillRect(0,0,W,H);c.scale(W/M.w,W/M.w);c.lineJoin=c.lineCap='round';
  const path=p=>{c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y))};
  for(const[p,a,b]of M.area){const ys=p.map(q=>q[1]),G=c.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys));G.addColorStop(0,g(a));G.addColorStop(1,g(b));path(p);c.fillStyle=G;c.fill()}
  for(const[p,w,n]of M.pipe){path(p);c.strokeStyle=g(n);c.lineWidth=w;c.stroke()}
  for(const[x,y,r,n]of M.spot){const G=c.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,`rgba(255,255,255,${n})`);G.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=G;c.fillRect(x-r,y-r,r*2,r*2)}
  const m=c.getImageData(0,0,W,H).data;v=new Float32Array(W*H);for(let i=0;i<v.length;i++)v[i]=m[i*4]/255;
  const sharp=soft(v.slice(),2),halo=soft(v,14),flat=soft(lum.slice(),8);for(let i=0;i<v.length;i++)v[i]=sharp[i]*.78+halo[i]*.22+(lum[i]-flat[i])*.4;
 }else{v=soft(lum,2)}
 for(let i=0;i<v.length;i++)tint(d,i*4,v[i]);
 out.getContext('2d').putImageData(im,0,0)};
})();
