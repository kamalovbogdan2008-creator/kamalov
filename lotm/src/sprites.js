// Procedural pixel-art rasteriser: every character is posed from joints and shaded with small colour ramps.
export const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const R=s=>s.split(' ').map(x=>hex('#'+x)); // dark -> light
export const P={
 skin:R('6b3a2c a3603f d08a5c eeb283 ffd9ae'), hair:R('0c0a12 17141f 272231 3d3547 5d5063'),
 brown:R('1d100c 3a2015 5d3621 865330 b37a48'), blond:R('4a2c14 7d5120 b18034 d9ad55 f4d98c'), grey:R('2b2a33 4a4852 74727c a3a1a8 d2d0d2'),
 linen:R('4d4038 7d6a59 b09b80 d8c7a6 f5ead0'), trouser:R('120f14 211b20 352b2e 4d3f3d 685650'), shoe:R('0b0708 1e110d 3b2016 5f3621 8a5836'),
 black:R('08080c 12121a 1e1e29 30303e 4b4a5c'), navy:R('0b1020 141d3a 22305a 37497e 5a70a8'), red:R('2a0509 560b12 8c1a1c bd3a2c e87350'),
 gown:R('1a0b16 34152a 54243f 7a3a58 a75d7a'), green:R('0f1c14 1c3322 2f5133 4c7548 7ba067'), gold:R('3d2208 734512 b07a22 e0b045 ffe58e'),
 hood:R('161c2b 26304a 3b4a6b 586b92 8397ba'), white:R('60606e 8f8e9a bcbac0 dfdcdc ffffff'), steel:R('14161c 2a2e38 4a505e 7a8292 b9c0cc'),
 wood:R('1a0d08 331a0e 54301a 7c4b28 a8713f'), blood:R('250205 4a060a 7a0d10 a51a18 d23a2c')};
export class Pix{
 constructor(w,h,L=[-.5,-.65,.57]){this.w=w;this.h=h;this.c=new Uint8ClampedArray(w*h*4);this.id=new Int16Array(w*h);this.n=0;this.L=L;this.noEdge=new Set()}
 set(x,y,c,a=255){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.w||y>=this.h)return;const i=(y*this.w+x);this.c.set([c[0],c[1],c[2],a],i*4);this.id[i]=this.n}
 tone(r,nx,ny,nz,b=0){const d=nx*this.L[0]+ny*this.L[1]+nz*this.L[2];let k=Math.floor((d*.62+.42+b)*r.length);return r[Math.max(0,Math.min(r.length-1,k))]}
 part(edge=true){this.n++;if(!edge)this.noEdge.add(this.n);return this}
 ell(cx,cy,rx,ry,r,b=0,edge=true,clip){this.part(edge);for(let y=Math.floor(cy-ry);y<=cy+ry;y++)for(let x=Math.floor(cx-rx);x<=cx+rx;x++){const u=(x-cx)/rx,v=(y-cy)/ry,d=u*u+v*v;if(d<=1&&(!clip||clip(x,y)))this.set(x,y,this.tone(r,u,v,Math.sqrt(1-d),b))}return this}
 cap(x0,y0,x1,y1,r0,r1,r,b=0,edge=true){this.part(edge);const m=Math.max(r0,r1)+1,dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1;
  for(let y=Math.floor(Math.min(y0,y1)-m);y<=Math.max(y0,y1)+m;y++)for(let x=Math.floor(Math.min(x0,x1)-m);x<=Math.max(x0,x1)+m;x++){const t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/l)),q=r0+(r1-r0)*t,u=(x-x0-dx*t)/q,v=(y-y0-dy*t)/q,d=u*u+v*v;if(d<=1)this.set(x,y,this.tone(r,u,v*.6,Math.sqrt(1-d),b))}return this}
 poly(pts,r,b=0,edge=true,round=1){this.part(edge);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const[p,q]of pts){x0=Math.min(x0,p);x1=Math.max(x1,p);y0=Math.min(y0,q);y1=Math.max(y1,q)}
  for(let y=Math.floor(y0);y<=y1;y++){const xs=[];for(let i=0;i<pts.length;i++){const[a,c]=pts[i],[e,f]=pts[(i+1)%pts.length];if((c<=y)!==(f<=y))xs.push(a+(y-c)/(f-c)*(e-a))}xs.sort((a,b)=>a-b);
   for(let i=0;i+1<xs.length;i+=2){const s=xs[i],e=xs[i+1];for(let x=Math.ceil(s-.5);x<=e-.5+.001;x++){const u=((x-s)/(e-s||1)*2-1)*.9*round,v=((y-y0)/(y1-y0||1)*2-1)*.45*round;this.set(x,y,this.tone(r,u,v,Math.sqrt(Math.max(.05,1-u*u-v*v)),b))}}}return this}
 rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,c);return this}
 line(x0,y0,x1,y1,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)this.set(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,c);return this}
 finish(out=[14,8,14],inner=.58){const{w,h,c,id}=this,s=c.slice();const at=(x,y)=>x<0||y<0||x>=w||y>=h?0:s[(y*w+x)*4+3];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!s[i*4+3]){if(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1))c.set([...out,255],i*4)}
   else if(inner<1&&!this.noEdge.has(id[i])){for(const[a,b]of[[1,0],[0,1],[-1,0],[0,-1]]){const X=x+a,Y=y+b;if(at(X,Y)){const j=id[Y*w+X];if(j<id[i]&&!this.noEdge.has(j)&&(a+b>0)){for(let k=0;k<3;k++)c[i*4+k]=s[i*4+k]*inner;break}}}}}return this}
 canvas(){const k=document.createElement('canvas');k.width=this.w;k.height=this.h;k.getContext('2d').putImageData(new ImageData(this.c,this.w,this.h),0,0);return k}
}
// ---- full-body character ------------------------------------------------------------------------
// o: dir front|back|side, pal, hairStyle, hat, outfit shirt|coat|dress|uniform|hood|gown, pose offsets
export const SW=72,SH=72;
export function person(o={}){
 const p=new Pix(SW,SH),X=SW/2,G=SH-3,d=o.dir||'front',sk=P.skin,hr=P[o.hair||'hair'],top=P[o.top||'linen'],tr=P[o.legs||'trouser'],sh=P.shoe;
 const q=Object.assign({hy:0,hx:0,bob:0,lean:0,sit:0,al:null,ar:null,ll:null,lr:null,eyes:1,look:0,mouth:0,blood:0,wound:0},o.pose);
 const sit=q.sit*7,b=q.bob+sit,L=(y)=>q.lean*Math.max(0,(-y-16))/20;
 const at=(x,y)=>[X+x+L(y),G+y+b],leg=(x,y)=>[X+x,G+y];
 const cap=(a,c,r0,r1,ra,t=0,e=true)=>p.cap(a[0],a[1],c[0],c[1],r0,r1,ra,t,e);
 const skirt=o.outfit==='dress'||o.outfit==='gown',coat=o.outfit==='coat';
 const sleeve=o.outfit==='gown'?P[o.top]:top;
 const hx=X+q.hx+L(-38),hy=G+b+q.hy;
 const arm=(side,def,t=0)=>{const j=(side<0?q.al:q.ar)||def;const s=d==='side'?at(side*1.5,-27):at(side*6.6,-27),e=at(j[0],j[1]),h=at(j[2],j[3]);
  cap(s,e,2.9,2.5,sleeve,t);cap(e,h,2.5,2.0,sleeve,t+.04,false);const hh=[h[0]+(h[0]-e[0])*.18,h[1]+(h[1]-e[1])*.18];if(o.outfit==='shirt'||!o.outfit)p.ell(h[0],h[1],2.2,1.8,P.linen,.1);p.ell(hh[0],hh[1]+.6,2.1,2.2,q.blood&&side>0?P.blood:sk,.05);};
 const legs=()=>{if(skirt)return;const kl=q.ll,kr=q.lr;const one=(s,k,t)=>{const x=d==='side'?0:s*3.1;const hip=[X+x+(q.lean*.1),G-16+b];const kn=k?leg(k[0],k[1]):leg(x*1.1,-9+sit*.1),ft=k?leg(k[2],k[3]):leg(x*1.2,-2);
   cap(hip,kn,3.4,2.9,tr,t);cap(kn,ft,2.9,2.3,tr,t,false);p.ell(ft[0]+(d==='side'?1.4:0),ft[1]+.6,d==='side'?3.4:2.7,2,sh,.08)};
   one(-1,kl,d==='side'?-.14:0);one(1,kr,0)};
 const torso=()=>{const[lx,ly]=at(0,-30);const w=d==='side'?5:7.4,wa=d==='side'?4.2:5.6;const yb=-15;
   if(skirt){p.poly([at(-w+1,-29),at(w-1,-29),at(wa,-20),leg(10.5,-1),leg(-10.5,-1),at(-wa,-20)],top);for(const k of[-5,-1,4])p.line(...at(k*.4,-18),...leg(k*1.3,-2),top[1]);if(o.outfit==='dress'&&d==='front')p.poly([at(-3,-20),at(3,-20),leg(5,-3),leg(-5,-3)],P.linen,.05)}
   else p.poly([at(-w+1.6,-30),at(w-1.6,-30),at(w,-27),at(wa,-20),at(wa+.4,yb),at(-wa-.4,yb),at(-wa,-20),at(-w,-27)],top);
   if(coat||o.outfit==='uniform'){p.poly([at(-wa-.6,-18),at(wa+.6,-18),at(wa+1.8,-8),at(-wa-1.8,-8)],top,-.05)}
   if(d==='front'){if(!o.outfit||o.outfit==='shirt'){p.part(false);p.poly([at(-2.6,-31),at(3,-31),at(.4,-26)],sk,-.05);p.line(...at(-3,-31),...at(0,-26),top[4]);p.line(...at(3,-31),...at(1,-26),top[4]);for(const y of[-23,-20,-17])p.set(...at(0,y),top[1]);
       for(const s of[-1,1])p.line(...at(s*4,-30),...at(s*3.6,-15),P.brown[1]);p.line(...at(-6,-24),...at(-4,-21),top[1]);p.line(...at(5,-18),...at(3,-17),top[1]);p.line(...at(-5.6,-15),...at(5.6,-15),P.brown[0])}
     if(coat){p.part(false);p.poly([at(-2.4,-31),at(2.6,-31),at(2,-17),at(-2,-17)],P[o.vest||'linen']);p.line(...at(0,-30),...at(0,-26),P[o.tie||'red'][2]);p.line(...at(1,-30),...at(1,-27),P[o.tie||'red'][3]);p.line(...at(-3,-30),...at(-2,-18),top[4]);p.line(...at(3,-30),...at(3,-18),top[0])}
     if(o.outfit==='uniform'){for(const y of[-27,-24,-21]){p.set(...at(-2,y),P.gold[4]);p.set(...at(2,y),P.gold[3])}p.line(...at(-6,-29),...at(5,-17),P.brown[3]);p.line(...at(-5,-16),...at(5,-16),P.brown[1]);p.rect(...at(-1,-17),3,2,P.gold[4]);for(const s of[-6,5])p.rect(...at(s,-30),2,2,P.gold[4])}
     if(o.outfit==='hood'){p.line(...at(-1,-29),...at(-1,-24),P.white[4]);p.line(...at(2,-29),...at(2,-25),P.white[3]);p.poly([at(-4,-20),at(4,-20),at(5,-16),at(-5,-16)],top,-.08)}
     if(o.outfit==='gown'){p.line(...at(-3,-30),...at(-1,-5),P.gold[3]);p.line(...at(3,-30),...at(1,-5),P.gold[2])}}
   if(d==='back'&&(!o.outfit||o.outfit==='shirt')){p.line(...at(-3,-30),...at(0,-24),P.brown[1]);p.line(...at(3,-30),...at(0,-24),P.brown[1]);p.line(...at(0,-24),...at(-3,-15),P.brown[1]);p.line(...at(0,-24),...at(3,-15),P.brown[1]);p.line(...at(-5.6,-15),...at(5.6,-15),P.brown[0])}};
 const H=(x,y)=>[hx+x,hy+y];
 const head=()=>{const long=o.hairStyle==='long';
  if(d!=='back'){p.cap(...H(0,-32),...H(0,-30),2.4,2.6,sk,-.18)}
  if(d==='front'){if(long)for(const z of[-1,1])p.poly([H(z*9,-42),H(z*5,-40),H(z*5.5,-26),H(z*8,-21),H(z*10,-26)],hr,z*-.06);
   p.ell(...H(0,-40),9,9,hr,-.05);p.ell(...H(0,-37.5),7.2,7.2,sk,.12);p.ell(...H(-7,-36.5),1.5,2,sk,-.05);p.ell(...H(7,-36.5),1.5,2,sk,-.1);
   p.part(false);const lk=q.look;
   if(q.eyes>.4){for(const s of[-1,1]){const ex=s<0?-5:3;p.rect(...H(ex,-39),3,1,hr[0]);p.rect(...H(ex,-38),3,3,[238,226,214]);p.rect(...H(ex+(s<0?1:0)+lk,-38),2,3,[92,48,24]);p.rect(...H(ex+(s<0?1:0)+lk,-38),2,1,[34,16,14]);p.set(...H(ex+(s<0?1:0)+lk,-37),[206,140,82])}
     p.line(...H(-5,-41),...H(-3,-41+(q.worry?-1:0)),hr[1]);p.line(...H(3,-41+(q.worry?-1:0)),...H(5,-41),hr[1])}
   else for(const ex of[-5,3])p.line(...H(ex,-36),...H(ex+2,-36),hr[0]);
   p.set(...H(0,-34),sk[1]);if(q.mouth)p.rect(...H(-1,-32.5),2,2,[88,24,24]);else p.line(...H(-1,-32),...H(1,-32),sk[0]);
   p.set(...H(-5,-34),sk[2]);
   // fringe locks
   p.part();for(const[a,c,e,f]of[[-8.5,-3,-7,-36],[-5,0,-3.6,-38.6],[-1,3.4,.2,-39.5],[2,6,3.4,-38.5],[4.6,8.7,7.6,-36]])p.poly([H(a,-45),H(c,-46),H(c-.5,-42),H(e,f)],hr,.05,false);
   p.ell(...H(-.5,-44.6),8.2,4.6,hr,.06,false);p.line(...H(-5,-47),...H(-2,-48),hr[4]);p.line(...H(-6,-45),...H(-6,-43),hr[3]);p.line(...H(1,-47),...H(4,-45),hr[3]);p.line(...H(-1,-49.4),...H(2,-50.4),hr[2]);
   if(o.beard){p.poly([H(-6,-34),H(6,-34),H(3,-29.5),H(-3,-29.5)],hr,-.02);p.line(...H(-1,-32),...H(1,-32),sk[1])}
   if(q.wound){p.part(false);p.rect(...H(-8,-40),3,3,P.blood[1]);p.set(...H(-7,-39),P.blood[4]);p.line(...H(-7,-37),...H(-6,-32),P.blood[2]);p.set(...H(-6,-36),P.blood[3])}}
  if(d==='back'){if(long)p.poly([H(-9,-42),H(9,-42),H(9,-24),H(4,-21),H(-4,-21),H(-9,-24)],hr);
   p.cap(...H(0,-32),...H(0,-30),2.4,2.6,sk,-.25);p.ell(...H(-7.6,-36),1.4,2,sk);p.ell(...H(7.6,-36),1.4,2,sk,-.1);p.ell(...H(0,-39.5),8.9,9.2,hr);p.part(false);
   for(const[a,c]of[[-7,-33],[-4,-31.6],[-1,-30.8],[2,-31],[5,-32.4]])p.poly([H(a-1.6,-37),H(a+2,-37),H(a+.6,c)],hr,-.06,false);
   p.line(...H(-5,-45),...H(-6,-40),hr[4]);p.line(...H(-2,-46),...H(-3,-41),hr[3]);p.line(...H(2,-46),...H(3,-40),hr[3]);p.line(...H(5,-43),...H(6,-38),hr[1]);p.line(...H(0,-44),...H(0,-38),hr[1])}
  if(d==='side'){if(long)p.poly([H(-8,-42),H(1,-42),H(-1,-23),H(-9,-23)],hr,-.1);
   p.ell(...H(-1,-40),8.8,8.8,hr,-.02);p.ell(...H(2,-37.4),6,7,sk,.12);p.set(...H(8,-36),sk[3]);p.set(...H(8,-35),sk[2]);p.part(false);
   if(q.eyes>.4){p.rect(...H(4,-39),3,1,hr[0]);p.rect(...H(4,-38),1,3,[238,226,214]);p.rect(...H(5,-38),2,3,[92,48,24]);p.set(...H(5,-38),[34,16,14]);p.set(...H(6,-37),[206,140,82]);p.line(...H(4,-41),...H(6,-41),hr[1])}else p.line(...H(4,-36),...H(6,-36),hr[0]);
   p.line(...H(5,-32),...H(7,-32),sk[0]);
   p.part();for(const[a,c,e,f]of[[-6,-1,-5,-33],[-3,2,-1.5,-34],[1,5,3,-38.6],[4,7.6,6.6,-39]])p.poly([H(a,-46),H(c,-46),H(c,-41),H(e,f)],hr,.03,false);
   p.ell(...H(-.5,-44.4),8,4.6,hr,.06,false);p.line(...H(-3,-47),...H(1,-48),hr[4]);p.line(...H(-6,-44),...H(-7,-40),hr[3]);p.ell(...H(-1,-36),1.4,2,sk,.05);
   if(o.beard)p.poly([H(1,-33),H(7,-33),H(4,-29.5),H(1,-30)],hr);
   if(q.wound){p.part(false);p.rect(...H(0,-41),3,3,P.blood[1]);p.set(...H(1,-40),P.blood[4]);p.line(...H(1,-38),...H(2,-31),P.blood[2])}}
  const ht=o.hat,hc=P[o.hatCol||'black'];
  if(ht==='top'){p.ell(...H(0,-46),11,2.4,hc,-.05);p.poly([H(-6.5,-59),H(6.5,-59),H(7,-46.5),H(-7,-46.5)],hc);p.line(...H(-6,-48),...H(6,-48),P.red[2]);p.ell(...H(0,-59),6.5,1.6,hc,.2)}
  if(ht==='bonnet'){p.ell(...H(0,-45),10.5,5.5,hc);p.line(...H(-8,-43),...H(8,-43),P.red[3])}
  if(ht==='mortar'){p.poly([H(-7,-49),H(7,-49),H(7,-44),H(-7,-44)],hc);p.poly([H(-12,-50),H(0,-54),H(12,-50),H(0,-46)],hc,.12);p.line(...H(0,-50),...H(9,-49),P.gold[4]);p.line(...H(9,-49),...H(9,-43),P.gold[3])}
  if(ht==='cap'){p.poly([H(-9,-50),H(9,-50),H(8,-44),H(-8,-44)],hc);p.ell(...H(0,-50),9.5,2.4,hc,.14);p.line(...H(-8,-45),...H(8,-45),P.gold[3]);p.ell(...H(d==='side'?6:0,-43.4),7,1.8,P.black,.05);p.rect(...H(-1,-49),3,3,P.gold[4])}};
 if(d==='side'){arm(-1,[-2,-21,-1,-15],-.16);legs();torso();if(q.headBack)head();arm(1,[-.5,-21,1.5,-15]);if(!q.headBack)head();if(q.armTop)arm(1,[-.5,-21,1.5,-15])}
 else if(d==='back'){legs();arm(-1,[-9,-21,-9,-15]);arm(1,[9,-21,9,-15],-.1);torso();head();if(q.armTop){if(q.al)arm(-1,q.al);if(q.ar)arm(1,q.ar)}}
 else{legs();torso();arm(-1,[-9,-21,-9,-15]);arm(1,[9,-21,9,-15],-.08);head();if(q.armTop){if(q.al)arm(-1,q.al);if(q.ar)arm(1,q.ar)}}
 return p.finish()}
// ---- mirror portrait, turn: 0 frontal .. 1 temple shown -------------------------------------------------
export function bust({turn=0,eyes=1,mouth=0,wound=0,breath=0,look=0}={}){
 const p=new Pix(150,170,[-.62,-.45,.6]),X=76,Y=86+breath,h=P.hair,s=P.skin,l=P.linen,k=turn*11;
 const HR=R('08070c 100d16 1b1722 2a2331 40364a 645668'),SK=R('4a2420 7a4433 a86a49 cd9166 e8b88b fbdcb4'),LN=R('3a302c 5b4d43 85735f b09c7f d6c5a4 f3e8cf');
 const M=(x,y)=>[X+x,Y+y];
 p.poly([M(-24,-34),M(26,-34),M(31,8),M(22,30),M(-22,30),M(-30,8)],HR,-.2);
 p.poly([M(-72,84),M(-62,58),M(-34,46),M(-14,38),M(16,38),M(36,46),M(62,58),M(72,84)],LN);
 p.poly([M(-13,18),M(14,18),M(15,44),M(1,62),M(-14,44)],SK,-.2);p.poly([M(-12,26),M(13,26),M(10,36),M(-4,40)],SK,-.42,false);
 p.poly([M(-14,38),M(-19,48),M(-3,66),M(1,60)],LN,.12);p.poly([M(15,38),M(20,48),M(5,66),M(1,60)],LN,.02);
 for(const[a,b,c,d]of[[-48,60,-40,84],[-30,56,-26,80],[44,60,38,84],[26,60,24,82],[0,66,1,84]])p.line(...M(a,b),...M(c,d),LN[1]);for(const y of[70,79])p.rect(...M(2,y),2,2,LN[0]);
 for(const q of[-1,1])p.poly([M(q*36-3,46),M(q*36+3,46),M(q*30+3,84),M(q*30-3,84)],P.brown,-.05);
 // head
 const F=(x,y)=>[X+x+k*(1-Math.abs(x)/60),Y+y];
 p.ell(...M(-29+k*.7,-1),5,8,SK,-.05);if(turn<.6)p.ell(...M(29+k*.2,-1),4,8,SK,-.2);
 p.poly([F(-27,-30),F(27,-30),F(28,-4),F(25,12),F(15,26),F(5,32),F(-5,32),F(-15,26),F(-25,12),F(-28,-4)],SK,.1);
 p.part(false);for(let y=0;y<26;y++)for(let x=19-y*.35;x<27-y*.62;x++)p.set(...F(x,y),SK[2]);
 // eyes
 for(const q of[-1,1]){const ex=q*12.5,ey=-3,w=q>0&&turn>.4?7:9;p.line(...F(ex-w+2,ey-10+(q<0?2:0)),...F(ex+w-2,ey-10+(q>0?2:0)),HR[1]);p.line(...F(ex-w+1,ey-9+(q<0?2:0)),...F(ex+w-3,ey-9+(q>0?2:0)),HR[2]);
  const o=Math.round(4*eyes);if(o>0){for(let j=-o;j<=o;j++){const ww=w*Math.sqrt(1-(j/(o+1))**2)-1;p.line(...F(ex-ww,ey+j),...F(ex+ww,ey+j),j<-1?[176,160,158]:[232,220,212])}
    const ix=ex+look*3;for(let j=-o;j<=o;j++)for(let i=-3;i<=3;i++)if(i*i+j*j<16)p.set(...F(ix+i,ey+j),i*i+j*j<3?[18,8,10]:j>0?[150,86,44]:[88,44,24]);p.rect(...F(ix-2,ey-2),2,2,[255,214,206])}
  p.line(...F(ex-w,ey-o),...F(ex+w,ey-o),HR[0]);p.line(...F(ex-w+1,ey-o-1),...F(ex+w-1,ey-o-1),HR[0]);p.line(...F(ex-w+3,ey+o+1),...F(ex+w-3,ey+o+1),SK[1]);p.line(...F(ex-4,ey+o+4),...F(ex+4,ey+o+3),SK[2])}
 p.line(...F(2,-2),...F(4,9),SK[2]);p.line(...F(3,-1),...F(5,9),SK[3]);p.line(...F(-2,11),...F(4,11),SK[1]);p.set(...F(-3,10),SK[1]);p.set(...F(5,10),SK[1]);p.line(...F(-1,3),...F(0,8),SK[5]);
 if(mouth){p.ell(...F(.5,21),3.4+mouth,1+2.6*mouth,R('1c080a 2e1012 471a1a 6a2c28'),-.1,false)}else{p.line(...F(-6,20),...F(7,20),SK[0]);p.line(...F(-3,23),...F(4,23),SK[2])}
 // hair
 const lock=(a,b,c,d,e,f,t=0)=>p.poly([M(a+k*.6,b),M(c+k*.6,d),M((c+e)/2+3+k*.75,(d+f)/2),M(e+k*.9,f),M((a+e)/2-2+k*.75,(b+f)/2)],HR,t,false);
 p.part();p.ell(...M(k*.35,-33),33,24,HR,.02);p.poly([M(-33+k*.35,-34),M(-25+k*.4,-38),M(-25+k*.5,wound?-22:-4),M(-29+k*.4,wound?-14:8),M(-34+k*.3,-6)],HR,.02,false);p.poly([M(33+k*.2,-34),M(24+k*.4,-38),M(26+k*.3,-6),M(30+k*.2,8),M(35+k*.1,-6)],HR,-.12,false);
 if(!wound){lock(-30,-40,-14,-46,-23,-9,.06);lock(-20,-46,-4,-48,-14,-13,.0)}else lock(-24,-44,-6,-48,-20,-28,.03);lock(-10,-48,8,-48,-2,-17,.08);lock(2,-48,18,-46,10,-14,.0);lock(12,-46,28,-40,21,-10,-.04);lock(20,-44,33,-34,28,-3,-.1);
 for(const[a,b,c,d,t]of[[-22,-50,-10,-55,5],[-26,-44,-24,-32,4],[-6,-52,-10,-36,4],[4,-54,2,-38,3],[14,-50,14,-34,3],[-15,-48,-17,-30,3],[24,-44,25,-28,2],[-2,-56,10,-55,4]]){p.line(...M(a+k*.5,b),...M(c+k*.7,d),HR[t]);p.line(...M(a+1+k*.5,b),...M(c+1+k*.7,d),HR[Math.max(1,t-1)])}
 p.poly([M(-6+k*.3,-55),M(6+k*.3,-56),M(12+k*.3,-62)],HR,.1,false);p.poly([M(-20+k*.3,-50),M(-8+k*.3,-55),M(-22+k*.3,-58)],HR,.1,false);
 // wound: kept as a stylised scorched mark
 if(wound){const[wx,wy]=[X-19+k*.45,Y-17];p.part(false);for(let y=-7;y<=7;y++)for(let x=-7;x<=7;x++){const r=Math.hypot(x*1.1,y)+Math.sin(x*2.3+y*1.7)*1.1;if(r<6.6)p.set(wx+x,wy+y,r<2.4?[20,2,6]:r<3.8?P.blood[1]:r<5?P.blood[0]:SK[0])}
  for(const[a,n]of[[-3,20],[-2,33],[-1,47],[0,50],[1,41],[3,15]])for(let i=0;i<n;i++)p.set(wx+a+-Math.round(i*.16),wy+5+i,P.blood[i%7==0?4:a?1:2])}
 return p.finish([8,4,10],.7)}
// ---- props ---------------------------------------------------------------------------------------------
export function revolver(){const p=new Pix(96,56),g=P.gold,s=P.steel;
 p.poly([[66,20],[80,22],[90,48],[76,53],[66,34]],P.wood,.05);for(let i=0;i<5;i++)p.line(72+i*2,28+i*4,80+i*1.6,25+i*4,P.wood[1]);p.ell(78,38,2,2,g,.3);
 p.poly([[36,14],[70,13],[74,22],[70,32],[56,33],[36,28]],g);p.poly([[4,13],[40,12],[40,21],[4,21]],g,.06,true,.6);p.poly([[8,21],[38,21],[38,25],[8,24]],g,-.15);p.poly([[4,10],[8,10],[8,13],[4,13]],g,.2);
 p.ell(48,21,9.5,9,g,.02);for(const y of[15,20,26]){p.line(41,y,55,y,g[1]);p.line(41,y+1,55,y+1,g[4])}p.rect(3,14,2,6,s[0]);
 for(let a=0;a<=20;a++){const t=a/20*Math.PI;p.rect(60+Math.cos(t)*7,32+Math.sin(t)*8,2,2,g[a>10?3:1])}p.line(61,32,59,37,s[3]);p.line(62,32,60,38,s[1]);
 p.poly([[68,13],[76,5],[79,8],[74,16]],s);p.line(10,15,36,14,g[4]);p.line(44,13,64,13,g[4]);p.ell(64,24,2,2,g,.35);return p.finish()}
export function pen(){const p=new Pix(72,12);p.poly([[12,3],[70,2],[70,9],[12,8]],P.black,.1);p.poly([[12,3],[17,3],[17,8],[12,8]],P.gold);p.poly([[44,2],[48,2],[48,9],[44,9]],P.gold);p.poly([[1,5.5],[12,3],[12,8]],P.gold,.15);p.line(3,5,9,5,P.steel[0]);p.line(20,4,42,3,P.black[4]);p.line(50,3,68,3,P.black[4]);return p.finish()}
export function inkpot(){const p=new Pix(40,44);p.poly([[14,10],[26,10],[27,16],[36,22],[37,41],[3,41],[4,22],[13,16]],P.navy,.08);p.poly([[12,3],[28,3],[28,10],[12,10]],P.gold);p.line(13,5,26,5,P.gold[4]);p.part(false);
 const a=P.steel;p.ell(20,24,2.2,2.4,a,.3,false);p.poly([[18,27],[22,27],[25,38],[15,38]],a,.18,false);p.poly([[17,27],[7,21],[8,32],[15,33]],a,.1,false);p.poly([[23,27],[33,21],[32,32],[25,33]],a,.02,false);p.line(9,24,14,30,a[1]);p.line(31,24,26,30,a[1]);p.line(17,20,23,20,P.gold[3]);p.line(6,24,6,38,P.navy[4]);return p.finish()}
export function modern(k){const p=new Pix(52,52),S=P.steel,B=P.black;
 if(k==='clock'){p.cap(16,42,12,48,2,2,S);p.cap(36,42,40,48,2,2,S);p.ell(15,11,7,6,P.red);p.ell(37,11,7,6,P.red);p.ell(26,28,19,18,P.red);p.ell(26,28,14,13.5,P.white,.2);p.line(26,28,26,18,B[0]);p.line(27,28,27,19,B[0]);p.line(26,28,33,31,B[0]);for(let i=0;i<12;i++)p.set(26+Math.cos(i*.524)*11,28+Math.sin(i*.524)*11,B[1])}
 if(k==='pc'){p.poly([[3,6],[49,6],[49,37],[3,37]],B);p.part(false).rect(6,9,41,25,[24,70,96]);for(let i=0;i<7;i++)p.rect(9,11+i*3,8+(i*13)%22,1,[130,226,230]);p.rect(34,20,10,11,[210,120,80]);p.poly([[22,37],[30,37],[32,45],[20,45]],S);p.ell(26,46,13,2.6,S)}
 if(k==='phone'){p.poly([[14,3],[38,3],[38,49],[14,49]],B);p.part(false).rect(16,7,21,37,[230,236,240]);p.rect(18,10,14,6,[120,200,120]);p.rect(21,19,14,7,[255,255,255]);p.rect(21,19,14,1,[180,190,200]);p.rect(18,29,16,6,[120,200,120]);p.ell(34,8,4.5,4.5,P.red,.3)}
 if(k==='cup'){p.cap(36,24,40,32,5,5,P.white);p.ell(38,28,3,5,B);p.poly([[10,14],[36,14],[33,44],[13,44]],P.white);p.ell(23,14,13,3.5,P.brown);p.line(13,30,33,30,P.red[3])}
 return p.finish()}
