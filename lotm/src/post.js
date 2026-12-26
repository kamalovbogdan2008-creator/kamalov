import * as T from 'three';
// HDR scene -> half-res bokeh DOF (depth + tilt-shift) -> bloom pyramid -> grade
const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
 constructor(r,w,h){this.r=r;const o={type:T.HalfFloatType,magFilter:T.LinearFilter,minFilter:T.LinearFilter};
  this.a=new T.WebGLRenderTarget(w,h,{...o,samples:4});this.a.depthTexture=new T.DepthTexture(w,h);
  const rt=k=>new T.WebGLRenderTarget(w/k|0,h/k|0,{...o,depthBuffer:false});this.half=rt(2);this.dof=rt(2);this.b=[4,8,16].map(k=>[rt(k),rt(k)]);
  this.cam=new T.Camera();this.s=new T.Scene();this.q=new T.Mesh(new T.PlaneGeometry(2,2));this.q.frustumCulled=false;this.s.add(this.q);
  const m=(f,U)=>{const x=new T.ShaderMaterial({vertexShader:V,fragmentShader:'precision highp float;varying vec2 u;'+f,uniforms:{},depthTest:false,depthWrite:false});for(const k in U)x.uniforms[k]={value:U[k]};return x};
  const coc='uniform sampler2D d;uniform float near,far,focus,ap,tilt,band;float C(vec2 p){float z=texture2D(d,p).x;float v=near*far/(far-z*(far-near));float c=(v-focus)/max(v,.05);c=sign(c)*max(0.,abs(c)-.06);float t=max(0.,abs(p.y-band)-.17)*tilt;return clamp(c*ap+(c<-.02?-t:t),-1.,1.);}';
  const cu={d:this.a.depthTexture,near:.1,far:100,focus:5,ap:1,tilt:1,band:.5};
  this.mh=m(coc+'uniform sampler2D t;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(12.)),C(u));}',{...cu,t:this.a.texture});
  this.md=m('uniform sampler2D t;uniform vec2 px;uniform float R;void main(){vec4 o=texture2D(t,u);vec3 s=o.rgb;float w=1.;for(int i=1;i<34;i++){float f=float(i);float r=sqrt(f/33.);vec2 q=vec2(cos(f*2.39996),sin(f*2.39996))*r;vec4 c=texture2D(t,u+q*px*R);float k=c.a<0.?max(abs(c.a),abs(o.a)):min(abs(c.a),abs(o.a)+.0);k=smoothstep(r-.25,r+.05,k);k*=1.+min(dot(c.rgb,vec3(.3)),3.);s+=c.rgb*k;w+=k;}gl_FragColor=vec4(s/w,o.a);}',{t:this.half.texture,px:new T.Vector2(1/w,1/h),R:h/52});
  this.mb=m('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0);float w=0.;for(int i=-4;i<=4;i++){float f=float(i);float g=exp(-f*f/9.);vec3 c=texture2D(t,u+px*f*1.4).rgb;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/(l+.001);}s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}',{t:null,px:new T.Vector2(),th:0});
  this.mf=m(coc+`uniform sampler2D t,b0,b1,b2,f;uniform float bloom,exp,vig,fade,time,ca,pulse,sat,white;uniform vec3 lift,gain;
  float H(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time*7.13)*43758.5453);}
  vec3 S(vec2 p){vec4 q=texture2D(f,p);float k=smoothstep(.04,.22,max(abs(C(p)),q.a<0.?-q.a:0.));return mix(texture2D(t,p).rgb,q.rgb,k);}
  vec3 tm(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 c=u-.5;vec3 x;if(ca>.0005){x=vec3(S(u+c*ca).r,S(u).g,S(u-c*ca).b);}else x=S(u);
  x+=(texture2D(b0,u).rgb*.5+texture2D(b1,u).rgb*.35+texture2D(b2,u).rgb*.35)*bloom;x*=exp;x=x*gain+lift*(1.-min(x,1.));
  float l=dot(x,vec3(.3,.59,.11));x=max(mix(vec3(l),x,sat),0.);x=pow(tm(x),vec3(1./2.2));
  float v=dot(c*vec2(1.05,1.),c*vec2(1.05,1.));x*=1.-smoothstep(.08,.62,v)*.8*vig;x=mix(x,vec3(.55,.0,.02)*(.25+l),pulse*smoothstep(.02,.4,v));
  x=mix(x,vec3(1.,.9,.86),white);x+=(H(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(x*fade,1.);}`,{...cu,t:this.a.texture,f:this.dof.texture,b0:this.b[0][0].texture,b1:this.b[1][0].texture,b2:this.b[2][0].texture,bloom:1,exp:1,vig:1,fade:1,time:0,ca:0,pulse:0,sat:1,white:0,lift:new T.Vector3(),gain:new T.Vector3(1,1,1)});}
 pass(m,o){this.q.material=m;this.r.setRenderTarget(o);this.r.render(this.s,this.cam)}
 render(scene,cam,p){for(const m of[this.mh,this.mf]){for(const k in p)if(m.uniforms[k]){const v=m.uniforms[k];if(v.value?.isVector3)v.value.set(...p[k]);else v.value=p[k]}m.uniforms.near.value=cam.near;m.uniforms.far.value=cam.far}
  this.r.setRenderTarget(this.a);this.r.render(scene,cam);this.pass(this.mh,this.half);this.pass(this.md,this.dof);
  let src=this.dof;this.b.forEach(([a,b],i)=>{const U=this.mb.uniforms;U.t.value=src.texture;U.px.value.set(1/a.width,0);U.th.value=i?0:.85;this.pass(this.mb,b);U.t.value=b.texture;U.px.value.set(0,1/a.height);U.th.value=0;this.pass(this.mb,a);src=a});
  this.pass(this.mf,null)}}
