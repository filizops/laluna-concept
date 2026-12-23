/* Laluna from the air: the real aerial photo, unfolded into relief. No libraries, WebGL2.
   Depth is packed as 1/distance in the red+green channels of *-depth.png. See air.json for the camera of each photo. */
(function(){
'use strict';
var root=document.getElementById('air');if(!root)return;
var $=function(s){return root.querySelector(s)},cv=$('.air-scene'),pc=$('.air-photo'),still=$('.air-still'),ghost=$('.air-ghost');
var Z=JSON.parse(document.getElementById('air-places').textContent),ROOT=new URL('../../',document.currentScript.src).href,B=ROOT+'assets/tour3d/',
    WORDS={en:[' of ','Next: ','Photograph: ','Stop the tour','Take the tour'],it:[' di ','Poi: ','Fotografia: ','Ferma il tour','Inizia il tour'],es:[' de ','Siguiente: ','Fotografía: ','Parar el tour','Empezar el tour'],fr:[' sur ','Ensuite\u00a0: ','Photographie\u00a0: ','Arrêter la visite','Lancer la visite']},W=WORDS[document.documentElement.lang]||WORDS.en;
var calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<620||(navigator.deviceMemory||8)<4;
var gl=null,pg=null;
try{gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});pg=pc.getContext('webgl2',{antialias:false,alpha:false})}catch(e){}

/* ---------- small maths ---------- */
function add(a,b){return[a[0]+b[0],a[1]+b[1],a[2]+b[2]]}function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function mul(a,s){return[a[0]*s,a[1]*s,a[2]*s]}function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function norm(a){return mul(a,1/Math.hypot(a[0],a[1],a[2]))}function lerp(a,b,t){return a+(b-a)*t}function mix3(a,b,t){return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function rotAxis(v,k,a){var c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(k,v),s)),mul(k,dot(k,v)*(1-c)))}
function matmul(a,b){var o=new Float32Array(16),i,j,k;for(i=0;i<4;i++)for(j=0;j<4;j++){var s=0;for(k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function view(eye,at,tanY,asp,near,far){
  var f=norm(sub(at,eye)),r=norm(cross(f,[0,1,0])),u=cross(r,f);
  var V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1];
  var P=[1/(tanY*asp),0,0,0,0,1/tanY,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0];
  return matmul(P,V)}

/* ---------- shaders ---------- */
var VS=`#version 300 es
precision highp float;precision highp sampler2D;
uniform mat4 M;uniform sampler2D D;uniform vec4 cam;/*tan,asp,sin,cos*/uniform vec2 qr;uniform vec2 grid;uniform vec4 ext;uniform float back,flat0;uniform vec2 dsz;
out vec2 uv;out vec3 wp;out float qq;
float rd(vec2 p){vec4 t=texelFetch(D,ivec2(clamp(p*dsz,vec2(0.),dsz-1.)),0);return qr.x+(qr.y-qr.x)*(t.r*65280.+t.g*255.)/65535.;}
void main(){
  float W=grid.x+1.;vec2 g=vec2(mod(float(gl_VertexID),W),floor(float(gl_VertexID)/W))/grid;
  uv=ext.xy+g*(ext.zw-ext.xy);
  float y=(uv.y-.5)*2.*cam.x,plane=cam.z+y*cam.w;
  vec2 c=clamp(uv,vec2(.001),vec2(.999));float q=rd(c);
  if(uv.y>1.)q=mix(q,plane,smoothstep(1.,1.03,uv.y));
  if(uv.y<0.)q=max(q+uv.y*flat0,qr.x*.55);
  q=max(q-back,.02);qq=q;
  float z=1./q,x=(uv.x-.5)*2.*cam.x*cam.y;
  wp=vec3(0.,1.,0.)+z*(vec3(x,0.,0.)-y*vec3(0.,cam.w,-cam.z)+vec3(0.,-cam.z,-cam.w));
  gl_Position=M*vec4(wp,1.);
}`;
var FS=`#version 300 es
precision highp float;
uniform sampler2D C,K,L,E;uniform vec2 qr;uniform float t,cut,sun,night,calm,farv;uniform vec3 eye;uniform vec2 px;
in vec2 uv;in vec3 wp;in float qq;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+19.)*.15;}
vec2 mir(vec2 p){return 1.-abs(mod(p,2.)-1.);}
void main(){
  vec2 m=mir(uv);vec4 k=texture(K,m);
  vec2 ux=dFdx(uv),uy=dFdy(uv);float qx=dFdx(qq),qy=dFdy(qq),dt=ux.x*uy.y-ux.y*uy.x;
  vec2 gq=vec2(qx*uy.y-qy*ux.y,qy*ux.x-qx*uy.x)/(abs(dt)<1e-12?1e-12:dt);
  if(cut>.5&&uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.&&abs(qr.x+(qr.y-qr.x)*texture(E,uv).r-qq)>.0065)discard; /* true outline, pixel by pixel */
  if(cut>.5&&length(gq)>cut*qq)discard; /* a jump, not a surface: let what is behind show */
  float sea=uv.y>1.?1.:k.r,veg=k.g*(1.-sea);
  vec2 q=m;vec2 w=wp.xz*(farv>.5?9.:26.);
  float swell=n(w*vec2(.5,1.3)+vec2(t*.10,-t*.35))-.5;
  /* water runs up the sand and slides back */
  float run=sin(t*.55-sea*3.2+n(w*.22)*3.);
  q.y+=sea*(.0034*run*(1.-.4*sea)+.0022*swell);q.x+=sea*.0016*(n(w*1.7+t*.25)-.5);
  /* leaves move in the trade wind */
  float gust=.45+.55*n(wp.xz*3.+vec2(t*.22,0.));
  q+=veg*gust*px*1.5*vec2(sin(t*1.7+wp.x*46.+wp.y*60.),.6*cos(t*1.3+wp.x*58.));
  vec3 c=texture(C,q).rgb;if(farv<.5){float l0=dot(c,vec3(.3,.59,.11));c=mix(vec3(l0),c,1.16);c=mix(c,c*c*(3.-2.*c),.18);}
  float out1=max(max(-uv.x,uv.x-1.),max(-uv.y,(uv.y-1.)*.55));
  if(uv.y>1.){vec3 deep=mix(vec3(.13,.56,.62),vec3(.03,.38,.48),smoothstep(1.,1.5,uv.y));c=mix(c,deep*(.92+.16*fb(w*.6)),smoothstep(1.,1.16,uv.y));}
  /* passing clouds */
  float cl=smoothstep(.50,.72,fb(wp.xz*(farv>.5?.5:1.5)+vec2(t*.021,t*.012)));
  vec3 day=c*(1.-.20*cl*(1.-night)*(1.-sun*.6)*(farv>.5?.35:1.));
  vec3 V=normalize(eye-wp);
  vec2 g=vec2(n(w*3.1+vec2(t*.7,t*.3))-n(w*3.1+vec2(4.,-t*.5)),n(w*3.7-vec2(t*.4,t*.6))-.5);
  g=vec2(n(w*vec2(5.,11.)+vec2(t*.5,-t*.9)),n(w*vec2(7.,15.)+vec2(-t*.6,t*.7)+9.));
  float gl=smoothstep(.76,.98,g.x*.5+g.y*.5)*(.35+.65*n(w*.35+t*.05));
  day+=sea*gl*.40*vec3(1.,1.,.95)*(1.-cl);
  float lum=dot(day,vec3(.3,.59,.11));
  /* last sun, low over the sea behind you */
  vec3 gold=pow(day,vec3(1.12))*vec3(1.22,.94,.66)+vec3(.075,.02,.03);
  gold=mix(gold,gold*vec3(.92,.80,1.02),smoothstep(.45,.05,lum));gold+=sea*gl*vec3(.9,.45,.18);
  gold=mix(gold,vec3(.98,.70,.48),sea*.16);
  /* moonlight and lamps */
  vec3 lamp=texture(L,m).rgb*step(out1,0.);
  vec3 dark=mix(vec3(lum),day,.42)*vec3(.125,.20,.42)+vec3(.004,.012,.035);
  float road=exp(-pow((wp.x-eye.x*.6-.02)*(farv>.5?2.:7.),2.));
  dark+=sea*(gl*(.22+1.1*road)+.05*road)*vec3(.94,.92,.80);
  dark+=day*lamp*2.3+lamp*.26;
  c=mix(mix(day,gold,sun),dark,night);
  float edge=smoothstep(.0,.30,out1);c=mix(c,c*mix(vec3(.55),vec3(.8),sea),edge);
  c=mix(c,mix(mix(vec3(.74,.84,.88),vec3(.96,.74,.56),sun),vec3(.03,.06,.16),night),.06*smoothstep(1.4,3.2,1./qq)*(1.-farv));
  o=vec4(c,1.);
}`;
var PV=`#version 300 es
out vec2 p;void main(){p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}`;
/* a photograph with relief: walk along the view ray through its depth */
var PF=`#version 300 es
precision highp float;uniform sampler2D C,D;uniform vec2 sz,im,sh,pan;uniform float zoom;in vec2 p;out vec4 o;
void main(){
  float a=sz.x/sz.y,b=im.x/im.y;vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.);
  vec2 q=vec2(p.x,1.-p.y)-.5;q=q*s/zoom+.5+pan*(1.-s/zoom)*.5;
  vec2 d=sh*vec2(1.,b);float st=1./28.,l=1.;vec2 u=q+d*(.5),du=d*st;float e=texture(D,u).r,pe=e,pl=l;
  for(int i=0;i<28;i++){if(e>=l)break;pe=e;pl=l;l-=st;u-=du;e=texture(D,u).r;}
  float f=(pl-pe)/max(.0001,(pl-pe)+(e-l));vec2 r=mix(u+du,u,clamp(f,0.,1.));
  o=vec4(texture(C,clamp(r,.002,.998)).rgb,1.);
}`;
function prog(g,v,f){var p=g.createProgram();[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]].forEach(function(s){var h=g.createShader(s[0]);g.shaderSource(h,s[1]);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(h));g.attachShader(p,h)});g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p));
  var u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var a=g.getActiveUniform(p,i);u[a.name]=g.getUniformLocation(p,a.name)}return{p:p,u:u}}
function image(src){return fetch(src).then(function(r){if(!r.ok)throw new Error(src);return r.blob()}).then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})})}
function tex(g,im,exact,mip){var t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,exact?g.NEAREST:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,exact?g.NEAREST:mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);
  if(mip){g.generateMipmap(g.TEXTURE_2D);var x=g.getExtension('EXT_texture_filter_anisotropic');if(x)g.texParameterf(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4)}
  var o={t:t,w:im.width,h:im.height};if(im.close)im.close();return o}
function solid(g,c){var t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(c));return{t:t,w:1,h:1}}

/* ---------- state ---------- */
var J,scenes={},main,mesh={},now=0,last=0,frame=0,active=true,dirty=true,DPR=1;
var cam={t:[0,0,0],s:1,yaw:0,pit:0},hov={x:0,y:0,tx:0,ty:0},fly=null,light={sun:0,night:0,ts:0,tn:0};
var mode='map',cur=-1,shot=0,touring=false,timer=0,home,which='near';
function worldAt(sc,u,v,q){var c=sc.cam,y=(v-.5)*2*c[0],x=(u-.5)*2*c[0]*c[1],z=1/q;return[x*z,1+z*(-y*c[3]-c[2]),z*(y*c[2]-c[3])]}
function grid(nx,ny){var key=nx+'x'+ny;if(mesh[key])return mesh[key];var a=new Uint32Array(nx*ny*6),i=0,W=nx+1;for(var y=0;y<ny;y++)for(var x=0;x<nx;x++){var p=y*W+x;a[i++]=p;a[i++]=p+W;a[i++]=p+1;a[i++]=p+1;a[i++]=p+W;a[i++]=p+W+1}
  var vao=gl.createVertexArray();gl.bindVertexArray(vao);var b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a,gl.STATIC_DRAW);gl.bindVertexArray(null);return mesh[key]={v:vao,n:a.length,x:nx,y:ny}}
var cap=small?1.75:1.5,slow=0;
function size(){DPR=Math.min(devicePixelRatio||1,cap);[cv,pc].forEach(function(c){var w=Math.round(root.clientWidth*DPR),h=Math.round($('.air-stage').clientHeight*DPR);if(c.width!==w||c.height!==h){c.width=w;c.height=h}});dirty=true}
function lens(sc){var A=cv.width/cv.height,c=sc.cam,fit=which==='near'?1.05:1.10;return A>c[1]?c[0]*c[1]/A/fit:c[0]/fit}
function pose(sc){
  var P0=[0,1,0],T=cam.t,ax=[1,0,0],v=mul(sub(P0,sc.mid),cam.s);
  v=rotAxis(v,ax,cam.pit+hov.y*.035);v=rotAxis(v,[0,1,0],cam.yaw+hov.x*.075);return{eye:add(T,v),at:T}}
function draw(){
  var sc=scenes[which];if(!sc)return;var ps=pose(sc),A=cv.width/cv.height,M=view(ps.eye,ps.at,lens(sc),A,.02,60);sc.M=M;
  gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.DEPTH_TEST);gl.clearColor(.03,.2,.35,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(main.p);var u=main.u;
  gl.uniformMatrix4fv(u.M,false,M);gl.uniform4fv(u.cam,sc.cam);gl.uniform2fv(u.qr,sc.qr);gl.uniform1f(u.t,calm?3:now);gl.uniform1f(u.sun,light.sun);gl.uniform1f(u.night,light.night);gl.uniform3fv(u.eye,ps.eye);
  gl.uniform1i(u.C,0);gl.uniform1i(u.D,1);gl.uniform1i(u.K,2);gl.uniform1i(u.L,3);gl.uniform1i(u.E,4);gl.uniform1f(u.farv,which==='far'?1:0);gl.uniform1f(u.flat0,sc.top);gl.uniform4fv(u.ext,sc.ext);
  function layer(C,D,g,back,cut){[C,D,sc.K,sc.L,sc.E||sc.K].forEach(function(t,i){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t.t)});gl.uniform2f(u.dsz,D.w,D.h);gl.uniform2f(u.px,1/2700,1/1647);gl.uniform2f(u.grid,g.x,g.y);gl.uniform1f(u.back,back);gl.uniform1f(u.cut,cut);gl.bindVertexArray(g.v);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,0)}
  if(sc.C2)layer(sc.C2,sc.D2,grid(260,170),.004,0);
  layer(sc.C,sc.D,sc.g,0,sc.C2?(small?7:11):0);gl.bindVertexArray(null)}
/* pins follow the relief */
var pins=[];
function place(){var sc=scenes.near;if(!sc||!sc.M)return;var W=root.clientWidth,H=$('.air-stage').clientHeight;pins.forEach(function(p){var w=p.w,M=sc.M,c=M[3]*w[0]+M[7]*w[1]+M[11]*w[2]+M[15],x=(M[0]*w[0]+M[4]*w[1]+M[8]*w[2]+M[12])/c,y=(M[1]*w[0]+M[5]*w[1]+M[9]*w[2]+M[13])/c;
  p.el.style.transform='translate('+((x*.5+.5)*W).toFixed(1)+'px,'+((.5-y*.5)*H).toFixed(1)+'px) translate(-50%,-100%)';if(!p.hw)p.hw=p.el.offsetWidth/2;var sx=(x*.5+.5)*W,dx=clamp(sx,p.hw+8,W-p.hw-8)-sx;p.el.firstChild.style.transform=Math.abs(dx)>.5&&Math.abs(dx)<p.hw-8?'translateX('+dx.toFixed(1)+'px)':'';p.el.classList.toggle('off',x<-.97||x>.97||y<(W<H&&!root.classList.contains('moved')?-1+560/H:-.95)||y>1-250/H)})}

/* ---------- photographs ---------- */
var pp,photo=null,pcache={},pan={x:0,tx:0},ptime=0;
function getPhoto(n){return pcache[n]||(pcache[n]=Promise.all([image(ROOT+'assets/img/w/'+n+'.webp'),image(B+'p/'+n+'.webp')]).then(function(r){return{C:tex(pg,r[0],0,1),D:tex(pg,r[1])}}))}
function drawPhoto(){if(!photo)return;var u=pp.u;pg.viewport(0,0,pc.width,pc.height);pg.useProgram(pp.p);[photo.C,photo.D].forEach(function(t,i){pg.activeTexture(pg.TEXTURE0+i);pg.bindTexture(pg.TEXTURE_2D,t.t)});
  var a=calm?0:ptime*.32;pg.uniform1i(u.C,0);pg.uniform1i(u.D,1);pg.uniform2f(u.sz,pc.width,pc.height);pg.uniform2f(u.im,photo.C.w,photo.C.h);
  pg.uniform2f(u.sh,(calm?0:.011*Math.sin(a))+hov.x*-.016,(calm?0:.006*Math.cos(a*.8))+hov.y*-.012);pg.uniform2f(u.pan,clamp(pan.x,-1,1),0);pg.uniform1f(u.zoom,1.07+(calm?0:.03*(1-Math.exp(-ptime*.12))));pg.drawArrays(pg.TRIANGLES,0,3)}

/* ---------- loop ---------- */
function tick(ms){frame=0;if(!active)return;var dt=Math.min(.05,(ms-last)/1000||.016);var raw=ms-last;last=ms;now+=dt;
  if(raw>30&&raw<400)slow++;else if(slow>0)slow-=.5;if(slow>45&&cap>.75){cap=cap>1?1:.75;slow=0;size()} /* slower devices draw fewer pixels */
  var k=1-Math.exp(-dt*3.2);hov.x+=(hov.tx-hov.x)*k;hov.y+=(hov.ty-hov.y)*k;pan.x+=(pan.tx-pan.x)*(1-Math.exp(-dt*8));
  light.sun+=(light.ts-light.sun)*(1-Math.exp(-dt*1.7));light.night+=(light.tn-light.night)*(1-Math.exp(-dt*1.7));
  if(fly){fly.p=Math.min(1,fly.p+dt/fly.d);var e=fly.e(fly.p);cam.t=mix3(fly.a.t,fly.b.t,e);cam.yaw=lerp(fly.a.yaw,fly.b.yaw,e);cam.pit=lerp(fly.a.pit,fly.b.pit,e);
    cam.s=Math.exp(lerp(Math.log(fly.a.s),Math.log(fly.b.s),e))*(1+fly.arc*Math.sin(Math.PI*e));if(fly.at&&fly.p>=fly.at){var c=fly.cb;fly.cb=fly.at=null;c&&c()}if(fly&&fly.p>=1){var d=fly.cb;fly=null;d&&d()}}
  if(mode==='map'||mode==='opening'||!root.classList.contains('covered')){draw();place()}
  if(mode!=='map'){ptime+=dt;drawPhoto()}
  if(!calm||fly||Math.abs(hov.tx-hov.x)+Math.abs(hov.ty-hov.y)+Math.abs(light.ts-light.sun)+Math.abs(light.tn-light.night)+Math.abs(pan.tx-pan.x)>.002)go()}
function go(){if(!frame&&active)frame=requestAnimationFrame(tick)}
function to(b,d,arc,cb,at,e){fly={a:{t:cam.t.slice(),s:cam.s,yaw:cam.yaw,pit:cam.pit},b:b,d:calm?.01:d,arc:arc||0,p:0,cb:cb,at:at,e:e||ease};go()}
/* how far sideways the view may go before it leaves the photograph */
function side(x,s){var b=Math.max(.02,.5-.47*s*Math.min(1,cv.width/cv.height/J.near.cam[1]))*J.near.wide;return clamp(x,J.near.mid[0]-b,J.near.mid[0]+b)}
function bounds(){cam.t[0]=side(cam.t[0],cam.s);cam.s=clamp(cam.s,.48,1);var m=.02+.13*cam.s;cam.yaw=clamp(cam.yaw,-m,m)}

/* ---------- moving between map and places ---------- */
function snapshot(){ghost.width=cv.width;ghost.height=cv.height;draw();ghost.getContext('2d').drawImage(cv,0,0);ghost.classList.remove('gone');void ghost.offsetWidth;ghost.classList.add('gone')}
function open(i,auto){clearTimeout(timer);if(!auto)stopTour();if(mode==='opening')return;leaveIntro();
  var z=Z[i],n=z.photos[0];getPhoto(n);var go1=function(){cur=i;shot=0;mode='opening';root.dataset.mode='opening';pins.forEach(function(p){p.el.classList.toggle('on',p.i===i)});
    var w=pinWorld[i];to({t:[side(w[0],z.edge?.62:.42),w[1],w[2]],s:z.edge?.62:.42,yaw:z.yaw||0,pit:-.03},Math.hypot(w[0]-cam.t[0],w[2]-cam.t[2])>.5?2.6:2.1,cam.s<.6?.55:0,function(){enter(z,n)},.80)};
  if(mode==='place')leave(go1);else go1()}
function enter(z,n){getPhoto(n).then(function(p){photo=p;ptime=0;pan.x=pan.tx=0;fill(z);var M=scenes.near.M,w=pinWorld[cur],c=M[3]*w[0]+M[7]*w[1]+M[11]*w[2]+M[15],x=((M[0]*w[0]+M[4]*w[1]+M[8]*w[2]+M[12])/c*.5+.5)*100,y=(.5-(M[1]*w[0]+M[5]*w[1]+M[9]*w[2]+M[13])/c*.5)*100;
    root.style.setProperty('--ox',clamp(x,5,95)+'%');root.style.setProperty('--oy',clamp(y,8,92)+'%');drawPhoto();mode='place';root.dataset.mode='place';setTimeout(function(){if(mode==='place')root.classList.add('covered')},calm?0:1150);
    if(!touring)setTimeout(function(){if(mode==='place'&&!touring)$('.air-card h2').focus({preventScroll:true})},calm?60:760);if(touring)timer=setTimeout(next,7600);
    z.photos.slice(1).forEach(getPhoto);go()}).catch(function(){location.href=z.href})}
function leave(cb){root.classList.remove('covered');mode='map';root.dataset.mode='map';root.classList.add('closing');draw();setTimeout(function(){root.classList.remove('closing');cb&&cb()},calm?0:620);go()}
function back(){clearTimeout(timer);stopTour();if(mode!=='place')return;var i=cur;leave();to(home,2.2,0);pins.forEach(function(p){p.el.classList.remove('on');if(p.i===i)p.el.focus({preventScroll:true})})}
function next(){open((cur+1)%Z.length,touring)}
function prev(){open((cur+Z.length-1)%Z.length)}
function show(k){var z=Z[cur];shot=(k+z.photos.length)%z.photos.length;getPhoto(z.photos[shot]).then(function(p){ghost.width=pc.width;ghost.height=pc.height;drawPhoto();ghost.getContext('2d').drawImage(pc,0,0);ghost.classList.remove('gone');void ghost.offsetWidth;ghost.classList.add('gone');photo=p;ptime=0;pan.x=pan.tx=0;drawPhoto();dots();go()})}
function dots(){var z=Z[cur];$('.air-shots').hidden=z.photos.length<2;$('.air-shots span').textContent=(shot+1)+W[0]+z.photos.length}
function fill(z){$('.air-card h2').textContent=z.title;$('.air-card p').textContent=z.text;var a=$('.air-card a');a.href=z.href;a.textContent=z.cta;$('.air-next').textContent=W[1]+Z[(cur+1)%Z.length].title;pc.setAttribute('aria-label',W[2]+z.title);dots()}
function startTour(){if(mode==='opening')return;touring=true;root.classList.add('touring');$('.air-play').textContent=W[3];if(mode==='place')next();else open(0,true)}
function stopTour(){touring=false;clearTimeout(timer);root.classList.remove('touring');$('.air-play').textContent=W[4]}
function leaveIntro(){root.classList.add('moved')}

/* ---------- hands ---------- */
function hands(){
  var st=$('.air-stage'),P={},pd=0,moved=false;
  st.addEventListener('pointermove',function(e){var r=st.getBoundingClientRect();
    if(P[e.pointerId]){var o=P[e.pointerId],dx=e.clientX-o.x,dy=e.clientY-o.y;P[e.pointerId]={x:e.clientX,y:e.clientY};var ids=Object.keys(P);if(Math.abs(e.clientX-o.x)+Math.abs(dy)>1)moved=true;
      if(ids.length>1){var a=P[ids[0]],b=P[ids[1]],d=Math.hypot(a.x-b.x,a.y-b.y);if(pd&&mode==='map'){fly=null;cam.s*=pd/d;bounds()}pd=d;return}
      if(mode==='map'){fly=null;leaveIntro();var k=2*lens(scenes.near)*J.near.dist*cam.s/r.height;cam.t[0]-=dx*k;if(e.pointerType==='mouse')cam.pit=clamp(cam.pit-dy*.0012,-.16,.10);cam.yaw-=dx*.0005;bounds()}
      else pan.tx=clamp(pan.tx-dx/r.width*2.6,-1,1)}
    else if(e.pointerType==='mouse'){hov.tx=((e.clientX-r.left)/r.width-.5)*2;hov.ty=((e.clientY-r.top)/r.height-.5)*2}go()});
  st.addEventListener('pointerdown',function(e){if(e.target.closest('button,a'))return;P[e.pointerId]={x:e.clientX,y:e.clientY};pd=0;st.classList.add('grab');if(touring)stopTour();try{st.setPointerCapture(e.pointerId)}catch(_){}});
  ['pointerup','pointercancel'].forEach(function(n){st.addEventListener(n,function(e){delete P[e.pointerId];pd=0;st.classList.remove('grab')})});
  st.addEventListener('pointerleave',function(){hov.tx=hov.ty=0;go()});
  st.addEventListener('wheel',function(e){if(!e.ctrlKey||mode!=='map')return;e.preventDefault();fly=null;cam.s*=Math.exp(e.deltaY*.008);bounds();go()},{passive:false});
  $('.air-in').onclick=function(){zoom(.66)};$('.air-out').onclick=function(){zoom(1.52)};
  function zoom(f){leaveIntro();var s=clamp(cam.s*f,.48,1),b={t:s>.97?home.t.slice():cam.t.slice(),s:s,yaw:s>.97?0:cam.yaw,pit:s>.97?0:cam.pit};to(b,.9)}
  $('.air-play').onclick=function(){touring?stopTour():startTour()};$('.air-back').onclick=back;$('.air-next').onclick=function(){next()};
  $('.air-shots .p').onclick=function(){stopTour();show(shot-1)};$('.air-shots .n').onclick=function(){stopTour();show(shot+1)};
  document.addEventListener('keydown',function(e){if(mode!=='place'||!active)return;if(e.key==='Escape')back();if(e.key==='ArrowRight'){e.preventDefault();stopTour();show(shot+1)}if(e.key==='ArrowLeft'){e.preventDefault();stopTour();show(shot-1)}});
  root.querySelectorAll('.air-light button').forEach(function(b){b.onclick=function(){setLight(b.dataset.l)}});
  document.querySelectorAll('[data-air]').forEach(function(b){b.addEventListener('click',function(){st.scrollIntoView({behavior:calm?'auto':'smooth',block:'start'});open(+b.dataset.air)})});
  addEventListener('resize',function(){size();go()});
  new IntersectionObserver(function(e){active=e[0].isIntersecting&&!document.hidden;if(active)go();else if(touring&&!e[0].isIntersecting)stopTour()},{threshold:.05}).observe(st);
  document.addEventListener('visibilitychange',function(){active=!document.hidden;if(active)go();else stopTour()})}
function setLight(l){light.ts=l==='sunset'?1:0;light.tn=l==='night'?1:0;root.dataset.light=l;root.querySelectorAll('.air-light button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.l===l)});go()}

/* ---------- start ---------- */
var pinWorld=[];
function fallback(){root.classList.add('flat');Z.forEach(function(z,i){if(z.edge)return;var a=document.createElement('a');a.className='air-pin';a.href=z.href;a.innerHTML='<span></span>';a.firstChild.textContent=z.title;a.style.left=z.x+'%';a.style.top=z.y+'%';$('.air-flat').appendChild(a)});document.querySelectorAll('[data-air]').forEach(function(b){b.onclick=function(){location.href=Z[+b.dataset.air].href}})}
function load(name){var c=J[name],big=small?'-m':'';return Promise.all([image(B+name+big+'.webp'),image(B+name+'-depth'+big+'.png'),image(B+name+'-mask.webp'),c.lamps?image(B+name+'-lamps.webp'):null,c.under?image(B+name+'-under.webp'):null,c.under?image(B+name+'-under-depth.png'):null,c.under?image(B+name+'-fine.webp'):null]).then(function(r){
  scenes[name]={cam:c.cam,qr:c.qr,mid:c.mid,ext:c.ext,top:c.top,C:tex(gl,r[0],0,1),D:tex(gl,r[1],1),K:tex(gl,r[2]),L:r[3]?tex(gl,r[3]):solid(gl,[0,0,0,255]),C2:r[4]&&tex(gl,r[4],0,1),D2:r[5]&&tex(gl,r[5],1),E:r[6]&&tex(gl,r[6]),g:name==='near'?(small?grid(620,400):grid(1000,620)):grid(small?200:360,small?120:200)}})}
if(!gl||!pg||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096||!window.createImageBitmap){fallback();return}
try{main=prog(gl,VS,FS);pp=prog(pg,PV,PF)}catch(e){console.warn(e);fallback();return}
cv.addEventListener('webglcontextlost',function(e){e.preventDefault();active=false;fallback()});
var quick=calm||/[?&]quick/.test(location.search);
fetch(B+'air.json').then(function(r){return r.json()}).then(function(j){J=j;size();
  Z.forEach(function(z,i){var w=worldAt(J.near,z.x/100,z.y/100,J.q[z.id]);pinWorld.push(w);var b=document.createElement('button');b.type='button';b.className='air-pin'+(z.edge?' edge':'');b.innerHTML='<span></span>';b.firstChild.textContent=z.title;b.onclick=function(){open(i)};$('.air-pins').appendChild(b);pins.push({el:b,w:w,i:i})});
  home={t:J.near.mid.slice(),s:1,yaw:0,pit:0};if(cv.width<cv.height){home.t[0]-=.075*J.near.wide;home.t[2]+=.15*J.near.wide}
  var far=quick?Promise.resolve():load('far').catch(function(){}),near=load('near');
  return far.then(function(){
    var ready=false;near.then(function(){ready=true});
    function land(){if(scenes.far)snapshot();which='near';root.classList.add('ready');cam.t=home.t.slice();cam.s=quick?1:.93;cam.yaw=quick?0:-.10;cam.pit=quick?0:.07;hands();to(home,quick?.01:3.4,0,null,null,function(t){return 1-Math.pow(1-t,3)})}
    if(!scenes.far)return near.then(land);
    which='far';cam.t=J.far.mid.slice();cam.s=1;root.classList.add('arriving');
    to({t:J.far.goal,s:.50,yaw:0,pit:0},4.2,0,function wait(){near.then(land)},.9,function(t){return t*t*(1.6-.6*t)})})
}).catch(function(e){console.warn(e);fallback()});
window.__air={open:open,back:back,light:setLight,cam:cam,home:function(){return home},J:function(){return J},go:go,set:function(o){fly=null;Object.assign(cam,o);go()}};
})();
