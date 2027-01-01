/* Clark's Heating · thermal engine
   1. Assets   manifest-gated, deferred video (stills are plain <img> tags in index.html)
   2. Hero     static winter scene + live thermal lens, sampled from the hero poster or video; a drawn scene is the fallback
   3. Studio   equipment illustrations and the photo-to-thermal converter used by the scanner
   4. Ambient  window frost */
(()=>{
'use strict';
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mix=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const rest=()=>new Promise(r=>setTimeout(r));
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};

/* tiling value noise */
const N=128,nz=new Float32Array(N*N);{const r=rng(7);for(let i=0;i<N*N;i++)nz[i]=r()}
const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx*=fx*(3-2*fx);fy*=fy*(3-2*fy);const a=xi&127,b=(xi+1)&127,c=(yi&127)*N,d=((yi+1)&127)*N;return mix(mix(nz[c+a],nz[c+b],fx),mix(nz[d+a],nz[d+b],fx),fy)};
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.1+9,y*2.1)*.29+vn(x*4.3,y*4.3+5)*.16;

/* temperature palette: obsidian, cobalt, frost, ember, amber, white-hot */
const LUT=new Uint8Array(256*3);{const s=[[0,4,8,22],[.14,9,32,78],[.3,26,104,176],[.4,56,189,248],[.5,98,70,150],[.58,170,48,82],[.68,255,90,31],[.84,255,176,32],[1,255,249,230]];for(let i=0;i<256;i++){const t=i/255;let k=0;while(k<s.length-2&&t>s[k+1][0])k++;const u=(t-s[k][0])/(s[k+1][0]-s[k][0]);for(let j=0;j<3;j++)LUT[i*3+j]=mix(s[k][j+1],s[k+1][j+1],u)}}

/* run fn every frame, only while el is on screen and the tab is visible */
function whileVisible(el,fn){
 let on=false,raf=0;
 const tick=n=>{raf=0;if(!on||document.hidden||reduced.matches)return;fn(n);raf=requestAnimationFrame(tick)};
 const kick=()=>{if(on&&!raf&&!document.hidden&&!reduced.matches)raf=requestAnimationFrame(tick)};
 new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;kick()}).observe(el);
 document.addEventListener('visibilitychange',kick);reduced.addEventListener('change',kick);
}
const whenNear=(el,fn,margin='500px')=>{const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();fn()}},{rootMargin:margin});io.observe(el)};

/* ───────── 1. Assets ───────── */
const CLIPS=['hero-winter-hearth-16x9.mp4','hero-winter-hearth-9x16.mp4','macro-burner-flame-16x9.mp4','frost-thaw-window-16x9.mp4'];
const noVideo=()=>reduced.matches||!!navigator.connection?.saveData;
const clips=(location.protocol==='file:'?Promise.resolve({}):fetch('assets/manifest.json').then(r=>r.ok?r.json():{}).catch(()=>({})))
 .then(m=>new Set((Array.isArray(m.available)?m.available:[]).filter(f=>CLIPS.includes(f))));
const url=f=>'assets/'+f;
const loadImage=src=>new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=no;i.src=src});
/* resolves once the page has loaded and the main thread is quiet */
const settled=new Promise(r=>{const idle=()=>window.requestIdleCallback?requestIdleCallback(()=>r(),{timeout:3000}):setTimeout(r,400);document.readyState==='complete'?idle():addEventListener('load',idle,{once:true})});
/* silent loop: nothing downloads until it is on screen, and it pauses when it leaves */
function makeVideo(file){
 const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='none';v.tabIndex=-1;v.setAttribute('aria-hidden','true');v.className='asset';v.src=url(file);
 let seen=false;const sync=()=>{seen&&!reduced.matches?v.play().catch(()=>{}):v.pause()};
 v.addEventListener('playing',()=>v.classList.add('in'),{once:true});v.addEventListener('error',()=>v.remove());
 const io=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;sync()});io.observe(v);reduced.addEventListener('change',sync);
 v.stop=()=>{io.disconnect();reduced.removeEventListener('change',sync);v.pause();v.removeAttribute('src');v.load();v.remove()};
 return v;
}
/* data-clip="file" slots: ambient accents, attached only when the visitor gets close */
clips.then(have=>document.querySelectorAll('[data-clip]').forEach(slot=>{
 const f=slot.dataset.clip;if(have.has(f))whenNear(slot,()=>{if(!noVideo())slot.append(makeVideo(f))},'200px');
}));

/* ───────── 2. Hero ───────── */
const hero=document.getElementById('hero');
if(hero){
const scene=document.getElementById('scene'),over=document.getElementById('thermal'),slot=document.getElementById('heroMedia'),cx=over.getContext('2d');
let W=0,H=0,D,OD,mob,S,ox,oy,heat,lw,lh,lc,lx,img,flakes=[],chim,ready=false,run=0,media=null,mc,mx,mapAt=0,hid;
const poster=slot.querySelector('img'),tallMq=matchMedia('(max-aspect-ratio:4/5)');
/* where things sit in the footage, as fractions of the frame: lens resting point, chimney, boiler behind the foundation */
const MARK={wide:{lens:[.57,.47],chim:[.762,.06],boil:[.6,.8]},tall:{lens:[.5,.5],chim:[.58,.235],boil:[.47,.695]}};
/* footage pixel -> hero pixel, matching object-fit:cover on the media box */
let fitBox;const place=()=>{const mw=media.videoWidth||media.naturalWidth,mh=media.videoHeight||media.naturalHeight,bw=slot.offsetWidth,bh=slot.offsetHeight,s=Math.max(bw/mw,bh/mh),w=mw*s,h=mh*s;fitBox={x:slot.offsetLeft+(bw-w)/2,y:slot.offsetTop+(bh-h)/2,w,h};return mw>mh?MARK.wide:MARK.tall};
const at=([x,y])=>[fitBox.x+x*fitBox.w,fitBox.y+y*fitBox.h];
/* pinhole camera, world units are metres */
const cam=[-10,2.1,-20],yaw=Math.atan2(15.5,24),cs=Math.cos(yaw),sn=Math.sin(yaw);
const P=(x,y,z)=>{const a=x-cam[0],b=y-cam[1],c=z-cam[2],zr=Math.max(.5,a*sn+c*cs);return[ox+(a*cs-c*sn)/zr*S,oy-b/zr*S]};

/* paints the whole scene; h=true paints temperature as a grey value instead of light */
function* paint(c,h){
 const R=rng(21),g=v=>{v=Math.round(v*255);return`rgb(${v},${v},${v})`},K=(col,t)=>h?g(t):col;
 const poly=(pts,f,st,w)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();if(f){c.fillStyle=f;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=w||1;c.stroke()}};
 const lg=(p,q,st)=>{const G=c.createLinearGradient(p[0],p[1],q[0],q[1]);st.forEach(s=>G.addColorStop(s[0],s[1]));return G};
 const rad=(x,y,r,col,a)=>{if(h)return;const G=c.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,`rgba(${col},${a})`);G.addColorStop(.35,`rgba(${col},${a*.36})`);G.addColorStop(1,`rgba(${col},0)`);c.fillStyle=G;c.fillRect(x-r,y-r,2*r,2*r)};
 const hor=oy;
 // sky
 if(h){c.fillStyle=lg([0,0],[0,hor],[[0,g(.02)],[1,g(.12)]]);c.fillRect(0,0,W,H)}
 else{
  c.fillStyle=lg([0,0],[0,hor],[[0,'#04060b'],[.3,'#081221'],[.62,'#12273f'],[.86,'#2d4a66'],[1,'#6b6f7c']]);c.fillRect(0,0,W,H);
  c.globalCompositeOperation='lighter';
  const gx=ox+S*.18;c.save();c.translate(gx,hor);c.scale(2.7,.55);rad(0,0,S*.45,'255,120,60',.42);c.restore();
  for(let i=0;i<230;i++){const y=Math.pow(R(),1.5)*hor*.72;c.fillStyle=`rgba(200,222,255,${(.15+R()*.6)*(1-y/hor)})`;const s=R()<.07?1.7:.9;c.fillRect(R()*W,y,s,s)}
  c.globalCompositeOperation='source-over';
  // thin cloud bands
  for(let i=0;i<46;i++){const y=hor*(.35+R()*.6),x=R()*W,w=W*(.08+R()*.2);c.save();c.translate(x,y);c.scale(w/40,.5+R()*.9);rad(0,0,40,R()<.5?'130,150,178':'18,30,48',.1);c.restore()}
 }
 yield;
 // hills + treelines
 for(let k=0;k<4;k++){
  const amp=[.13,.095,.06,.034][k]*S,base=hor-[.055,.03,.012,-.004][k]*S,f=[.003,.005,.008,.012][k];
  c.beginPath();c.moveTo(0,H);
  for(let x=0;x<=W+2;x+=2){let y=base-fbm(x*f+k*31,k*9+2)*amp*1.5+amp*.4;const t=k?Math.pow(vn(x*.16*(1+k*.1),k*17),2)*S*[0,.032,.045,.06][k]+vn(x*.7,k*5)*S*.01:0;c.lineTo(x,y-t)}
  c.lineTo(W,H);c.closePath();
  c.fillStyle=K(['#35506c','#213851','#14263a','#0b1724'][k],[.13,.15,.16,.18][k]);c.fill();
  if(!h){c.fillStyle=lg([0,hor-S*.16],[0,hor+S*.02],[[0,'rgba(110,135,165,0)'],[1,`rgba(125,135,155,${[.28,.2,.13,.05][k]})`]]);c.fillRect(0,hor-S*.16,W,S*.2)}
 }
 yield;
 // snowfield
 const gy=x=>hor+S*.012+Math.sin(x*.004+1)*S*.006;
 c.beginPath();c.moveTo(0,H);for(let x=0;x<=W+6;x+=6)c.lineTo(x,gy(x));c.lineTo(W,H);c.closePath();
 c.fillStyle=h?g(.1):lg([0,hor],[0,H],[[0,'#54708d'],[.12,'#3a536e'],[.42,'#1c2c3e'],[1,'#0a111a']]);c.fill();
 if(!h)for(let i=0;i<240;i++){const t=Math.pow(R(),1.7),y=hor+S*.02+t*(H-hor),x=R()*W,w=(30+R()*150)*(.4+t);c.save();c.translate(x,y);c.scale(w/20,.14+t*.3);rad(0,0,20,R()<.56?'150,184,216':'4,9,16',.11);c.restore()}
 yield;
 // trees
 const limb=(x,y,a,l,w,d)=>{const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x2)/2+(R()-.5)*l*.22,(y+y2)/2,x2,y2);c.stroke();if(d)for(let i=0,n=R()<.35?3:2;i<n;i++)limb(x2,y2,a+(R()-.5)*1.25+(i-.5)*.34,l*(.66+R()*.2),w*.64,d-1)};
 const bare=(wx,wz,ht,d)=>{const p=P(wx,0,wz),q=P(wx,ht,wz),L=(p[1]-q[1])*.27;c.strokeStyle=K('#070c13',.2);c.lineCap='round';limb(p[0],p[1]+2,-Math.PI/2+(R()-.5)*.1,L,L*.085,d)};
 const pine=(wx,wz,ht)=>{const p=P(wx,0,wz),q=P(wx,ht,wz),hh=p[1]-q[1],n=13;
  for(let i=0;i<n;i++){const t=i/n,y=q[1]+hh*t*.94,w=hh*.24*(t*.9+.05);c.beginPath();c.moveTo(p[0],y-hh*.07);
   for(let j=0;j<=8;j++){const u=j/8*2-1;c.lineTo(p[0]+u*w*(1+(R()-.5)*.2),y+hh*.055*(1-Math.abs(u)*.1)+(j%2?-hh*.016:hh*.012)+Math.abs(u)*hh*.018)}
   c.closePath();c.fillStyle=K(i%2?'#0a1520':'#0d1a27',.17);c.fill();
   if(!h){c.strokeStyle='rgba(150,182,212,.3)';c.lineWidth=Math.max(.7,hh*.007);c.beginPath();c.moveTo(p[0]-w*.84,y+hh*.055);c.quadraticCurveTo(p[0]-w*.35,y+hh*.012,p[0]-w*.08,y-hh*.03);c.stroke()}}};
 pine(-9,19,10);pine(-4,24,13);pine(-13,26,12);yield;bare(5,19,13,7);yield;pine(22,20,13);pine(27,24,15);bare(17,15,11,7);pine(33,20,12);
 yield;
 // --- house helpers
 const F=(x0,y0,x1,y1)=>[P(x0,y0,0),P(x1,y0,0),P(x1,y1,0),P(x0,y1,0)],Sd=(z0,y0,z1,y1)=>[P(0,y0,z0),P(0,y0,z1),P(0,y1,z1),P(0,y1,z0)];
 const clap=(mk,y0,y1,a)=>{if(h)return;c.strokeStyle=a;c.lineWidth=.8;for(let y=y0;y<y1;y+=.19){const[p,q]=mk(y);c.beginPath();c.moveTo(...p);c.lineTo(...q);c.stroke()}};
 const win=(Q,a,y,w,ht,lit,sh)=>{ // Q(a0,y0,a1,y1)
  if(sh){[a-w/2-.5,a+w/2+.08].forEach(s=>poly(Q(s,y,s+.42,y+ht),K('#0a1119',.3)))}
  poly(Q(a-w/2-.09,y-.1,a+w/2+.09,y+ht+.13),K('#6f8296',.42));
  const q=Q(a-w/2,y,a+w/2,y+ht);
  poly(q,h?g(.58+.36*lit):lg(q[3],q[0],lit>.3?[[0,`rgb(${mix(90,255,lit)},${mix(56,190,lit)},${mix(30,104,lit)})`],[.55,`rgb(${mix(110,255,lit)},${mix(60,156,lit)},${mix(30,58,lit)})`],[1,`rgb(${mix(80,214,lit)},${mix(40,98,lit)},${mix(20,28,lit)})`]]:[[0,'#1b2d42'],[1,'#0d1723']]));
  c.strokeStyle=K(lit>.3?'rgba(44,18,6,.9)':'#41536a',.6);
  for(let i=1;i<3;i++){const u=a-w/2+w*i/3,p=Q(u,y,u,y+ht);c.lineWidth=.9;c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[2]);c.stroke()}
  for(let j=1;j<4;j++){const p=Q(a-w/2,y+ht*j/4,a+w/2,y+ht*j/4);c.lineWidth=j==2?1.9:.9;c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1]);c.stroke()}
  if(lit>.3&&!h){const m=Q(a,y+ht/2,a,y+ht/2)[0];c.globalCompositeOperation='lighter';rad(m[0],m[1],S*.085,'255,138,48',.42*lit);c.globalCompositeOperation='source-over'}
 };
 // ell
 const ex=17.2,ez0=2.2,ez1=7,ee=2.9,er=5;
 poly([P(12,0,ez0),P(ex,0,ez0),P(ex,ee,ez0),P(12,ee,ez0)],K('#182432',.3));
 clap(y=>[P(12,y,ez0),P(ex,y,ez0)],.2,ee,'rgba(0,0,0,.32)');
 win((a,b,d,e)=>[P(a,b,ez0),P(d,b,ez0),P(d,e,ez0),P(a,e,ez0)],15.2,.95,1.05,1.45,.85,1);
 poly([P(11.9,ee,ez0-.25),P(ex+.2,ee,ez0-.25),P(ex+.2,er,4.6),P(11.9,er,4.6)],h?g(.24):lg(P(14,er,4.6),P(14,ee,ez0),[[0,'#7f98b1'],[1,'#4b6580']]));
 yield;
 // main walls
 const fw=F(0,0,12,5.6);poly(fw,h?lg(P(6,0,0),P(6,5.6,0),[[0,g(.5)],[.3,g(.38)],[1,g(.33)]]):lg(P(0,3,0),P(12,3,0),[[0,'#2c3b4c'],[1,'#1b2735']]));
 const gw=[P(0,0,0),P(0,0,8),P(0,5.6,8),P(0,9,4),P(0,5.6,0)];poly(gw,h?g(.34):lg(P(0,3,0),P(0,3,8),[[0,'#151f2b'],[1,'#0e1620']]));
 clap(y=>[P(0,y,0),P(12,y,0)],.3,5.6,'rgba(2,6,11,.42)');
 clap(y=>{const k=y>5.6?(y-5.6)/3.4*4:0;return[P(0,y,k),P(0,y,8-k)]},.3,8.9,'rgba(0,0,0,.34)');
 // foundation, corner boards, cornice
 poly(F(0,0,12,.34),K('#0d141c',.62));poly(Sd(0,0,8,.34),K('#090e15',.55));
 poly(F(0,.3,.26,5.6),K('#7c90a4',.36));poly(F(11.74,.3,12,5.6),K('#54677b',.36));poly(Sd(0,.3,.26,5.6),K('#3f5164',.36));
 yield;
 // windows
 const bays=[1.55,3.75,8.25,10.45],lit=[1,.92,1,.9],lu=[.8,.12,.95,.12];
 bays.forEach((b,i)=>{win(F,b,1.05,1.05,1.75,lit[i],1);win(F,b,3.45,1.05,1.6,lu[i],1)});win(F,6,3.45,1.05,1.6,.7,1);
 [2.2,5.8].forEach((z,i)=>{win(Sd,z,1.05,1,1.75,i?.1:.9);win(Sd,z,3.45,1,1.6,i?.72:.1)});win(Sd,4,6.3,.8,1.1,.55);
 yield;
 // door surround
 poly(F(5.05,.3,6.95,3),K('#8598ab',.45));poly(F(5.52,.3,6.48,2.45),K('#4a1710',.55));poly(F(5.52,2.5,6.48,2.82),K('#FFC36B',.95));
 poly(F(5.18,.3,5.42,2.45),K('#e0883c',.9));poly(F(6.58,.3,6.82,2.45),K('#e0883c',.9));
 poly([P(4.85,3,-.25),P(7.15,3,-.25),P(6,3.5,-.25)],K('#a3b5c6',.4));
 c.strokeStyle=K('rgba(0,0,0,.5)',.45);c.lineWidth=.8;[[5.62,.5,5.95,1.3],[6.05,.5,6.38,1.3],[5.62,1.45,5.95,2.3],[6.05,1.45,6.38,2.3]].forEach(q=>poly(F(...q),null,c.strokeStyle,.8));
 [5.05,6.95].forEach(x=>{const p=P(x<6?4.75:7.25,2.25,-.05);if(h){c.fillStyle=g(.95);c.fillRect(p[0]-1.5,p[1]-2,3,4)}else{c.fillStyle='#ffe3ab';c.fillRect(p[0]-1.5,p[1]-2.5,3,5);c.globalCompositeOperation='lighter';rad(p[0],p[1],S*.06,'255,170,80',.75);c.globalCompositeOperation='source-over'}});
 poly([P(4.9,.3,-1),P(7.1,.3,-1),P(7.1,.3,0),P(4.9,.3,0)],K('#8ea4ba',.3));poly([P(4.9,0,-1),P(7.1,0,-1),P(7.1,.3,-1),P(4.9,.3,-1)],K('#2b3948',.3));
 yield;
 // roof
 poly([P(-.3,5.5,-.4),P(12.3,5.5,-.4),P(12.3,9.1,4),P(-.3,9.1,4)],h?lg(P(6,9,4),P(6,5.5,0),[[0,g(.36)],[1,g(.2)]]):lg(P(4,9.1,4),P(5,5.5,-.4),[[0,'#a9bfd3'],[.3,'#7f99b3'],[1,'#4b6682']]));
 if(!h){for(let i=0;i<26;i++){const x=R()*12,t=R(),p=P(x,5.5+3.6*t,-.4+4.4*t);c.save();c.translate(...p);c.scale(1.9,.5);rad(0,0,S*.03,R()<.5?'205,224,242':'40,62,88',.3);c.restore()}}
 poly([P(-.3,5.24,-.4),P(12.3,5.24,-.4),P(12.3,5.52,-.4),P(-.3,5.52,-.4)],K('#c4d3e0',.3));
 poly([P(-.3,5.24,-.4),P(-.3,5.55,-.4),P(-.3,9.16,4),P(-.3,8.8,4)],K('#93a7ba',.3));poly([P(-.3,5.24,8.4),P(-.3,5.55,8.4),P(-.3,9.16,4),P(-.3,8.8,4)],K('#5d7084',.3));
 // icicles
 if(!h){c.fillStyle='rgba(205,228,246,.7)';for(let x=0;x<12.2;x+=.17){const p=P(x,5.24,-.4),l=S*(.002+Math.pow(R(),3)*.02);c.beginPath();c.moveTo(p[0]-.9,p[1]);c.lineTo(p[0]+.9,p[1]);c.lineTo(p[0],p[1]+l);c.fill()}}
 yield;
 // centre chimney
 poly([P(5.2,8.2,3.3),P(6.9,8.2,3.3),P(6.9,11,3.3),P(5.2,11,3.3)],h?lg(P(6,8.2,3.3),P(6,11,3.3),[[0,g(.6)],[1,g(.95)]]):lg(P(5.2,9,3.3),P(6.9,9,3.3),[[0,'#4a2c28'],[1,'#2f1d1e']]));
 poly([P(5.2,8.2,3.3),P(5.2,8.9,4.7),P(5.2,11,4.7),P(5.2,11,3.3)],K('#1e1416',.7));
 if(!h){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.6;for(let y=8.4;y<11;y+=.2){c.beginPath();c.moveTo(...P(5.2,y,3.3));c.lineTo(...P(6.9,y,3.3));c.stroke()}}
 poly([P(5.05,11,3.15),P(7.05,11,3.15),P(7.05,11.28,3.15),P(5.05,11.28,3.15)],K('#b9cbdb',.9));
 // basement boiler, only the thermal camera sees it
 if(h){const p=P(8.9,.75,0);const G=c.createRadialGradient(p[0],p[1],0,p[0],p[1],S*.088);G.addColorStop(0,'rgba(255,255,255,1)');G.addColorStop(.32,'rgba(255,255,255,.62)');G.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=G;c.fillRect(p[0]-S*.1,p[1]-S*.1,S*.2,S*.2);
  c.strokeStyle='rgba(255,255,255,.34)';c.lineWidth=S*.006;c.beginPath();c.moveTo(...P(8.9,.8,0));c.lineTo(...P(9.35,3.1,0));c.lineTo(...P(2.6,3.1,0));c.moveTo(...P(7.1,3.1,0));c.lineTo(...P(7.1,5.3,0));c.stroke()}
 yield;
 // light on spotShown
 if(!h){c.globalCompositeOperation='lighter';c.filter=`blur(${Math.max(3,S*.007)}px)`;
  [...bays,6].forEach((b,i)=>{const w=i==4?.9:.62;poly([P(b-w,0,-.5),P(b+w,0,-.5),P(b+w*1.9-.5,0,-7.5),P(b-w*1.9-.5,0,-7.5)],lg(P(b,0,-.4),P(b,0,-7.5),[[0,'rgba(255,142,54,.66)'],[.35,'rgba(255,112,40,.24)'],[1,'rgba(255,90,31,0)']]))});
  poly([P(-.5,0,1.5),P(-.5,0,2.9),P(-5.5,0,3.6),P(-5.5,0,.9)],lg(P(-.4,0,2),P(-5.5,0,2),[[0,'rgba(255,132,50,.5)'],[1,'rgba(255,90,31,0)']]));
  c.filter='none';const m=P(6,.5,-2);c.save();c.translate(...m);c.scale(2.5,.5);rad(0,0,S*.17,'255,110,40',.28);c.restore();c.globalCompositeOperation='source-over'}
 yield;
 // walk + fence
 const post=(x,z,ht)=>{poly([P(x-.07,0,z),P(x+.07,0,z),P(x+.07,ht,z),P(x-.07,ht,z)],K('#9fb4c8',.17))};
 const rail=(x0,x1,z,y)=>poly([P(x0,y,z),P(x1,y,z),P(x1,y+.09,z),P(x0,y+.09,z)],K('#7e95ac',.16));
 [[1.2,4.6],[7.4,19]].forEach(([a,b])=>{rail(a,b,-5,.35);rail(a,b,-5,.8);for(let x=a;x<=b;x+=.34)post(x,-5,1.08)});
 [4.6,7.4].forEach(x=>{poly([P(x-.16,0,-5),P(x+.16,0,-5),P(x+.16,1.45,-5),P(x-.16,1.45,-5)],K('#bccddd',.18))});
 yield;bare(-7,9,12,8);if(!mob)pine(21,4,9);
}
const lens={x:0,y:0,hx:0,hy:0,tx:0,ty:0,r:0,last:-9e9,open:0};
const drain=async(g,id)=>{let t=performance.now();while(!g.next().done){if(performance.now()-t>8){await rest();if(id!==run)return false;t=performance.now()}}return id===run};

async function build(){
 const id=++run;ready=false;
 W=hero.clientWidth;H=hero.clientHeight;const dpr=devicePixelRatio||1;D=Math.min(dpr,2);OD=Math.min(dpr,1.5);mob=W<=760;
 if(mob){const short=innerHeight<800;S=Math.min(W*1.2,short?H*.5:560);ox=W*(short?.44:.47);oy=Math.min(H*(short?.315:.37),306)-S*.095}
 else if(W<1100){S=W*.74;ox=W*.52;oy=H*.45-S*.095}
 else{S=Math.min(W*.645,H*1.04);ox=W*.584;oy=H*.618-S*.095}
 lw=mob?230:420;lh=Math.round(lw*H/W);lc=mk(lw,lh);lx=lc.getContext('2d');img=lx.createImageData(lw,lh);
 over.width=W*OD;over.height=H*OD;
 chim=P(6.05,11.3,3.3);
 const m=P(mob?7.2:W<1100?6:4.9,3.6,0);lens.hx=lens.tx=lens.x=m[0];lens.hy=lens.ty=lens.y=m[1];lens.r=S*(mob?.215:.2);
 const R=rng(5);flakes=Array.from({length:mob?90:220},()=>{const z=R();return{x:R()*W,y:R()*H,z,r:.5+z*z*1.9,v:14+z*46,p:R()*7}});
 if(media){
  const m=place(),l=at(m.lens),q=lw/W,[hx,hy]=at(m.chim).map(v=>v*q),[bx,by]=at(m.boil).map(v=>v*q),cr=S*q*.03,br=S*q*.05;
  chim=at(m.chim);lens.hx=lens.tx=lens.x=l[0];lens.hy=lens.ty=lens.y=l[1];
  /* heat only the thermal camera sees: flue and basement boiler */
  hid=new Float32Array(lw*lh);for(let y=0;y<lh;y++)for(let x=0;x<lw;x++){const c=((x-hx)/cr)**2+((y-hy-cr*.6)/cr/1.3)**2,b=((x-bx)/br)**2+((y-by)/br)**2;hid[y*lw+x]=.5*Math.exp(-c)+.62*Math.exp(-b)}
  mc=mk(lw,lh);mx=mc.getContext('2d',{willReadFrequently:true});heat=new Float32Array(lw*lh);
  if(readMedia()){ready=true;mapAt=performance.now();draw(reduced.matches?2000:mapAt);hero.classList.add('lit');return}
  media=null;hero.classList.add('drawn'); // pixels are unreadable (page opened from disk): use the drawn scene
 }
 const buf=mk(W*D,H*D);let c=buf.getContext('2d');c.scale(D,D);if(!await drain(paint(c,false),id))return;
 const t=mk(lw,lh);c=t.getContext('2d',{willReadFrequently:true});c.scale(lw/W,lw/W);if(!await drain(paint(c,true),id))return;
 const d=c.getImageData(0,0,lw,lh).data,a=new Float32Array(lw*lh);for(let i=0;i<a.length;i++)a[i]=d[i*4]/255;
 await rest();if(id!==run)return;
 /* bleed heat outward so edges read like a real sensor */
 let b=a.slice();for(let k=0;k<7;k++){const o=new Float32Array(b.length);for(let y=1;y<lh-1;y++)for(let x=1;x<lw-1;x++){const i=y*lw+x;o[i]=(b[i]*2+b[i-1]+b[i+1]+b[i-lw]+b[i+lw]+b[i-lw-1]+b[i+lw+1])/8}b=o;if(k%2){await rest();if(id!==run)return}}
 heat=new Float32Array(a.length);for(let i=0;i<a.length;i++)heat[i]=a[i]*.62+b[i]*.38;
 scene.width=buf.width;scene.height=buf.height;scene.getContext('2d').drawImage(buf,0,0);
 ready=true;draw(reduced.matches?2000:performance.now());hero.classList.add('lit');
}

/* temperature comes from the footage itself: bright + warm reads as hot */
function readMedia(){
 const q=lw/W;let d;
 try{mx.drawImage(media,fitBox.x*q,fitBox.y*q,fitBox.w*q,fitBox.h*q);d=mx.getImageData(0,0,lw,lh).data}catch{return false}
 for(let i=0,k=0;i<heat.length;i++,k+=4){const r=d[k],b=d[k+2];heat[i]=.15+Math.min(.21,(r*.3+d[k+1]*.5+b*.2)*.0025)+(r>b?(r-b)*.0034:0)+hid[i]}
 return true;
}

let spotShown=0;
function draw(now){
 if(!ready)return;
 const t=now/1000,still=reduced.matches;
 if(!still){
  if(now-lens.last>2600){lens.tx=lens.hx+Math.sin(t*.42)*S*.06;lens.ty=lens.hy+Math.sin(t*.31)*S*.022}
  lens.x+=(lens.tx-lens.x)*.085;lens.y+=(lens.ty-lens.y)*.085;lens.open+=(1-lens.open)*.05;
 }else lens.open=1;
 const LR=lens.r*(.55+.45*lens.open);
 cx.setTransform(OD,0,0,OD,0,0);cx.clearRect(0,0,W,H);
 if(!media)for(let i=0;i<13;i++){const k=((t*.07+i/13)%1),x=chim[0]+k*S*.17+Math.sin(k*7+i)*S*.008,y=chim[1]-k*S*.2,r=S*(.01+k*.05),G=cx.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,`rgba(176,190,208,${.17*(1-k)*Math.min(1,k*9)})`);G.addColorStop(1,'rgba(176,190,208,0)');cx.fillStyle=G;cx.fillRect(x-r,y-r,r*2,r*2)}
 /* thermal field, computed only inside the lens */
 const q=lw/W,px=img.data,X=lens.x*q,Y=lens.y*q,rr=LR*q,cxx=chim[0]*q,cyy=chim[1]*q;
 const M=rr*1.32,y0=Math.max(0,Y-M|0),y1=Math.min(lh,Y+M|0),x0=Math.max(0,X-M|0),x1=Math.min(lw,X+M|0);
 px.fill(0);
 /* footage is re-read 12 times a second; the lens itself still moves every frame */
 if(media&&media.videoWidth&&!media.paused&&now-mapAt>80){mapAt=now;readMedia()}
 let spot=.3;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const dx=(x-X)/rr,dy=(y-Y)/rr/.94,n=vn(x*.055+t*.25,y*.055-t*.5),d=Math.sqrt(dx*dx+dy*dy)+(n-.5)*.3;if(d>1.16)continue;
  const i=y*lw+x,up=cyy-y;let h=heat[i]+(n-.5)*.09;
  if(up>-2&&up<lh*.3){const sp=3+up*.16,c=(x-cxx-up*.42-Math.sin(up*.09-t*1.7)*up*.07)/sp;h+=Math.exp(-c*c)*(1-up/(lh*.3))*(.42+.5*vn(x*.12,y*.1+t*2.4))}
  if(x===(X|0)&&y===(Y|0))spot=h;
  h+=(nz[(i*7+(t*12|0)*131)&16383]-.5)*.035;
  const e=1-ss(.7,1.16,d),j=(cl(h)*255|0)*3,o=i*4;px[o]=LUT[j];px[o+1]=LUT[j+1];px[o+2]=LUT[j+2];px[o+3]=e*246;
 }
 lx.putImageData(img,0,0);cx.imageSmoothingQuality='high';cx.drawImage(lc,0,0,W,H);
 {const r=LR*1.9,G=cx.createRadialGradient(lens.x,lens.y,0,lens.x,lens.y,r);G.addColorStop(0,'rgba(255,90,31,.12)');G.addColorStop(.5,'rgba(255,90,31,.05)');G.addColorStop(.75,'rgba(56,189,248,.04)');G.addColorStop(1,'rgba(56,189,248,0)');cx.fillStyle=G;cx.fillRect(lens.x-r,lens.y-r,r*2,r*2)}
 /* viewfinder */
 {const r=LR*.97,a=12;cx.strokeStyle='rgba(255,255,255,.82)';cx.lineWidth=1.3;cx.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v])=>{const X=lens.x+u*r,Y=lens.y+v*r;cx.moveTo(X-u*a,Y);cx.lineTo(X,Y);cx.lineTo(X,Y-v*a)});cx.moveTo(lens.x-7,lens.y);cx.lineTo(lens.x+7,lens.y);cx.moveTo(lens.x,lens.y-7);cx.lineTo(lens.x,lens.y+7);cx.stroke();
  spotShown+=(spot-spotShown)*(still?1:.14);
  cx.font='500 11px "JetBrains Mono",ui-monospace,monospace';cx.shadowColor='#000';cx.shadowBlur=6;cx.fillStyle='rgba(255,255,255,.92)';
  cx.textAlign='left';cx.fillText('THERMAL · DEMO',lens.x-r+6,lens.y+r-9);cx.textAlign='right';cx.fillText(Math.round(8+cl(spotShown)*156)+'°F',lens.x+r-6,lens.y-r+17);cx.shadowBlur=0}
 if(!media){cx.fillStyle='#e2eefa';for(const f of flakes){const y=(f.y+t*f.v)%(H+10)-5,x=((f.x+Math.sin(t*.5+f.p)*16+t*f.v*.2)%(W+10)+W+10)%(W+10)-5;cx.globalAlpha=.18+f.z*.52;cx.beginPath();cx.arc(x,y,f.r,0,7);cx.fill()}cx.globalAlpha=1}
}

const aim=e=>{if(reduced.matches||!ready)return;const b=hero.getBoundingClientRect();lens.tx=e.clientX-b.left;lens.ty=e.clientY-b.top;lens.last=performance.now()};
hero.addEventListener('pointermove',aim,{passive:true});hero.addEventListener('pointerdown',aim,{passive:true});

let clip=null;
async function heroVideo(){
 const have=await clips;await settled;if(noVideo())return;
 const pair=['hero-winter-hearth-9x16.mp4','hero-winter-hearth-16x9.mp4'],f=pair[tallMq.matches?0:1];if(!have.has(f))return;
 const v=clip=makeVideo(f);slot.append(v);
 v.addEventListener('playing',()=>{if(clip===v){media=v;place();mapAt=0}},{once:true});
}
/* the poster is already on screen; the lens reads it first and moves to the video once that plays */
requestAnimationFrame(()=>setTimeout(async()=>{
 const shown=await poster.decode().then(()=>true,()=>poster.complete&&poster.naturalWidth>0);
 if(shown)media=poster;else hero.classList.add('drawn');
 await build();whileVisible(hero,draw);
 let rt;new ResizeObserver(()=>{if(hero.clientWidth!==W||hero.clientHeight!==H){clearTimeout(rt);rt=setTimeout(build,120)}}).observe(hero);
 if(!media)return;
 heroVideo();
 tallMq.addEventListener('change',()=>{if(clip){clip.stop();clip=null}media=poster;poster.decode().catch(()=>{}).then(build).then(heroVideo)});
}));
}

/* ───────── 3. Studio ───────── */
const EW=640,EH=480;
/* small drawing kit shared by every illustration. h=true draws temperature */
function kit(c,h){
 const g=v=>{v=Math.round(cl(v)*255);return`rgb(${v},${v},${v})`};
 const grad=(x0,y0,x1,y1,st)=>{const G=c.createLinearGradient(x0,y0,x1,y1);st.forEach(s=>G.addColorStop(s[0],s[1]));return G};
 const METAL={copper:['#3b1609','#a4532a','#f0b084','#8d4220','#2e1108'],steel:['#14181e','#525c69','#a9b5c2','#444d59','#0f1216'],iron:['#08090b','#23272d','#565d67','#1b1e23','#060708'],brass:['#36270a','#a37d2c','#f3d98c','#8b6820','#2b1e07'],red:['#2f0705','#9c241a','#ef6a55','#7d1b13','#260504']};
 const bar=(m,t,x0,y0,x1,y1)=>h?g(t):grad(x0,y0,x1,y1,METAL[m].map((k,i)=>[[0,.24,.38,.72,1][i],k]));
 const seg=(x0,y0,x1,y1,w,m,t)=>{const v=x0===x1;c.fillStyle=v?bar(m,t,x0-w/2,0,x0+w/2,0):bar(m,t,0,y0-w/2,0,y0+w/2);v?c.fillRect(x0-w/2,Math.min(y0,y1),w,Math.abs(y1-y0)):c.fillRect(Math.min(x0,x1),y0-w/2,Math.abs(x1-x0),w)};
 const collar=(x,y,w,v,m,t)=>{const a=w*.78;v?seg(x,y-a/2,x,y+a/2,w*1.24,m,t):seg(x-a/2,y,x+a/2,y,w*1.24,m,t)};
 /* orthogonal pipe run with soldered elbows; t may be [start,end] to cool along its length */
 const pipe=(pts,w,m,t)=>{const T=Array.isArray(t)?t:[t,t],n=pts.length-1,at=i=>mix(T[0],T[1],i/n);
  for(let i=0;i<n;i++)seg(...pts[i],...pts[i+1],w,m,(at(i)+at(i+1))/2);
  for(let i=1;i<n;i++){const[x,y]=pts[i],G=c.createRadialGradient(x-w*.16,y-w*.18,0,x,y,w*.66);if(!h)[0,.34,1].forEach((s,k)=>G.addColorStop(s,METAL[m][[2,1,0][k]]));c.fillStyle=h?g(at(i)):G;c.beginPath();c.arc(x,y,w*.63,0,7);c.fill();
   [pts[i-1],pts[i+1]].forEach(([a,b])=>{const dx=Math.sign(a-x),dy=Math.sign(b-y);collar(x+dx*w*.95,y+dy*w*.95,w,dx===0,m,at(i))})}};
 const box=(x,y,w,hh,r,col,t)=>{c.beginPath();c.roundRect(x,y,w,hh,r);c.fillStyle=h?(Array.isArray(t)?grad(0,y,0,y+hh,t.map(([s,v])=>[s,g(v)])):g(t)):Array.isArray(col)?grad(x,0,x+w,0,col.map((k,i)=>[i/(col.length-1),k])):col;c.fill();
  if(!h){c.strokeStyle='rgba(255,255,255,.13)';c.lineWidth=1;c.stroke()}};
 const glow=(x,y,r,t,a=1)=>{const G=c.createRadialGradient(x,y,0,x,y,r),k=h?'255,255,255':'255,122,40';G.addColorStop(0,`rgba(${k},${a})`);G.addColorStop(.4,`rgba(${k},${a*.45})`);G.addColorStop(1,`rgba(${k},0)`);c.fillStyle=G;c.globalCompositeOperation='lighter';c.globalAlpha=t;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;c.globalCompositeOperation='source-over'};
 const gauge=(x,y,r,a,t)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=h?g(t):'#2a2f36';c.fill();if(h)return;c.beginPath();c.arc(x,y,r*.8,0,7);c.fillStyle='#e9e4d8';c.fill();c.strokeStyle='#33383f';c.lineWidth=1;for(let i=0;i<9;i++){const k=2.4+i*.56;c.beginPath();c.moveTo(x+Math.cos(k)*r*.6,y+Math.sin(k)*r*.6);c.lineTo(x+Math.cos(k)*r*.74,y+Math.sin(k)*r*.74);c.stroke()}c.strokeStyle='#c43a14';c.lineWidth=Math.max(1.4,r*.09);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6);c.stroke()};
 const valve=(x,y,w,v,t,col='red')=>{collar(x,y,w*1.25,v,'brass',t);v?seg(x+w*.5,y,x+w*1.35,y,w*.34,'brass',t):seg(x,y-w*1.35,x,y-w*.5,w*.34,'brass',t);v?seg(x+w*1.35,y-w*.8,x+w*1.35,y+w*.8,w*.36,col,t*.8):seg(x-w*.8,y-w*1.35,x+w*.8,y-w*1.35,w*.36,col,t*.8)};
 /* fieldstone cellar: wall + concrete floor */
 const cellar=(floor=404)=>{const R=rng(11);
  if(h){c.fillStyle=grad(0,0,0,EH,[[0,g(.13)],[.84,g(.17)],[1,g(.2)]]);c.fillRect(0,0,EW,EH);return}
  c.fillStyle='#0b0e13';c.fillRect(0,0,EW,EH);
  for(let y=-10;y<floor;){const rh=30+R()*20;for(let x=-R()*50;x<EW;){const w=44+R()*58,k=R();c.beginPath();c.roundRect(x+2,y+2,w-4,rh-4,9+R()*7);c.fillStyle=`hsl(${212+k*14} ${9+k*7}% ${10+k*7}%)`;c.fill();c.strokeStyle='rgba(190,212,236,.055)';c.lineWidth=1;c.stroke();x+=w}y+=rh}
  c.fillStyle=grad(0,floor,0,EH,[[0,'#191e26'],[1,'#0b0d11']]);c.fillRect(0,floor,EW,EH-floor);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(0,floor,EW,3);
  const G=c.createRadialGradient(215,60,10,290,200,420);G.addColorStop(0,'rgba(255,196,128,.24)');G.addColorStop(.45,'rgba(90,110,140,.06)');G.addColorStop(1,'rgba(0,0,0,.66)');c.fillStyle=G;c.fillRect(0,0,EW,EH)};
 const shadow=(x,y,rx)=>{if(h)return;c.save();c.translate(x,y);c.scale(1,.12);const G=c.createRadialGradient(0,0,0,0,0,rx);G.addColorStop(0,'rgba(0,0,0,.85)');G.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=G;c.fillRect(-rx,-rx,rx*2,rx*2);c.restore()};
 const line=(x0,y0,x1,y1,col,w=1)=>{if(h)return;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()};
 return{g,grad,seg,collar,pipe,box,glow,gauge,valve,cellar,shadow,line};
}
const JACKET=['#10151c','#2d3a49','#46586b','#2a3644','#0d1117'],PANEL=['#1c222a','#4b5664','#6d7a89','#434d59','#171b21'];
const DRAW={
 boiler(c,h){const k=kit(c,h);k.cellar();k.shadow(322,420,210);
  k.pipe([[322,150],[322,62],[640,62]],44,'steel',[.86,.5]);                       // flue
  k.pipe([[248,178],[248,92],[92,92],[92,0]],17,'copper',[.84,.7]);                // supply, hot
  k.pipe([[440,372],[520,372],[520,150],[578,150],[578,0]],17,'copper',[.3,.2]);  // return, cold
  k.pipe([[170,92],[170,150]],10,'copper',.5);k.box(146,148,48,76,22,['#3c0c08','#a32a1c','#d4543f','#7c1d13','#2c0805'],.3); // expansion tank
  k.box(218,150,210,262,10,JACKET,[[0,.62],[.45,.7],[1,.84]]);
  for(let i=1;i<5;i++)k.line(218+i*42,164,218+i*42,300,'rgba(0,0,0,.42)',2),k.line(220+i*42,164,220+i*42,300,'rgba(255,255,255,.07)');
  k.box(212,142,222,16,5,PANEL,.66);k.gauge(262,196,19,4.1,.55);k.box(344,180,58,32,4,'#0c1016',.5);if(!h){c.fillStyle='#FFB020';c.font='500 13px "JetBrains Mono",monospace';c.fillText('164°F',352,201)}
  k.box(262,312,122,76,7,['#14181d','#333b45','#14181d'],.86);k.box(286,328,74,42,5,'#200a04',1);if(!h){c.fillStyle=k.grad(0,328,0,370,[[0,'#ff7a2a'],[.6,'#ffc35c'],[1,'#fff0cf']]);c.beginPath();c.roundRect(290,332,66,34,3);c.fill()}
  k.glow(323,350,h?120:110,h?.6:.5);
  k.collar(520,262,30,true,'iron',.3);k.box(498,238,64,48,9,['#0d2318','#1f5a3c','#2f7c55','#143b28'],.33);k.box(556,246,22,32,5,['#16191e','#3b424c','#16191e'],.34); // circulator
  k.valve(520,326,17,true,.27);k.valve(248,122,17,true,.78);
  k.box(224,410,20,12,2,'#0a0c10',.4);k.box(402,410,20,12,2,'#0a0c10',.4)},
 furnace(c,h){const k=kit(c,h);k.cellar();k.shadow(322,422,200);
  k.box(0,52,262,74,4,['#1d232b','#58636f','#8c98a4'],[[0,.56],[1,.64]]);k.box(372,52,268,74,4,['#8c98a4','#58636f','#1a1f26'],[[0,.54],[1,.6]]);
  for(let x=30;x<640;x+=62)if(x<240||x>390)k.line(x,53,x,125,'rgba(0,0,0,.4)',2);
  k.box(236,44,166,112,4,PANEL,[[0,.66],[1,.8]]);                                     // plenum
  k.box(96,300,132,92,4,['#171c22','#4b5561','#66717d'],.21);k.box(96,140,74,186,4,['#14181e','#47515c','#2a313a'],.19);k.box(212,290,22,112,3,'#0d1116',.24); // return + filter slot
  k.box(230,154,180,262,8,PANEL,[[0,.56],[.4,.5],[.62,.4],[1,.26]]);
  k.line(232,296,408,296,'rgba(0,0,0,.6)',3);for(let i=0;i<6;i++)k.line(256,374+i*6,384,374+i*6,'rgba(0,0,0,.5)',2);
  k.box(250,178,140,96,6,'#07090c',.66);
  for(let i=0;i<4;i++){const x=270+i*33,t=i===0?.45:1;k.seg(x,262,x,240,13,'steel',.6);if(h)k.glow(x,222,28,t);else{c.globalCompositeOperation='lighter';const G=c.createLinearGradient(0,242,0,194);G.addColorStop(0,`rgba(56,140,255,${.95*t})`);G.addColorStop(.55,`rgba(96,190,255,${.55*t})`);G.addColorStop(1,`rgba(255,${i?176:140},${i?90:20},0)`);c.fillStyle=G;c.beginPath();c.moveTo(x-8,241);c.quadraticCurveTo(x-10,214,x+(i?0:5),i?192:214);c.quadraticCurveTo(x+10,214,x+8,241);c.fill();c.globalCompositeOperation='source-over'}}
  k.glow(330,222,h?90:100,h?.5:.25);
  k.pipe([[408,256],[486,256],[486,404]],13,'iron',.2);k.valve(452,256,13,false,.22,'brass');k.collar(486,352,13,true,'iron',.2);
  k.pipe([[408,188],[560,188],[560,0]],30,'steel',[.62,.44]);
  k.box(346,316,44,26,3,'#e6e0d2',.3);if(!h){c.fillStyle='#39404a';for(let i=0;i<4;i++)c.fillRect(351,321+i*5,i%2?24:34,2);c.fillStyle='#22C55E';c.beginPath();c.arc(262,330,3.4,0,7);c.fill()}},
 water(c,h){const k=kit(c,h);k.cellar();k.shadow(320,424,170);
  k.pipe([[320,96],[320,46],[640,46]],34,'steel',[.74,.48]);
  k.pipe([[276,104],[276,30],[150,30],[150,0]],15,'copper',[.82,.7]);k.pipe([[364,104],[364,70],[470,70],[470,0]],15,'copper',[.24,.17]);k.valve(430,70,15,false,.2);
  const cyl=['#12171d','#5d6875','#a3aeba','#69747f','#2a313a','#0d1014'];
  k.box(226,102,188,312,26,cyl,[[0,.72],[.35,.66],[.6,.5],[.74,.3],[.86,.27],[1,.5]]);
  if(!h){c.fillStyle='rgba(0,0,0,.26)';c.beginPath();c.ellipse(320,112,90,10,0,0,7);c.fill();k.line(226,150,414,150,'rgba(0,0,0,.28)',2);k.line(226,346,414,346,'rgba(0,0,0,.28)',2)}
  k.pipe([[414,142],[442,142],[442,394]],12,'copper',[.5,.22]);k.collar(428,142,17,false,'brass',.5);
  k.box(286,182,68,92,4,'#e6e0d2',.6);if(!h){c.fillStyle='#FF5A1F';c.fillRect(286,182,68,14);c.fillStyle='#39404a';for(let i=0;i<9;i++)c.fillRect(294,204+i*7,i%3?50:34,2)}
  k.box(290,312,60,38,6,['#12151a','#3b434d','#12151a'],.4);if(!h){c.fillStyle='#c43a14';c.beginPath();c.arc(320,331,10,0,7);c.fill();k.line(320,331,320,323,'#fff',2)}
  k.pipe([[350,331],[530,331],[530,404]],11,'iron',.18);k.valve(488,331,11,false,.18,'brass');
  k.box(278,368,84,32,5,'#0a0c10',.84);if(!h){c.fillStyle=k.grad(284,0,356,0,[[0,'#1c55a8'],[.5,'#7ec6ff'],[1,'#1c55a8']]);c.beginPath();c.roundRect(292,382,56,7,3);c.fill()}
  k.glow(320,386,h?54:70,h?.8:.22)}
};
/* heat map canvas -> false-colour thermal canvas */
function colorize(src,w,h,photo){
 const t=mk(w,h),c=t.getContext('2d',{willReadFrequently:true});
 if(photo){const s=Math.max(w/photo.w,h/photo.h);c.drawImage(src,(w-photo.w*s)/2,(h-photo.h*s)/2,photo.w*s,photo.h*s)}else c.drawImage(src,0,0,w,h);
 const im=c.getImageData(0,0,w,h),d=im.data,v=new Float32Array(w*h);let lo=1,hi=0;
 for(let i=0;i<v.length;i++){const o=i*4,a=photo?(d[o]*.34+d[o+1]*.46+d[o+2]*.2)/255*.72+Math.max(0,d[o]-d[o+2])/255*.6:d[o]/255;v[i]=a;if(a<lo)lo=a;if(a>hi)hi=a}
 for(let p=0;p<2;p++)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;v[i]=(v[i]*2+v[i-1]+v[i+1]+v[i-w]+v[i+w])/6}
 const R=rng(3),sp=Math.max(.05,hi-lo);
 for(let i=0;i<v.length;i++){const a=photo?.06+(v[i]-lo)/sp*.94:v[i],j=(cl(a+(R()-.5)*.035)*255|0)*3,o=i*4;d[o]=LUT[j];d[o+1]=LUT[j+1];d[o+2]=LUT[j+2];d[o+3]=255}
 c.putImageData(im,0,0);return t;
}
const blit=(cv,src)=>{cv.getContext('2d').drawImage(src,0,0,cv.width,cv.height)};
const heatCache={},photoHeat={};
/* temperature drawn over each sample photo, in that photo's own pixels.
   area [points, top temp, bottom temp] · pipe [points, width, temp] · spot [x, y, radius, strength] */
const MAPS={
 boiler:{w:1200,area:[[[[262,345],[325,308],[750,322],[750,640],[560,822],[285,755]],.56,.5],[[[315,410],[445,432],[445,705],[325,662]],.66,.78],[[[285,675],[515,742],[515,832],[285,756]],.6,.6],[[[785,262],[918,262],[915,428],[785,428]],.34,.3]],
  pipe:[[[[558,0],[558,235]],32,.78],[[[372,45],[372,290]],28,.5],[[[312,300],[312,124],[420,128],[690,135],[690,270]],20,.86],[[[690,122],[1200,110]],20,.78],[[[465,300],[465,243],[612,236]],18,.74],[[[857,120],[857,248]],15,.5],[[[622,318],[622,211],[1200,211]],20,.27],[[[762,330],[764,205]],17,.25],[[[745,238],[1200,249]],14,.24]],spot:[[385,610,120,.4]]},
 water:{w:1200,area:[[[[540,200],[843,200],[838,600],[541,600]],.74,.62],[[[541,600],[838,600],[828,725],[542,725]],.3,.27],[[[542,725],[828,725],[805,835],[665,862],[545,800]],.5,.72]],
  pipe:[[[[597,0],[597,70]],15,.8],[[[757,190],[766,14],[612,27]],18,.84],[[[727,185],[731,48],[610,48]],16,.22],[[[662,185],[662,76],[488,88],[488,149],[630,150],[634,185]],17,.5]],spot:[[675,830,110,.3]]},
 furnace:{w:1056,area:[[[[232,165],[300,75],[300,230],[232,245]],.48,.46],[[[565,45],[1056,0],[1056,100],[800,150],[565,140]],.6,.54],[[[302,150],[350,75],[460,40],[565,45],[552,305],[305,310]],.66,.76],[[[280,330],[352,317],[352,740],[280,640]],.44,.25],[[[352,317],[655,317],[655,697],[352,725]],.58,.24]],
  pipe:[[[[590,175],[590,300]],12,.26],[[[0,149],[270,158]],20,.3]],spot:[[412,425,34,.14],[472,425,36,.5],[532,425,36,.5],[592,425,36,.5]]}
};
function sampleHeat(kind,im){
 if(photoHeat[kind])return photoHeat[kind];
 const w=400,h=300,M=MAPS[kind],q=w/M.w,t=mk(w,h),c=t.getContext('2d',{willReadFrequently:true}),k=kit(c,true);
 c.drawImage(im,0,0,w,h);const id=c.getImageData(0,0,w,h),p=id.data,lum=new Float32Array(w*h);for(let i=0;i<lum.length;i++)lum[i]=(p[i*4]*.3+p[i*4+1]*.5+p[i*4+2]*.2)/255;
 const soften=(v,n)=>{for(;n--;)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;v[i]=(v[i]*2+v[i-1]+v[i+1]+v[i-w]+v[i+w])/6}return v};
 c.fillStyle=k.grad(0,0,0,h,[[0,k.g(.14)],[1,k.g(.18)]]);c.fillRect(0,0,w,h);c.scale(q,q);c.lineJoin=c.lineCap='round';
 const path=pts=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))};
 M.area.forEach(([pts,a,b])=>{const ys=pts.map(s=>s[1]);path(pts);c.fillStyle=k.grad(0,Math.min(...ys),0,Math.max(...ys),[[0,k.g(a)],[1,k.g(b)]]);c.fill()});
 M.pipe.forEach(([pts,wd,v])=>{path(pts);c.strokeStyle=k.g(v);c.lineWidth=wd;c.stroke()});
 M.spot.forEach(([x,y,r,v])=>k.glow(x,y,r,v));
 const d=c.getImageData(0,0,w,h).data,v=new Float32Array(w*h);for(let i=0;i<v.length;i++)v[i]=d[i*4]/255;
 const sharp=soften(v.slice(),2),halo=soften(v,16),flat=soften(lum.slice(),9),R=rng(3);
 /* surface detail from the photo keeps the thermal view recognisable */
 for(let i=0;i<v.length;i++){const e=sharp[i]*.78+halo[i]*.22+(lum[i]-flat[i])*.42+(R()-.5)*.03,j=(cl(e)*255|0)*3,o=i*4;p[o]=LUT[j];p[o+1]=LUT[j+1];p[o+2]=LUT[j+2];p[o+3]=255}
 c.putImageData(id,0,0);return photoHeat[kind]=t;
}
const cover=(cv,im)=>{const w=im.naturalWidth,h=im.naturalHeight,c=cv.getContext('2d'),s=Math.max(cv.width/w,cv.height/h);c.imageSmoothingQuality='high';c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height);c.drawImage(im,(cv.width-w*s)/2,(cv.height-h*s)/2,w*s,h*s);return c};
const Studio={
 /* visible-light illustration */
 art(cv,kind){const c=cv.getContext('2d');c.setTransform(cv.width/EW,0,0,cv.height/EH,0,0);DRAW[kind](c,false);c.setTransform(1,0,0,1,0,0)},
 heat(cv,kind){if(!heatCache[kind]){const t=mk(400,300),c=t.getContext('2d',{willReadFrequently:true});c.scale(400/EW,300/EH);DRAW[kind](c,true);heatCache[kind]=colorize(t,400,300)}blit(cv,heatCache[kind])},
 /* the three sample photos, with a dark vignette on the visible view */
 sampleHeat(cv,kind,im){blit(cv,sampleHeat(kind,im))},
 sample(vis,therm,kind,im){const map=sampleHeat(kind,im),c=cover(vis,im),w=vis.width,h=vis.height,G=c.createRadialGradient(w*.5,h*.5,h*.34,w*.5,h*.5,w*.68);G.addColorStop(0,'rgba(6,7,9,0)');G.addColorStop(1,'rgba(6,7,9,.72)');c.fillStyle=G;c.fillRect(0,0,w,h);blit(therm,map)},
 /* the visitor's own photo, processed in this tab */
 photo(vis,therm,im){cover(vis,im);blit(therm,colorize(im,400,300,{w:im.naturalWidth,h:im.naturalHeight}))}
};

/* ───────── 4. Ambient ───────── */
const fit=(cv,max=1.5)=>{const d=Math.min(devicePixelRatio||1,max),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);return[c,w,h]};
/* window frost: ice grows in from the edges of the glass */
function frost(cv){
 const paintFrost=()=>{const[c,w,h]=fit(cv);if(!w)return;c.clearRect(0,0,w,h);const R=rng(77);
  const fern=(x,y,a,l,wd,d)=>{const n=Math.max(4,l/5|0),bend=(R()-.5)*.09;let px=x,py=y,an=a;for(let i=0;i<n;i++){an+=bend+(R()-.5)*.05;const s=l/n,nx=px+Math.cos(an)*s,ny=py+Math.sin(an)*s,f=1-i/n;c.lineWidth=Math.max(.45,wd*f);c.beginPath();c.moveTo(px,py);c.lineTo(nx,ny);c.stroke();if(d&&i){const k=l*.34*Math.sin(Math.PI*Math.min(1,f*.9+.1))*(.7+R()*.5);if(k>4){fern(nx,ny,an+.86,k,wd*.5,d-1);fern(nx,ny,an-.86,k,wd*.5,d-1)}}px=nx;py=ny}};
  c.fillStyle='rgba(176,210,236,.14)';c.fillRect(0,0,w,h);
  [[0,0],[w,0],[0,h],[w,h],[w/2,h],[w*.75,0]].forEach(([x,y])=>{const s=h*(.6+R()*.5),G=c.createRadialGradient(x,y,0,x,y,s);G.addColorStop(0,`rgba(222,240,252,${.4+R()*.2})`);G.addColorStop(.55,'rgba(196,226,246,.15)');G.addColorStop(1,'rgba(196,226,246,0)');c.fillStyle=G;c.fillRect(0,0,w,h)});
  for(let i=0,n=w<700?22:44;i<n;i++){const e=R()*4|0,u=R(),x=e===0?0:e===1?w:u*w,y=e===2?0:e===3?h:u*h,a=[0,Math.PI,Math.PI/2,-Math.PI/2][e]+(R()-.5)*1.3;c.strokeStyle=`rgba(232,246,255,${.3+R()*.4})`;fern(x,y,a,h*(.14+R()*.26),1.5,2)}};
 whenNear(cv,()=>{setTimeout(()=>{paintFrost();let w=cv.clientWidth,t;new ResizeObserver(()=>{if(Math.abs(cv.clientWidth-w)>2){w=cv.clientWidth;clearTimeout(t);t=setTimeout(paintFrost,150)}}).observe(cv)},60)},'900px');
}
window.Thermal={reduced,settled,url,loadImage,whenNear,whileVisible,Studio,frost,fit};
})();
