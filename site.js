(() => {
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],root=document.documentElement;
$('form').addEventListener('submit',e=>{e.preventDefault();const d=$('.done');d.textContent=d.dataset.msg});

// ---- sound: a small synthesised bodhrán, only after a press
let ac;const audio=()=>{try{ac??=new (window.AudioContext||webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}return ac};
function thump(v=1,when){if(!ac)return;const t=when??ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
  o.frequency.setValueAtTime(150+40*v,t);o.frequency.exponentialRampToValueAtTime(v>.7?68:96,t+.09);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.7*v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+(v>.7?.42:.2));o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.5);
  const n=ac.createBufferSource(),b=ac.createBuffer(1,ac.sampleRate*.03,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;
  const f=ac.createBiquadFilter(),h=ac.createGain();f.type='bandpass';f.frequency.value=1500;h.gain.value=.35*v;n.buffer=b;n.connect(f).connect(h).connect(ac.destination);n.start(t)}

// ---- drum
const wrap=$('#drum'),cv=$('canvas',wrap),calm=matchMedia('(prefers-reduced-motion:reduce)');
const gl=cv.getContext('webgl2',{antialias:false,premultipliedAlpha:true});
const scenes=$$('.scene'),stage=$('.stage'),under=$('.under');
if(!gl){$$('[data-hit]').forEach(b=>b.onclick=()=>{audio();thump()});jigSetup(()=>{});return}
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`,FS=`#version 300 es
precision highp float;out vec4 o;
uniform vec2 res;uniform vec3 D;uniform vec4 H[6];uniform vec4 rv;uniform vec2 kind;uniform float lit;
uniform sampler2D A,B,T;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 skin(vec2 q){float n=fb(q*3.+3.),m=fb(q*vec2(11.,8.)+n*3.);
  vec3 c=mix(vec3(.90,.72,.42),vec3(.965,.865,.65),smoothstep(.25,.7,n));c*=.93+.13*m;
  c*=1.-.30*smoothstep(.62,1.02,length(q));
  float t=textureLod(T,q*.5+.5,max(0.,log2(float(textureSize(T,0).x)/(2.*D.z*.93)))).r;return mix(c,vec3(.035,.235,.135),t*(.93+.07*m));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),p=(px-D.xy)/D.z;float d=length(p),aa=1.2/D.z,s=.93;
  if(d>1.12){o=vec4(0);return;}
  vec2 off=vec2(0);float sl=0.;
  for(int i=0;i<6;i++){if(H[i].w<=0.)continue;vec2 v=p-H[i].xy;float l=length(v)+1e-4,t=H[i].z;
    float e=H[i].w*exp(-3.*t)*exp(-.9*l)*smoothstep(0.,.14,t*2.3-l+.05),ph=24.*l-55.*t;off+=v/l*sin(ph)*e;sl+=cos(ph)*e;}
  float pin=1.-pow(min(d/s,1.),5.);vec2 q=(p+off*.026*pin)/s,uv=q*.5+.5;
  float r=length(p-rv.xy),w=rv.w>.5?rv.z/2.4:smoothstep(-.05,.05,rv.z-r);
  vec3 ca=kind.x>.5?skin(q):texture(A,uv,-.6).rgb,cb=kind.y>.5?skin(q):texture(B,uv,-.6).rgb,c=mix(ca,cb,w);
  c*=1.+sl*.2*pin;c*=1.-.45*smoothstep(s-.035,s,d);
  // rim
  float an=atan(p.y,p.x);vec3 wd=mix(vec3(.27,.11,.04),vec3(.52,.25,.10),fb(vec2(an*5.,d*70.)));
  float k=(d-s)/(1.-s);wd*=.65+.75*sin(clamp(k,0.,1.)*3.1416)*(.75-.35*p.y);
  float st=6.28318/24.,ai=floor((an+1.5708)/st+.5),aa2=ai*st-1.5708;vec2 tc=vec2(cos(aa2),sin(aa2))*.965;float td=length(p-tc)/.0165;
  float id=mod(ai+24.,24.);float on=lit>=0.&&abs(id-lit*2.)<.5?1.:0.;
  vec3 br=mix(vec3(.62,.42,.14),vec3(1.,.88,.52),smoothstep(1.,-.6,length((p-tc)/.0165+vec2(.3,.4))));br=mix(br,vec3(1.,.48,.17),on);
  float glow=on*exp(-td*.55);wd=mix(wd,br,smoothstep(1.+aa/.0165,1.-aa/.0165,td));wd+=vec3(1.,.42,.1)*glow*.9;
  c=mix(c,wd,smoothstep(s-aa,s+aa,d));
  float m=1.-smoothstep(1.-aa,1.+aa,d);
  float sh=.42*(1.-smoothstep(.93,1.1,length(p-vec2(0.,.03))));
  float al=m+(1.-m)*sh;o=vec4(c*m,al);
}`;
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x},pr=gl.createProgram();
gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pr));jigSetup(()=>{});return}
gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const al=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);
const U={};for(const n of ['res','D','H','rv','kind','lit','A','B','T'])U[n]=gl.getUniformLocation(pr,n);gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);gl.uniform1i(U.T,2);
const tex=(src,fmt)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);
  if(src)gl.texImage2D(gl.TEXTURE_2D,0,fmt?gl.R8:gl.RGB8,fmt?gl.RED:gl.RGB,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(1));
  if(src)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,src?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);
  for(const w of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);return t};
let lettering=tex(null);const photo=[null,null,null,null,null];   // 0 and 4 are bare skin
root.classList.add('gl');
const small=()=>innerWidth<=800;
document.fonts.load('700 100px Almendra').then(()=>{const n=Math.min(small()?2048:4096,gl.getParameter(gl.MAX_TEXTURE_SIZE)),c=Object.assign(document.createElement('canvas'),{width:n,height:n}),x=c.getContext('2d');
  x.fillStyle='#000';x.fillRect(0,0,n,n);x.fillStyle='#fff';x.textAlign='center';x.letterSpacing=-.02*n*.25+'px';x.font=`700 ${n*.25}px Almendra`;
  x.fillText('Dublin',n*.497,n*.445);x.fillText('House',n*.497,n*.645);
  x.letterSpacing='0px';x.font=`700 ${n*.036}px Almendra`;x.fillText('ceol, caint agus craic',n*.5,n*.215);
  lettering=tex(c,1);c.width=1;draw()});
let W,HH,dpr,cur=0,prev=0,rvT=-9,rc=[0,0],hits=[],lit=-1,raf=0,scene=0,P={x:0,y:0,r:1};
const now=()=>performance.now()/1000,lerp=(a,b,t)=>a+(b-a)*t,cl=x=>Math.min(1,Math.max(0,x));
function pose(){const w=innerWidth,h=HH/dpr,vh=$('.hero').offsetHeight,sm=small(),top=sm?50:56;
  const y=scrollY,p=cl(y/vh),e=p*p*(3-2*p);
  const a=sm?{x:w/2,y:top+(vh-top-58)*.46,r:Math.min(w*.68,vh*.40)}:{x:w/2,y:top/2+vh*.5,r:Math.min(w*.465,vh*.74)};
  const D=sm?Math.min(w*.92,vh*.43):Math.min(w*.44,(vh-top)*.86,1199/.93/dpr),b=sm?{x:w/2,y:top+14+D/2,r:D/2}:{x:w-Math.max(20,Math.min(76,w*.05))-D/2,y:top/2+vh/2,r:D/2};
  P={x:lerp(a.x,b.x,e),y:lerp(a.y,b.y,e),r:lerp(a.r,b.r,e)};
  under.style.setProperty('--uy',(sm?a.y+a.r*.372:Math.min(a.y+a.r*.372,vh-150))+'px');under.style.setProperty('--uo',cl(1-p*5));under.style.visibility=p>.2?'hidden':'visible';
  stage.style.setProperty('--ty',(b.y+D/2+18)+'px');
  const run=stage.offsetHeight-vh,q=(y-vh)/run,s=p<.86?0:1+Math.min(3,Math.max(0,Math.floor(q*4+.0001)));
  if(s!==scene){scene=s;scenes.forEach((x,i)=>x.classList.toggle('on',i===s-1));show(s,[(s%2?-.35:.3),.25])}
}
function show(i,c){if(!photo[i]&&i>0&&i<4)return;if(i===cur)return;prev=cur;cur=i;rc=c;rvT=now();hit(c[0],c[1],.8);wake()}
function hit(x,y,v=1){if(calm.matches){wake();return}hits.push({x,y,t:now(),v});if(hits.length>6)hits.shift();wake()}
function draw(){if(!W)return;const t=now(),h=new Float32Array(24);hits=hits.filter(k=>t-k.t<2);hits.forEach((k,i)=>h.set([k.x,k.y,t-k.t,k.v],i*4));
  const rv=calm.matches?Math.min(2.4,(t-rvT)*8):(t-rvT)*2.3;
  gl.viewport(0,0,W,HH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(U.res,W,HH);gl.uniform3f(U.D,P.x*dpr,P.y*dpr,P.r*dpr);gl.uniform4fv(U.H,h);gl.uniform4f(U.rv,rc[0],rc[1],rv,calm.matches?1:0);
  gl.uniform2f(U.kind,photo[prev]?0:1,photo[cur]?0:1);gl.uniform1f(U.lit,lit);
  [photo[prev]||lettering,photo[cur]||lettering,lettering].forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)});
  gl.drawArrays(gl.TRIANGLES,0,3);return hits.length||rv<2.4}
function wake(){raf||=requestAnimationFrame(function f(){raf=0;if(draw())wake()})}
function size(){dpr=Math.min(devicePixelRatio||1,2);const w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(w!==W||h!==HH){W=cv.width=w;HH=cv.height=h}pose();draw()}
addEventListener('resize',size);addEventListener('scroll',()=>{if(scrollY<wrap.offsetHeight){pose();wake()}},{passive:true});
size();
scenes.slice(0,3).forEach((s,i)=>{const im=$('img',s);im.decode().then(()=>{photo[i+1]=tex(im);if(scene===i+1){cur=0;show(i+1,[0,0])}}).catch(()=>{})});
setTimeout(()=>{if(scrollY<50)hit(.42,-.3,.9)},700);
cv.addEventListener('pointerdown',e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left-P.x)/P.r,y=(e.clientY-b.top-P.y)/P.r;if(x*x+y*y<.87){if(e.pointerType==='mouse'){audio();thump()}hit(x,y,1.1);strike()}});
cv.addEventListener('click',e=>{if(e.pointerType!=='mouse'){const b=cv.getBoundingClientRect(),x=(e.clientX-b.left-P.x)/P.r,y=(e.clientY-b.top-P.y)/P.r;if(x*x+y*y<.87){audio();thump()}}});
let side=1;$$('[data-hit]').forEach(b=>b.addEventListener('click',()=>{audio();thump();side=-side;hit(side*.3,-.12,1.2)}));

// the beater follows a mouse
let strike=()=>{};
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!calm.matches){
  const t=document.createElement('div');t.className='tip';t.setAttribute('aria-hidden','true');
  t.innerHTML='<svg viewBox="0 0 210 34"><defs><linearGradient id="tg" x2="0" y2="1"><stop stop-color="#d79a55"/><stop offset=".45" stop-color="#a45f28"/><stop offset="1" stop-color="#4b220d"/></linearGradient></defs><path d="M17 2c12 0 18 8 34 8 18 0 28-3 54-3s36 3 54 3c16 0 22-8 34-8a15 15 0 0 1 0 30c-12 0-18-8-34-8-18 0-28 3-54 3s-36-3-54-3c-16 0-22 8-34 8a15 15 0 0 1 0-30z" fill="url(#tg)"/></svg>';
  t.style.position='fixed';document.body.append(t);let a=0;
  const put=(x,y)=>{t.style.transform=`translate(${x+4}px,${y-13}px) rotate(${28+a}deg)`;t.style.transformOrigin='16px 17px'};let lx=0,ly=0;
  addEventListener('pointermove',e=>{lx=e.clientX;ly=e.clientY;const b=cv.getBoundingClientRect(),inside=e.target===cv&&Math.hypot(lx-b.left-P.x,ly-b.top-P.y)<P.r;t.style.opacity=inside?1:0;if(inside)put(lx,ly)},{passive:true});
  addEventListener('scroll',()=>{t.style.opacity=0},{passive:true});
  strike=()=>{t.style.transition='opacity .2s';a=-16;put(lx,ly);requestAnimationFrame(()=>requestAnimationFrame(()=>{t.style.transition='opacity .2s,transform .22s cubic-bezier(.2,.9,.3,1)';a=0;put(lx,ly);setTimeout(()=>t.style.transition='opacity .2s',230)}))};
}
jigSetup((i,v)=>{lit=i;if(i>=0&&v>.4)hit(i%6?.3:-.25,i%6?-.2:.2,v*.75);wake()});

// ---- a 6/8 jig on the tacks
function jigSetup(tick){const b=$('[data-jig]'),vel=[1,.32,.42,.85,.32,.5,1,.32,.42,.85,.55,.6];let id=0,i=0,next=0;
  const stop=()=>{clearInterval(id);id=0;tick(-1,0);b.textContent=b.dataset.off;b.setAttribute('aria-pressed','false')};
  b.addEventListener('click',()=>{if(id)return stop();if(!audio())return;i=0;next=ac.currentTime+.08;b.textContent=b.dataset.on;b.setAttribute('aria-pressed','true');
    id=setInterval(()=>{while(next<ac.currentTime+.12){const k=i%12,v=vel[k];thump(v,next);setTimeout(()=>{if(id)tick(k,v)},Math.max(0,(next-ac.currentTime)*1000));next+=.182;i++}},40)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&id)stop()});
  new IntersectionObserver(e=>{if(id&&!e[0].isIntersecting)stop()}).observe(b)}
})();
