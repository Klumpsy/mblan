import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createMoves } from './moves';
import { tricks, STAND, BALE, CRATES, PODIUM, FIVE } from './tricks';

/**
 * The barn. Ported from the approved mockup, so the geometry is dense on
 * purpose; the parts meant to be changed are the worlds, SPOTS and the texts.
 *
 * editions: [{key, year, name, scene, a, b, shelf, photos, screen, board}], the
 * active one first. 'scene' picks the scenery in BASE, the rest is its content.
 */
export function startBarn({holder,snap,dog,spots,editions,first,onSpot,onMode,onMove,canEnter=true}){
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const FIRST=first??editions[0].key;let lit=null;
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
holder.append(R.domElement);
const S=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,900);
S.fog=new T.FogExp2(0x02060c,.006);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const C=h=>new T.Color(h);
const mat=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.8,...o});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};

const BASE={
  27:{top:'#03030f',mid:'#17164a',low:'#0b6480',fog:'#04141e',fogD:.0045,key:'#a8efff',keyI:2.4,rim:'#21ccd6',ground:'#3f7f95',accent:'#21ccd6',acc2:'#8d5bff'},
  26:{top:'#020a08',mid:'#07281b',low:'#1d6b43',fog:'#0a2a1c',fogD:.014,key:'#c6ffe0',keyI:1.9,rim:'#37c26f',ground:'#1d5a34',accent:'#65e59a',acc2:'#ff9a3c'},
  25:{top:'#150a35',mid:'#8c1f52',low:'#ff8a2e',fog:'#8f3030',fogD:.009,key:'#ffc27a',keyI:3.2,rim:'#ff7a1c',ground:'#6b2a2c',accent:'#ffa52e',acc2:'#ff2e63'},
  24:{top:'#070316',mid:'#2b0b45',low:'#c21d66',fog:'#1d0a38',fogD:.008,key:'#dcecff',keyI:1.7,rim:'#ff2f7d',ground:'#1a1038',accent:'#ff3f86',acc2:'#25d5ff'},
};
const WORLDS={};for(const e of editions){const b=BASE[e.scene]||BASE[27];WORLDS[e.key]={...b,scene:BASE[e.scene]?e.scene:27,...(e.own?{}:{accent:e.a,rim:e.a}),ed:e}}

/* sky */
const skyU={top:{value:C('#000')},mid:{value:C('#000')},low:{value:C('#000')},t:{value:0},star:{value:1},aur:{value:0}};
S.add(new T.Mesh(new T.SphereGeometry(420,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,
vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 p;uniform vec3 top,mid,low;uniform float t,star,aur;
float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.71)))*43758.5);}
float n(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f(vec3 q){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(q);q*=2.03;a*=.5;}return s;}
void main(){vec3 d=normalize(p);float y=d.y;vec3 c=mix(low,mid,smoothstep(-.08,.17,y));c=mix(c,top,smoothstep(.1,.62,y));
float cl=f(d*3.+vec3(t*.01,0,0));c+=mid*smoothstep(.45,.85,cl)*.9*star+low*smoothstep(.58,.9,f(d*5.+9.))*.35*star;
float w=f(vec3(d.x*4.+t*.03,t*.04,d.z*4.));float band=smoothstep(.12,.2,y+w*.12-.04)*(1.-smoothstep(.2,.55,y));c+=vec3(.12,.9,.48)*band*pow(w,2.2)*1.5*aur*(.7+.3*sin(d.x*60.+w*18.));
gl_FragColor=vec4(c,1.);}`})));
{const n=2600,a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=rnd()*6.283,v=rnd()*2-1,r=Math.sqrt(1-v*v);a.set([r*Math.cos(u)*390,v*390,r*Math.sin(u)*390],i*3)}
var starMat=new T.PointsMaterial({color:'#eafcff',size:1.6,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false});
const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));S.add(new T.Points(g,starMat));}

/* light */
const hemi=new T.HemisphereLight('#8fb9c8','#0a0f14',.7),key=new T.DirectionalLight('#fff',2),rim=new T.DirectionalLight('#fff',2.6);
key.position.set(14,20,18);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-14,right:14,top:14,bottom:-14,far:60});key.shadow.bias=-.0006;key.shadow.normalBias=.03;
rim.position.set(-16,9,-14);S.add(hemi,key,rim);

/* barn */
function planks(base,vertical=true){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,1024,1024);
  for(let i=0;i<16;i++){const p=i*64,l=rnd();x.fillStyle=`rgba(${l>.5?'255,225,190':'0,0,0'},${Math.abs(l-.5)*.32})`;vertical?x.fillRect(p,0,64,1024):x.fillRect(0,p,1024,64);
    for(let k=0;k<34;k++){x.fillStyle=`rgba(0,0,0,${rnd()*.13})`;const q=p+rnd()*62;vertical?x.fillRect(q,rnd()*900,1+rnd()*2,80+rnd()*500):x.fillRect(rnd()*900,q,80+rnd()*500,1+rnd()*2)}
    x.fillStyle='rgba(0,0,0,.62)';vertical?x.fillRect(p,0,4,1024):x.fillRect(0,p,1024,4)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const stage=new T.Group();S.add(stage);
const barn=new T.Group();stage.add(barn);
const wallT=planks('#8a3b26'),wallM=mat('#fff',{map:wallT,roughness:.85}),roofT=planks('#30363c',true);roofT.repeat.set(1.4,1);
const roofM=mat('#fff',{map:roofT,roughness:.5,metalness:.35}),trim=mat('#e9dfcf',{roughness:.7}),dark=mat('#15100d');
const W=6,H=3.5,D=8.4,G=2.7,doors=[];
const sh=new T.Shape();sh.moveTo(-W/2,0);sh.lineTo(-1.35,0);sh.lineTo(-1.35,2.75);sh.lineTo(1.35,2.75);sh.lineTo(1.35,0);sh.lineTo(W/2,0);sh.lineTo(W/2,H);sh.lineTo(0,H+G);sh.lineTo(-W/2,H);sh.closePath();
const front=new T.ExtrudeGeometry(sh,{depth:.18,bevelEnabled:false});{const u=front.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/5,u.getY(i)/5)}
mesh(front,wallM,0,0,D/2-.18,barn);
const bs=new T.Shape();bs.moveTo(-W/2,0);bs.lineTo(W/2,0);bs.lineTo(W/2,H);bs.lineTo(0,H+G);bs.lineTo(-W/2,H);const back=new T.ExtrudeGeometry(bs,{depth:.18,bevelEnabled:false});mesh(back,dark,0,0,-D/2,barn);
for(const s of[-1,1]){mesh(new T.BoxGeometry(.18,H,D),wallM,s*(W/2-.09),H/2,0,barn);
  const len=Math.hypot(W/2,G)+.5,r=mesh(new T.BoxGeometry(len,.17,D+1),roofM,s*(W/4+.12),H+G/2+.02,0,barn);r.rotation.z=-s*Math.atan2(G,W/2);
  const e=mesh(new T.BoxGeometry(len,.26,.14),trim,s*(W/4+.12),H+G/2-.02,D/2+.5,barn);e.rotation.z=r.rotation.z;
  mesh(new T.BoxGeometry(.2,H,.2),trim,s*(W/2-.04),H/2,D/2+.02,barn);
  mesh(new T.BoxGeometry(.16,2.85,.14),trim,s*1.43,1.42,D/2+.06,barn);
  const door=new T.Group();door.position.set(s*1.5,0,D/2+.14);door.rotation.y=s*.42;door.userData.s=s;doors.push(door);barn.add(door);
  mesh(new T.BoxGeometry(1.35,2.72,.1),wallM,s*.68,1.36,0,door);for(const y of[.1,1.36,2.62])mesh(new T.BoxGeometry(1.35,.13,.06),trim,s*.68,y,.08,door);
  for(const k of[0,1]){const b=mesh(new T.BoxGeometry(.12,1.72,.05),trim,s*.68,.73+k*1.26,.08,door);b.rotation.z=(k?1:-1)*.83}}
mesh(new T.BoxGeometry(3,.16,.14),trim,0,2.83,D/2+.06,barn);mesh(new T.BoxGeometry(W,.1,D),mat('#4a3626'),0,.03,0,barn);
const warm=new T.MeshBasicMaterial({color:C('#ffb45c').multiplyScalar(2.1)});
mesh(new T.CircleGeometry(.52,40),warm,0,4.45,D/2+.02,barn).castShadow=false;mesh(new T.TorusGeometry(.55,.08,12,48),trim,0,4.45,D/2+.04,barn);mesh(new T.BoxGeometry(1.05,.06,.05),trim,0,4.45,D/2+.06,barn);mesh(new T.BoxGeometry(.06,1.05,.05),trim,0,4.45,D/2+.06,barn);
for(const s of[-1,1])for(const z of[-2.3,0,2.3]){const w=mesh(new T.PlaneGeometry(1.05,.95),warm,s*(W/2+.02),1.95,z,barn);w.rotation.y=s*Math.PI/2;w.castShadow=false;
  mesh(new T.BoxGeometry(.08,.08,1.2),trim,s*(W/2+.05),1.44,z,barn);mesh(new T.BoxGeometry(.08,.08,1.2),trim,s*(W/2+.05),2.46,z,barn);mesh(new T.BoxGeometry(.07,1,.05),trim,s*(W/2+.05),1.95,z,barn)}
/* the doorway: a window onto the real interior, drawn from the same spot. Guests only see warm light. */
const portalU={map:{value:null},m:{value:new T.Matrix4()}};
{const v='varying vec4 q;varying vec2 u;uniform mat4 m;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);q=m*w;gl_Position=projectionMatrix*viewMatrix*w;}';
mesh(new T.PlaneGeometry(3,3),new T.ShaderMaterial({uniforms:portalU,vertexShader:v,fragmentShader:canEnter?'varying vec4 q;uniform sampler2D map;void main(){gl_FragColor=vec4(texture2D(map,q.xy/q.w*.5+.5).rgb,1.);}':'varying vec2 u;void main(){float d=length((u-vec2(.5,.3))*vec2(1.,.8));gl_FragColor=vec4(mix(vec3(1.5,.72,.24),vec3(.16,.05,.02),smoothstep(0.,.62,d)),1.);}'}),0,1.4,D/2-.19,barn).castShadow=false}
const glow=new T.PointLight('#ffae5c',46,16,1.7);glow.position.set(0,2.1,1.5);barn.add(glow);
const spill=new T.SpotLight('#ffb266',120,20,.72,.8,1.5);spill.position.set(0,2.5,D/2-.5);spill.target.position.set(0,0,D/2+6);barn.add(spill,spill.target);
/* party lights */
const bulbs=[];
for(const s of[-1,1])for(let i=0;i<=13;i++){const k=i/13,x=s*(3.35-k*3.35),y=H-.18+k*G-Math.sin(k*Math.PI*3%Math.PI)*.16;const m=new T.MeshBasicMaterial();const b=mesh(new T.SphereGeometry(.065,14,10),m,x,y,D/2+.66,barn);b.castShadow=false;b.userData=C('#fff');bulbs.push(b)}
/* light lines in the edition's colours, along the roof and the door */
const ledA=new T.MeshBasicMaterial(),ledB=new T.MeshBasicMaterial();
for(const s of[-1,1]){const l=mesh(new RoundedBoxGeometry(Math.hypot(W/2,G)+.42,.05,.05,2,.02),ledA,s*(W/4+.12),H+G/2-.02,D/2+.6,barn);l.rotation.z=-s*Math.atan2(G,W/2);l.castShadow=false;mesh(new RoundedBoxGeometry(.045,2.86,.045,2,.02),ledB,s*1.43,1.42,D/2+.15,barn).castShadow=false;mesh(new RoundedBoxGeometry(.05,.05,D-.2,2,.02),ledA,s*(W/2+.36),H-.32,0,barn).castShadow=false}
mesh(new RoundedBoxGeometry(2.9,.045,.045,2,.02),ledB,0,2.83,D/2+.15,barn).castShadow=false;

/* cozy yard */
const yard=new T.Group();stage.add(yard);
const lampM=new T.MeshBasicMaterial({color:C('#ffc46b').multiplyScalar(1.9)}),iron=mat('#1d1f22',{roughness:.5,metalness:.6}),hay=mat('#d3a94a',{roughness:1}),log=mat('#6b4628',{roughness:1}),cut=mat('#d9ad74'),stone=mat('#8d8a84',{roughness:1});
for(const x of[-1.95,1.95]){mesh(new RoundedBoxGeometry(.3,.05,.3,2,.02),iron,x,2.62,D/2+.24,yard);mesh(new RoundedBoxGeometry(.2,.32,.2,3,.05),lampM,x,2.42,D/2+.24,yard).castShadow=false;mesh(new RoundedBoxGeometry(.26,.05,.26,2,.02),iron,x,2.24,D/2+.24,yard)}
{const ch=mesh(new T.BoxGeometry(.75,2.1,.75),mat('#8c4a3a'),1.6,5.5,-2.2,yard);mesh(new T.BoxGeometry(.92,.16,.92),stone,1.6,6.6,-2.2,yard)}
const puffs=[];{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);for(let i=0;i<9;i++){const p=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,color:'#d8d2cc'}));yard.add(p);puffs.push(p)}}
for(const [x,y,z,a] of[[-2.75,.36,5.1,.2],[-3.7,.36,5.55,-.35],[-3.15,1.03,5.3,.05]]){const b=mesh(new RoundedBoxGeometry(1.05,.7,.7,4,.09),hay,x,y,z,yard);b.rotation.y=a;for(const k of[-.28,.28]){const q=mesh(new T.BoxGeometry(.03,.715,.715),mat('#8a6a28'),k,0,0,b)}}
for(let k=0;k<4;k++)for(let i=0;i<7-k;i++){const l=mesh(new T.CylinderGeometry(.15,.15,.7,16),[log,cut,cut],3.4,.17+k*.26,-3.6+i*.31+k*.155,yard);l.rotation.z=Math.PI/2}
for(const z of[-2.3,0,2.3]){mesh(new RoundedBoxGeometry(.32,.26,1.2,3,.05),mat('#7a5234'),3.2,1.28,z,yard);for(let i=0;i<9;i++)mesh(new T.SphereGeometry(.085+rnd()*.05,12,10),mat(['#ff7d8e','#ffd166','#fff3e2','#5da45c','#4c8f50'][i%5]),3.2+(rnd()-.5)*.24,1.46+rnd()*.1,z-.5+i*.125,yard)}
for(let i=0;i<7;i++){const p=mesh(new T.CylinderGeometry(.42+rnd()*.14,.46,.07,20),stone,(rnd()-.5)*.55,.02,D/2+.95+i*.72,yard);p.scale.z=.72;p.rotation.y=rnd()*3}
const fire=new T.Group();fire.position.set(-1.9,0,7.35);yard.add(fire);
for(let i=0;i<11;i++){const a=i/11*6.283;mesh(new T.DodecahedronGeometry(.17,1),stone,Math.cos(a)*.58,.08,Math.sin(a)*.58,fire)}
for(let i=0;i<4;i++){const l=mesh(new T.CylinderGeometry(.07,.08,.85,12),log,0,.2,0,fire);l.rotation.set(1.15,i*1.57,0,'YXZ')}
const flames=[];for(const [r0,h,c0] of[[.3,.95,'#ff5a1f'],[.2,.72,'#ffa62e'],[.11,.46,'#fff0b0']]){const f=mesh(new T.SphereGeometry(r0,20,16).translate(0,r0*.8,0),new T.MeshBasicMaterial({color:C(c0).multiplyScalar(1.5),transparent:true,opacity:.85}),0,.12,0,fire);f.scale.y=h/r0/2;f.userData.y=f.scale.y;f.castShadow=false;flames.push(f)}
const fireL=new T.PointLight('#ff8a3c',20,11,1.8);fireL.position.set(0,.9,0);fire.add(fireL);
for(const [x,z,a] of[[-3.25,7.6,1.4],[-1.9,8.75,0]]){const l=mesh(new T.CapsuleGeometry(.22,1.15,8,18),log,x,.24,z,yard);l.rotation.set(0,a,Math.PI/2,'YXZ')}
{const A=[[-3.4,3.55,4.9],[-5,3.1,8.1],[5.7,3.1,7.2],[3.4,3.55,4.9]];for(const p of A.slice(1,3))mesh(new T.CylinderGeometry(.05,.07,3.2,12),log,p[0],1.55,p[2],yard);
 for(const k of[0,2]){const a=new T.Vector3(...A[k]),b=new T.Vector3(...A[k+1]),m=a.clone().lerp(b,.5);m.y-=1.1;const cv=new T.QuadraticBezierCurve3(a,m,b);mesh(new T.TubeGeometry(cv,20,.014,5),iron,0,0,0,yard);for(let i=1;i<9;i++){const p=cv.getPoint(i/9),o=mesh(new T.SphereGeometry(.075,14,10),new T.MeshBasicMaterial(),p.x,p.y-.08,p.z,yard);o.castShadow=false;o.userData=C('#ffc873');bulbs.push(o)}}}

/* Arti, modelled after the real one: lofted, so every part is one smooth surface */
const arti=new T.Group();arti.position.set(3.15,0,6.15);arti.rotation.y=-.5;arti.scale.setScalar(.66);stage.add(arti);
const aN=(x,y,z)=>{const h=(a,b,c)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5;return v-Math.floor(v)},i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k),L=T.MathUtils.lerp;return L(L(L(h(i,j,k),h(i+1,j,k),u),L(h(i,j+1,k),h(i+1,j+1,k),u),v),L(L(h(i,j,k+1),h(i+1,j,k+1),u),L(h(i,j+1,k+1),h(i+1,j+1,k+1),u),v),w)};
const aW=C('#f6f2ea'),aB=C('#131216'),aSoft=T.MathUtils.smoothstep,furM=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
/* pts: [x,y,z,rUp,rSide]; paint(x,y,z,k,up) gives 0 white .. 1 black */
function loft(pts,paint,parent,rough=.012,nu=64,nv=40){
  const P=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal'),A=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[3],p[4],0)),false,'centripetal');
  const pos=[],col=[],idx=[],c=new T.Color(),t=new T.Vector3(),n=new T.Vector3(),b=new T.Vector3(),Z=new T.Vector3(0,0,1);
  for(let i=0;i<=nu;i++){const k=i/nu,kk=k*(pts.length-1),p=P.getPoint(k),q=Math.min(pts.length-2,Math.floor(kk)),f=aSoft(kk-q,0,1),ru=T.MathUtils.lerp(pts[q][3],pts[q+1][3],f),rs=T.MathUtils.lerp(pts[q][4],pts[q+1][4],f);
    P.getTangent(k,t);n.crossVectors(Z,t).normalize();if(n.lengthSq()<.1)n.set(0,1,0);b.crossVectors(t,n).normalize();
    for(let j=0;j<=nv;j++){const a=j/nv*Math.PI*2,u=Math.cos(a),s=Math.sin(a),w=1+(aN(p.x*16+u*3+9,p.y*16+s*3+9,p.z*16+5)-.5)*rough*10,x=p.x+n.x*u*ru*w+b.x*s*rs*w,y=p.y+n.y*u*ru*w+b.y*s*rs*w,z=p.z+n.z*u*ru*w+b.z*s*rs*w;pos.push(x,y,z);
      c.copy(aW).lerp(aB,T.MathUtils.clamp(paint(x,y,z,k,u),0,1));const v=.93+aN(x*30+4,y*30+4,z*30+4)*.14;col.push(c.r*v,c.g*v,c.b*v);
      if(i<nu&&j<nv){const o=i*(nv+1)+j;idx.push(o,o+1,o+nv+1,o+1,o+nv+2,o+nv+1)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  {const N=g.attributes.normal;for(let i=0;i<=nu;i++){const a=i*(nv+1),z=a+nv,x=N.getX(a)+N.getX(z),y=N.getY(a)+N.getY(z),w=N.getZ(a)+N.getZ(z),l=Math.hypot(x,y,w)||1;N.setXYZ(a,x/l,y/l,w/l);N.setXYZ(z,x/l,y/l,w/l)}}
  const m=new T.Mesh(g,furM);m.material.side=T.DoubleSide;m.castShadow=m.receiveShadow=true;parent.add(m);return m}
const edge=(v,e,w=.02)=>aSoft(v,e-w,e+w),wob=(x,y,z,s=9)=>(aN(x*s+7,y*s+7,z*s+7)-.5);
/* body: deep chest, tucked belly, black saddle, white hips, black rump */
loft([[-.62,.83,0,.03,.03],[-.565,.82,0,.15,.13],[-.42,.8,0,.215,.19],[-.18,.8,0,.21,.195],[.08,.775,0,.24,.215],[.3,.765,0,.26,.22],[.46,.81,0,.225,.19],[.56,.87,0,.12,.11],[.6,.9,0,.02,.02]],(x,y,z)=>{const w=wob(x,y,z)*.13,saddle=edge(x+w,-.27)*(1-edge(x+w,.3))*edge(y+w*.9+x*.05,.7),rump=(1-edge(x+w,-.45))*edge(y+w,.66),spots=edge(aN(x*26+3,y*26+3,z*26+3),.8,.03)*(1-edge(x,-.2));return Math.max(saddle,rump,spots*.8)},arti,.01,110,56);
/* neck: black on top, white throat; it turns on its own */
const neck=new T.Group();neck.position.set(.34,.88,0);arti.add(neck);
loft([[.27,.84,0,.1,.09],[.33,.9,0,.17,.15],[.41,.98,0,.185,.165],[.5,1.08,0,.165,.15],[.56,1.18,0,.145,.14],[.6,1.26,0,.05,.05]],(x,y,z,k,u)=>edge(u+wob(x,y,z)*.7+k*1.1,.62,.12),neck,.012,40,44).position.set(-.34,-.88,0);
const head=new T.Group();head.position.set(.24,.34,0);head.scale.setScalar(1.24);neck.add(head);
/* head: all black, long soft muzzle */
loft([[-.2,.0,0,.02,.02],[-.16,.02,0,.105,.1],[-.05,.045,0,.15,.14],[.07,.035,0,.138,.128],[.145,-.005,0,.104,.098],[.22,-.03,0,.083,.08],[.29,-.036,0,.074,.072],[.33,-.038,0,.052,.052],[.345,-.038,0,.008,.008]],()=>1,head,.004,72,44);
loft([[.02,-.085,0,.04,.055],[.12,-.115,0,.034,.05],[.2,-.12,0,.026,.042],[.26,-.114,0,.008,.012]],()=>1,head,.004,24,20);
{const tg=mesh(new T.SphereGeometry(.05,20,14),mat('#f0808a',{roughness:.45}),  .2,-.1,0,head);tg.scale.set(1.35,.3,.68);const ns=mesh(new T.SphereGeometry(.034,20,16),mat('#08080a',{roughness:.22}),.338,-.014,0,head);ns.scale.set(.8,.8,1.12);
 for(const s of[-1,1]){const e=new T.Group();e.position.set(.103,.072,s*.092);e.rotation.y=-s*.62;head.add(e);mesh(new T.SphereGeometry(.034,20,16),mat('#8a5226',{roughness:.12}),0,0,0,e);mesh(new T.SphereGeometry(.021,16,12),new T.MeshBasicMaterial({color:'#050406'}),.0175,0,0,e).castShadow=false;mesh(new T.SphereGeometry(.0085,10,8),new T.MeshBasicMaterial({color:'#fff'}),.03,.012,.006,e).castShadow=false}}
/* feathered drop ears */
const ears=[];for(const s of[-1,1]){const e=new T.Group();e.position.set(-.045,.125,s*.105);head.add(e);loft([[.015,.02,0,.03,.03],[0,.03,s*.045,.075,.026],[-.005,-.04,s*.092,.1,.03],[-.015,-.13,s*.108,.098,.03],[-.025,-.215,s*.1,.066,.022],[-.03,-.265,s*.092,.008,.006]],()=>1,e,.03,36,28);
  for(let i=0;i<9;i++){const x=-.095+i*.018,l=.05+.05*Math.sin(i*2.3)**2;loft([[x,-.17,s*.1,.014,.011],[x-.004,-.17-l*.7,s*.102,.01,.008],[x-.012,-.19-l,s*.096,.001,.001]],()=>1,e,.01,6,7)}ears.push(e)}
for(let i=0;i<8;i++){const z=(i-3.5)*.02;loft([[-.06,.17,z,.014,.012],[-.1,.215+Math.sin(i*2)*.012,z*1.3,.009,.008],[-.16,.225+Math.sin(i*2)*.02,z*1.7,.001,.001]],()=>1,head,.01,6,7)}
/* long freckled legs */
const legs=[],freck=(x,y,z)=>edge(aN(x*27+11,y*27+2,z*27+8),.74,.04)*(1-edge(y,.62,.08))*.92;
for(const f of[-1,1])for(const s of[-1,1]){const g=new T.Group(),F=f>0;g.position.set(F?.34:-.43,.66,s*.105);arti.add(g);const X=F?.34:-.43,Pn=(x,y,r,q)=>[x-X,y-.66,0,r,q],pt=(x,y,z,k)=>Math.max(freck(x+X+s*3,y+.66,z),F?0:(1-edge(x+wob(x,y,z)*.1,-.03))*edge(y+.66,.5,.05));
  loft(F?[Pn(.32,.82,.05,.03),Pn(.33,.7,.1,.065),Pn(.35,.52,.066,.052),Pn(.345,.33,.045,.041),Pn(.35,.13,.037,.036),Pn(.365,.055,.045,.044),Pn(.42,.036,.036,.047),Pn(.455,.03,.006,.01)]:[Pn(-.42,.86,.06,.03),Pn(-.41,.73,.15,.07),Pn(-.37,.55,.105,.063),Pn(-.435,.38,.052,.042),Pn(-.505,.29,.04,.036),Pn(-.485,.14,.034,.034),Pn(-.465,.055,.043,.043),Pn(-.41,.036,.036,.046),Pn(-.375,.03,.006,.01)],pt,g,.006,110,48);g.scale.set(1.18,1,1.3);legs.push(g)}
/* plume tail, white tip */
const tail=new T.Group();tail.position.set(-.57,.88,0);arti.add(tail);
loft([[.05,-.03,0,.03,.03],[-.05,.04,0,.042,.036],[-.17,.14,0,.082,.048],[-.29,.26,0,.1,.055],[-.39,.38,0,.082,.047],[-.46,.47,0,.045,.03],[-.5,.53,0,.004,.004]],(x,y,z,k)=>1-edge(k+wob(x,y,z)*.16,.84,.03),tail,.035,56,30);
/* red bandana */
{const g=new T.Group();g.scale.setScalar(1.1);g.position.set(.1,.12,0);g.rotation.z=-.85;neck.add(g);const r=mesh(new T.TorusGeometry(.138,.026,14,44),mat('#e01f35',{roughness:.7}),0,0,0,g);r.rotation.x=Math.PI/2;r.scale.set(1.06,.95,1.25);
 const G=new T.PlaneGeometry(.3,.25,24,14),p=G.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=(p.getY(i)+.125)/.25,w=u*(.06+.94*v);p.setXYZ(i,.19-Math.pow(Math.abs(w)*2.6,2)*.5-(1-v)*.012,-.25+v*.25,w)}G.computeVertexNormals();
 const ban=cvT0(256,256,x=>{x.fillStyle='#e01f35';x.fillRect(0,0,256,256);x.fillStyle='#fff';for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.beginPath();x.arc(i*32+16+(j%2)*12,j*32+16,(i+j)%3?3:6,0,7);x.fill()}x.strokeStyle='#5a0a14';x.lineWidth=5;x.strokeRect(8,8,240,240)}),b=mesh(G,mat('#fff',{map:ban,side:T.DoubleSide,roughness:.85}),.135,.045,0,neck);b.rotation.z=.3;b.scale.set(1.15,1.05,1.12)}
function cvT0(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const E=createMoves({arti,legs,neck,head,tail,ears});let trotT=0;const trot=(t,on)=>{E.trot(Math.min(.05,Math.max(0,t-trotT)),t,on);trotT=t};

/* ground: an island in space, a landscape elsewhere */
const groundM=mat('#345',{roughness:1});
const isl=new T.IcosahedronGeometry(9.4,24);{const p=isl.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=Math.atan2(v.z,v.x),w=1+.05*Math.sin(a*3)+.035*Math.sin(a*7+1)+.02*Math.sin(a*13);
  if(v.y>0){v.y*=.004;}else{const k=-v.y/9.4;v.y=-Math.pow(k,1.35)*6.2-.45*Math.abs(Math.sin(v.x*1.3)*Math.cos(v.z*1.5))*k*3;}
  v.x*=w;v.z*=w;p.setXYZ(i,v.x,v.y,v.z)}isl.computeVertexNormals()}
const island=new T.Group();stage.add(island);
{const m=mat('#fff',{roughness:.95});m.onBeforeCompile=s=>{s.uniforms.gc={value:groundM.color};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vy;').replace('#include <begin_vertex>','#include <begin_vertex>\nvy=position.y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vy;uniform vec3 gc;').replace('#include <color_fragment>','diffuseColor.rgb=mix(vec3(.10,.09,.11),gc,smoothstep(-.7,-.12,vy));')};mesh(isl,m,0,-.03,0,island)}
const land=new T.Group();stage.add(land);
{const g=new T.PlaneGeometry(420,420,170,170);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.hypot(x,z),k=T.MathUtils.smoothstep(d,16,95);p.setY(i,k*(4+5*Math.sin(x*.045+1)*Math.cos(z*.05)+3*Math.sin(x*.11+z*.07))-.05)}g.computeVertexNormals();const l=mesh(g,groundM,0,0,0,land);l.castShadow=false}
/* grass */
const gb=new T.PlaneGeometry(.085,.36,1,3);gb.translate(0,.17,0);{const p=gb.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-p.getY(i)/.42))}
const wind={value:0},gM=new T.MeshStandardMaterial({color:'#fff',side:T.DoubleSide,roughness:.9});gM.color=groundM.color;
gM.onBeforeCompile=s=>{s.uniforms.wt=wind;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float wt;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat q=instanceMatrix[3].x*.5+instanceMatrix[3].z*.35;transformed.x+=sin(wt*1.6+q)*position.y*position.y*.5;')};
const grass=(n,r0,r1)=>{const m=new T.InstancedMesh(gb,gM,n),o=new T.Object3D();for(let i=0;i<n;i++){let x,z;do{const a=rnd()*6.283,r=Math.sqrt(rnd()*(r1*r1-r0*r0)+r0*r0);x=Math.cos(a)*r;z=Math.sin(a)*r}while((Math.abs(x)<3.7&&Math.abs(z)<4.6)||(Math.abs(x)<1.5&&z>0)||(x>-4.4&&x<1.5&&z>4.3&&z<9.2)||Math.hypot(x-3.2,z-6.2)<1.35);o.position.set(x,-.03,z);o.rotation.y=rnd()*6.3;o.scale.setScalar(.6+rnd()*.9);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.receiveShadow=true;return m};
island.add(grass(5200,0,8.4));const field=grass(17000,0,34);

/* worlds */
const env={};for(const y in BASE){env[y]=new T.Group();env[y].visible=false;S.add(env[y])}
const glowMat=(c,i=.9,pw=2.6)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,uniforms:{c:{value:C(c)},i:{value:i}},vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:`varying vec3 n,v;uniform vec3 c;uniform float i;void main(){float f=pow(clamp(dot(-n,v),0.,1.),${pw.toFixed(1)});gl_FragColor=vec4(c*i*f*2.,f);}`});
let ringG,rocks=[],eq=[],streaks=[],sun,beams=[];
{ // 27 deep space
  const g=env[27],pl=new T.Group();pl.position.set(-62,30,-150);g.add(pl);
  const pm=new T.ShaderMaterial({uniforms:{t:skyU.t},vertexShader:'varying vec3 n,p;void main(){n=normalize(mat3(modelMatrix)*normal);p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 n,p;uniform float t;void main(){float b=sin(p.y*17.+sin(p.x*4.+p.y*9.+t*.03)*.7+sin(p.z*7.)*.35)*.5+.5;vec3 c=mix(vec3(.01,.16,.24),vec3(.16,.72,.78),b*b);c=mix(c,vec3(.75,1.,.98),smoothstep(.93,1.,b)*.35);float l=smoothstep(-.18,.9,dot(n,normalize(vec3(.75,.45,.55))));gl_FragColor=vec4(c*l*1.05+vec3(0.,.01,.02),1.);}`});
  pl.add(new T.Mesh(new T.SphereGeometry(34,96,64),pm));pl.add(new T.Mesh(new T.SphereGeometry(39,64,48),glowMat('#21ccd6',.6,3)));
  const rg=new T.RingGeometry(43,72,160,1);const rm=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){float r=(length(q)-43.)/29.;float a=(.5+.5*sin(r*70.))*(.55+.45*sin(r*23.+1.));a*=smoothstep(0.,.06,r)*smoothstep(1.,.85,r);gl_FragColor=vec4(vec3(.55,.92,.96),a*.5);}'});
  ringG=new T.Mesh(rg,rm);ringG.rotation.set(-1.22,.28,0);pl.add(ringG);
  for(let i=0;i<46;i++){const o=mesh(new T.DodecahedronGeometry(.18+rnd()*.7,1),mat('#4a5a63'),0,0,0,g);const a=rnd()*6.283,r=12+rnd()*9;o.userData={a,r,y:-8.5+rnd()*5,s:.02+rnd()*.03};o.scale.set(1,.7+rnd()*.5,.8);rocks.push(o)}
}
{ // 26 the forge: moonlit farm
  const g=env[26];g.add(field);const m=new T.Mesh(new T.SphereGeometry(9,48,32),new T.MeshBasicMaterial({color:C('#d9ffe9').multiplyScalar(1.25),fog:false}));m.position.set(-62,52,-170);g.add(m);
  const tk=mat('#2a1c14'),lf=mat('#0f3a24',{roughness:1});for(let i=0;i<46;i++){const a=rnd()*6.283,r=24+rnd()*42,x=Math.cos(a)*r,z=Math.sin(a)*r;if(z>8&&Math.abs(x)<26)continue;const t=new T.Group(),s=1.2+rnd()*1.5;t.position.set(x,T.MathUtils.smoothstep(r,16,95)*6,z);t.scale.setScalar(s);g.add(t);mesh(new T.CylinderGeometry(.12,.2,1.6,9),tk,0,.7,0,t);for(let k=0;k<4;k++)mesh(new T.ConeGeometry(1.25-k*.25,1.5,18),lf,0,1.6+k*.78,0,t)}
  const wd=mat('#6f5238');for(let i=0;i<26;i++){const a=-.5+i/25*(Math.PI+1),x=Math.cos(a)*11.5,z=-Math.sin(a)*10.5;if(Math.abs(x)<2.2&&z>0)continue;const p=mesh(new RoundedBoxGeometry(.16,1.25,.16,2,.04),wd,x,.6,z,g);p.rotation.y=a;for(const y of[.45,.92]){const b=mesh(new T.BoxGeometry(.07,.11,1.75),wd,x,y,z,g);b.rotation.y=-Math.atan2(10.5*Math.cos(a),11.5*Math.sin(a))+Math.PI/2+Math.PI/2}}
}
{ // 25 sunset speed
  const g=env[25];sun=new T.Mesh(new T.CircleGeometry(40,96),new T.ShaderMaterial({transparent:true,fog:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){vec3 c=mix(vec3(1.,.2,.05),vec3(1.15,.62,.16),u.y);gl_FragColor=vec4(c,1.);}'}));sun.position.set(-62,30,-215);g.add(sun);
  const rk=mat('#5b2412',{roughness:1,flatShading:false});for(let i=0;i<20;i++){const a=2.4+rnd()*4.6,r=58+rnd()*80;const hh=14+rnd()*22,rg=new T.CylinderGeometry(4+rnd()*8,8+rnd()*9,hh,64,26),q=rg.attributes.position,ph=rnd()*9;for(let j=0;j<q.count;j++){const X=q.getX(j),Y=q.getY(j),Z=q.getZ(j),A=Math.atan2(Z,X),f=1+.13*Math.sin(A*3+ph)+.08*Math.sin(A*8+ph*2)+.05*Math.sin(A*17)+.09*Math.sin(Y*1.1+ph);q.setXYZ(j,X*f,Y+(Y>hh/2-.1?Math.sin(A*2+ph)*1.6:0),Z*f)}rg.computeVertexNormals();const o=mesh(rg,rk,Math.cos(a)*r,6,Math.sin(a)*r-8,g);o.castShadow=false}
  for(let i=0;i<46;i++){const m=new T.Mesh(new T.CapsuleGeometry(.035+rnd()*.05,4+rnd()*9,4,8),new T.MeshBasicMaterial({color:C(rnd()>.4?'#ffb13d':'#ff5a2a').multiplyScalar(1.7),fog:false}));m.rotation.z=Math.PI/2;m.userData={v:18+rnd()*34};m.position.set(-90+rnd()*180,.4+rnd()*15,-13-rnd()*34);g.add(m);streaks.push(m)}
}
{ // 24 neon arcade
  const g=env[24];const fl=new T.Mesh(new T.PlaneGeometry(420,420).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:skyU.t},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`varying vec3 w;uniform float t;float L(float x,float s){float d=fwidth(x);return 1.-smoothstep(s,s+d*1.6,abs(fract(x-.5)-.5));}void main(){float g=max(L(w.x/3.,.012),L((w.z+t*1.2)/3.,.012));float r=length(w.xz);vec3 c=mix(vec3(1.,.12,.45),vec3(.1,.85,1.),.5+.5*sin(r*.08-t*.7));float p=smoothstep(1.6,0.,abs(mod(r-t*9.,46.)-23.));gl_FragColor=vec4(c*(1.3+p*2.),(g+p*.12)*exp(-r*.018));}`}));fl.position.y=.03;g.add(fl);
  for(let i=0;i<72;i++){const a=i/72*6.283,m=new T.MeshBasicMaterial({color:C('#ff2f7d').lerp(C('#25e2ff'),.5+.5*Math.sin(a*3)).multiplyScalar(1.05)});const b=new T.Mesh(new RoundedBoxGeometry(1.15,1,1.15,3,.12),m);b.position.set(Math.cos(a)*27,0,Math.sin(a)*27);b.rotation.y=-a;b.userData.a=i;if(b.position.z>9||b.position.x<-15)continue;g.add(b);eq.push(b)}
  for(let i=0;i<8;i++){const m=new T.Mesh(new T.CylinderGeometry(3.4,.12,80,32,1,true).translate(0,40,0),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:C(i%2?'#ff2f7d':'#25e2ff')}},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying vec3 n,v;uniform vec3 c;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.5);gl_FragColor=vec4(c,pow(1.-u.y,1.6)*.2*e);}'}));m.scale.set(1,1,1);m.position.set((i-3.5)*7,-1,-20);m.rotation.x=Math.PI*0;g.add(m);beams.push(m)}
}

/* ===== inside the barn ===== */
const inner=new T.Group();inner.visible=false;S.add(inner);
const IW=13.4,IH=4.3,IR=8,Z0=-9.5,Z1=15.5,IL=Z1-Z0,ZM=(Z0+Z1)/2;
const rep=(t,x,y)=>{t.repeat.set(x,y);return t};
const cvT=(w,h,f,x=1,y=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.repeat.set(x,y);return t};
const concrete=cvT(1024,512,x=>{x.fillStyle='#8f8d90';x.fillRect(0,0,1024,512);for(let i=0;i<260;i++){const a=rnd()*1024,b=rnd()*512,r=20+rnd()*110,g=x.createRadialGradient(a,b,0,a,b,r),d=rnd()>.5;g.addColorStop(0,d?'rgba(48,46,54,.17)':'rgba(214,208,202,.13)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)}for(let i=0;i<5000;i++){x.fillStyle=`rgba(${rnd()>.5?'255,255,255':'0,0,0'},.05)`;x.fillRect(rnd()*1024,rnd()*512,1+rnd()*2,1+rnd()*2)}x.strokeStyle='rgba(30,28,34,.35)';for(let i=0;i<5;i++){let a=rnd()*1024,b=rnd()*200;x.beginPath();x.moveTo(a,b);for(let k=0;k<9;k++){a+=(rnd()-.5)*40;b+=rnd()*34;x.lineTo(a,b)}x.stroke()}},4,1);
const sheet=cvT(512,512,x=>{for(let i=0;i<32;i++){const g=x.createLinearGradient(i*16,0,i*16+16,0);g.addColorStop(0,'#77767f');g.addColorStop(.5,'#c6c4cc');g.addColorStop(1,'#77767f');x.fillStyle=g;x.fillRect(i*16,0,16,512)}x.fillStyle='rgba(20,18,26,.5)';x.fillRect(0,0,512,3)},8,3);
const brick=cvT(256,512,x=>{x.fillStyle='#8c8078';x.fillRect(0,0,256,512);for(let r=0;r<16;r++)for(let k=-1;k<3;k++){x.fillStyle=['#9c4630','#a85138','#8a3b2a','#b25c40'][Math.floor(rnd()*4)];x.fillRect(k*128+(r%2?64:0)+3,r*32+3,122,26)}},1,3);
const woodW=mat('#fff',{map:concrete,roughness:.95}),woodF=mat('#4b484f',{map:concrete,roughness:.9}),woodR=mat('#fff',{map:sheet,roughness:.7}),beam=mat('#3a2c2a',{roughness:.75}),oak=mat('#c4935a',{roughness:.8}),iron2=mat('#1c1e26',{roughness:.4,metalness:.5}),cream=mat('#e9e2d6',{roughness:.9}),navy=mat('#1d2c62',{roughness:1}),curt=mat('#e8502c',{roughness:.62,side:T.DoubleSide}),hoodA=mat('#fff',{roughness:1}),hoodB=mat('#fff',{roughness:1}),flagM=['#fff','#fff','#f1ece2'].map(c=>mat(c,{side:T.DoubleSide}));
{const f=mesh(new T.PlaneGeometry(IW,IL),woodF,0,0,ZM,inner);f.rotation.x=-Math.PI/2;f.castShadow=false;
 for(const s of[-1,1]){const w=mesh(new T.PlaneGeometry(IL,IH),woodW,s*IW/2,IH/2,ZM,inner);w.rotation.y=-s*Math.PI/2;w.castShadow=false;
  const len=Math.hypot(IW/2,IR-IH),q=mesh(new T.PlaneGeometry(IL,len),woodR,s*IW/4,(IH+IR)/2,ZM,inner);q.rotation.order='YXZ';q.rotation.y=-s*Math.PI/2;q.rotation.x=Math.atan2(IW/2,IR-IH);q.material.side=T.DoubleSide;q.castShadow=false}
 const b=new T.Shape();b.moveTo(-IW/2,0);b.lineTo(IW/2,0);b.lineTo(IW/2,IH);b.lineTo(0,IR);b.lineTo(-IW/2,IH);const g=new T.ShapeGeometry(b),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/52,u.getY(i)/8);mesh(g,woodW,0,0,Z0,inner).castShadow=false}
/* trusses, like the real barn: dark, thin, crossing */
for(let i=0;i<6;i++){const z=-7.4+i*4,L=Math.hypot(IW/2,IR-IH),a=Math.atan2(IR-IH,IW/2);const bar=(x1,y1,x2,y2,w=.13)=>{const b=mesh(new T.BoxGeometry(Math.hypot(x2-x1,y2-y1),w,w),beam,(x1+x2)/2,(y1+y2)/2,z,inner);b.rotation.z=Math.atan2(y2-y1,x2-x1)};
 for(const s of[-1,1]){const r=mesh(new T.BoxGeometry(L,.24,.2),beam,s*IW/4,(IH+IR)/2-.15,z,inner);r.rotation.z=-s*a;mesh(new T.BoxGeometry(.42,IH,.42),mat('#fff',{map:brick,roughness:.95}),s*(IW/2-.2),IH/2,z,inner);bar(s*6.5,4.3,s*3.2,4.95,.16);bar(s*3.2,4.95,s*3.35,6.05);bar(s*3.2,4.95,0,7.6);bar(s*3.2,4.95,s*1.6,6.9);bar(s*6.5,2.9,s*5.1,4.7)}
 bar(-3.2,4.95,3.2,4.95,.16)}
for(const s of[-1,1])for(const k of[.25,.5,.75])mesh(new T.BoxGeometry(.11,.13,IL),beam,s*IW/2*(1-k),IH+(IR-IH)*k-.1,ZM,inner);
/* bunting */
for(const [s,z] of[[1,.8],[1,4.8],[-1,2.6],[-1,6.6]]){const cv=new T.QuadraticBezierCurve3(new T.Vector3(s*6.3,4.15,z),new T.Vector3(s*5.2,3.1,z+2),new T.Vector3(s*6.3,4.15,z+4)),fs=new T.Shape();fs.moveTo(-.11,0);fs.lineTo(.11,0);fs.lineTo(0,-.3);const fg=new T.ShapeGeometry(fs);mesh(new T.TubeGeometry(cv,20,.008,4),cream,0,0,0,inner);for(let i=1;i<14;i++){const p=cv.getPoint(i/14),f=mesh(fg,flagM[i%3],p.x,p.y,p.z,inner);f.rotation.y=Math.PI/2+(rnd()-.5)*.3}}
inner.traverse(o=>{if(o.isMesh&&o.position.y>4)o.castShadow=false});
/* fairy lights */
const bulbs2=[];for(let i=0;i<5;i++){const z=-7.2+i*4;for(const s of[-1,1]){const cv=new T.QuadraticBezierCurve3(new T.Vector3(s*6.4,4.75,z),new T.Vector3(s*3.2,3.55,z+2),new T.Vector3(0,4.8,z+4));mesh(new T.TubeGeometry(cv,24,.012,5),iron2,0,0,0,inner).castShadow=false;for(let k=1;k<13;k++){const p=cv.getPoint(k/13),m=new T.MeshBasicMaterial(),b=mesh(new T.SphereGeometry(.062,12,10),m,p.x,p.y-.07,p.z,inner);b.castShadow=false;b.userData=C('#fff');bulbs2.push(b)}}}
/* coloured lamps, like the ring fan and the square panel */
const accM=new T.MeshBasicMaterial(),accM2=new T.MeshBasicMaterial();for(const [x,z,sq] of[[-3.1,-3.4,0],[3.1,-3.4,1],[-3.1,4.6,1],[3.1,4.6,0]]){if(sq){mesh(new RoundedBoxGeometry(1.05,.05,1.05,2,.02),accM2,x,4.3,z,inner);mesh(new RoundedBoxGeometry(1.15,.06,1.15,2,.02),iron2,x,4.345,z,inner)}else{const o=mesh(new T.TorusGeometry(.5,.075,14,56),accM,x,4.25,z,inner);o.rotation.x=Math.PI/2;mesh(new T.CylinderGeometry(.42,.42,.1,32),iron2,x,4.3,z,inner)}mesh(new T.CylinderGeometry(.012,.012,.65,5),iron2,x,4.65,z,inner)}
/* curtain and projector screen */
{const g=new T.PlaneGeometry(8.6,5.3,160,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*8)*.09+Math.sin(p.getX(i)*3.1)*.05);g.computeVertexNormals();mesh(g,curt,0,2.75,Z0+.35,inner)}
const pc=document.createElement('canvas');pc.width=1024;pc.height=576;const px2=pc.getContext('2d'),pT=new T.CanvasTexture(pc);pT.colorSpace=T.SRGBColorSpace;
mesh(new RoundedBoxGeometry(6.3,3.6,.08,3,.03),mat('#fff'),0,3.05,Z0+.62,inner);mesh(new T.PlaneGeometry(6.08,3.42),new T.MeshBasicMaterial({map:pT}),0,3.05,Z0+.68,inner).castShadow=false;
const beamL=new T.PointLight('#fff',26,13,1.6);beamL.position.set(0,4.5,Z0+4.6);inner.add(beamL);
{const pr=mesh(new RoundedBoxGeometry(.6,.24,.5,3,.05),cream,0,4.5,.5,inner);const cone=new T.Mesh(new T.CylinderGeometry(.05,2.6,9.2,4,1,true).rotateY(Math.PI/4).rotateX(Math.PI/2).scale(1.1,.62,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying float k;void main(){k=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;void main(){gl_FragColor=vec4(vec3(1.,.95,.85),.018*k*k);}'}));cone.position.set(0,3.8,-4.2);cone.rotation.x=.14;inner.add(cone)}
/* blue carpet down the middle, straight from the real barn */
{const r=mesh(new T.PlaneGeometry(2.3,20),navy,0,.012,4,inner);r.rotation.x=-Math.PI/2;r.castShadow=false;for(const s of[-1,1]){const l=mesh(new T.BoxGeometry(.035,.02,20),accM,s*1.17,.015,4,inner);l.castShadow=false}}
/* players */
const people=[],screens=[];
const scrV='varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',scrF=`varying vec2 u;uniform float t,k;uniform vec3 a;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){vec2 p=u;vec3 c;float m=mod(k,3.);if(m<.5){float y=.56-p.y;vec3 s=mix(vec3(.95,.55,.3),vec3(.15,.3,.6),p.y);if(y>0.){float z=.12/(y+.02);float x=(p.x-.5-sin(t*.7+k)*.12*(1.-y))*z*4.;float road=step(abs(x),1.);c=mix(vec3(.12,.42,.18)*(.8+.25*step(.5,fract(z*2.+t*3.))),vec3(.2),road);c+=road*step(abs(x),.05)*step(.5,fract(z*2.+t*3.))*.8;}else c=s;}
else if(m<1.5){vec2 g=floor(p*vec2(16.,9.));float n=h(g+floor(k));c=mix(vec3(.08,.22,.12),vec3(.18,.36,.16),n);c=mix(c,vec3(.1,.3,.5),step(.82,n));for(int i=0;i<7;i++){float f=float(i);vec2 q=vec2(.5+.4*sin(t*.3*(1.+f*.13)+f*2.+k),.5+.34*cos(t*.24+f*1.7));float d=length((p-q)*vec2(1.7,1.));c=mix(c,i<4?a:vec3(1.,.3,.25),smoothstep(.035,.025,d));}}
else{float v=p.y+.05*sin(t*1.3+k);c=mix(vec3(.16,.14,.2),vec3(.34,.27,.3),smoothstep(.3,.7,v));vec2 q=abs(p-.5);c=mix(c,vec3(.5,.42,.36),step(q.x*.7+.1,abs(v-.5)*.8+.12)*.4);c+=vec3(1.,.7,.2)*smoothstep(.07,0.,length((p-vec2(.62,.32))*vec2(1.6,1.)))*step(.75,fract(t*1.7+k*.3));float cr=step(length(q*vec2(1.7,1.)),.04)*step(min(q.x*1.7,q.y),.006);c+=cr;}
c=mix(c,a,step(p.y,.05)*step(p.x,.3+.4*h(vec2(k))));gl_FragColor=vec4(c*1.25,1.);}`;
const accU={value:C('#21ccd6')};
const skins=['#f0c6a4','#e3ad86','#f5d5ba','#c98d63','#eec19c'],hoods=['#2f6f8f','#c8553d','#e0a33a','#4f7d4a','#7a4f86','#34495e','#d98f7a','#3f8f86'],hairs=['#3a2618','#7a4d24','#17130f','#b98a4a','#58341d'];
function person(x,z,i,p=inner,sit=true){const g=new T.Group();g.position.set(x,sit?0:.45,z);p.add(g);const hood=i%3?(i%3>1?hoodB:hoodA):mat(hoods[i%8],{roughness:1}),skin=mat(skins[i%5],{roughness:.8}),hair=mat(hairs[(i*3)%5],{roughness:1});
  const torso=mesh(new T.CapsuleGeometry(.27,.42,10,24),hood,0,.98,0,g);torso.scale.z=.8;const hd=new T.Group();hd.position.set(0,1.62,0);g.add(hd);mesh(new T.SphereGeometry(.225,28,22),skin,0,0,0,hd);
  const hr=mesh(new T.SphereGeometry(.245,28,20,0,6.3,0,i%3?1.75:1.45),hair,0,.025,.03,hd);hr.rotation.x=.3;if(i%4===2){const bun=mesh(new T.SphereGeometry(.11,16,12),hair,0,.2,.2,hd)}
  mesh(new T.TorusGeometry(.255,.028,10,28,Math.PI),iron2,0,.02,0,hd);for(const s of[-1,1]){const c=mesh(new T.CylinderGeometry(.085,.085,.07,20),iron2,s*.25,0,0,hd);c.rotation.z=Math.PI/2;const l=mesh(new T.TorusGeometry(.06,.012,8,20),accM,s*.29,0,0,hd);l.rotation.y=Math.PI/2;l.castShadow=false}
  const arms=[];for(const s of[-1,1]){const a=new T.Group();a.position.set(s*.29,1.22,0);g.add(a);const m=mesh(new T.CapsuleGeometry(.085,.42,8,16),hood,0,-.12,-.2,a);m.rotation.x=1.05;mesh(new T.SphereGeometry(.08,14,12),skin,0,-.25,-.45,a);arms.push(a)}
  if(sit){const cm=mat(i%2?'#2b2d33':'#5a3b2a');mesh(new RoundedBoxGeometry(.62,.1,.58,3,.04),cm,0,.55,.02,g);mesh(new RoundedBoxGeometry(.58,.72,.1,4,.05),cm,0,1,.34,g);mesh(new T.CylinderGeometry(.04,.04,.5,10),iron2,0,.28,0,g);mesh(new T.CylinderGeometry(.28,.3,.05,20),iron2,0,.03,0,g)}else for(const s of[-1,1])mesh(new T.CapsuleGeometry(.1,.5,8,14),mat('#2c3748'),s*.13,.0,0,g);
  people.push({hd,arms,i,sit});return g}
let n2=0;for(const z of[2.3,-1.4,-5])for(const s of[-1,1]){const X=s*2.75;
  for(const q of[-1.3,0,1.3])for(let k=0;k<4;k++){mesh(new T.BoxGeometry(.42,.1,1),oak,X+q,.13+k*.23,z,inner);if(k<3)for(const w of[-.4,.4])mesh(new T.BoxGeometry(.42,.13,.13),oak,X+q,.245+k*.23,z+w,inner)}
  mesh(new RoundedBoxGeometry(3.1,.07,1.1,3,.03),navy,X,.93,z,inner);mesh(new T.PlaneGeometry(3.1,.3),navy,X,.78,z+.552,inner);
  for(const y of[1.12,1.3])mesh(new T.BoxGeometry(3.1,.11,.045),oak,X,y,z-.55,inner);for(const q of[-1.45,0,1.45])mesh(new T.BoxGeometry(.14,.5,.09),oak,X+q,1.13,z-.51,inner);
  const st=mesh(new T.BoxGeometry(3.05,.025,.025),s>0?accM2:accM,X,.7,z+.56,inner);st.castShadow=false;
  for(const q of[-.8,.72]){const x=X+q,i=n2++;const mo=new T.Group();mo.position.set(x,1.52,z-.22);inner.add(mo);mesh(new RoundedBoxGeometry(1.02,.6,.06,3,.03),iron2,0,0,0,mo);mesh(new T.BoxGeometry(.08,.34,.06),iron2,0,-.4,-.03,mo);const m=new T.ShaderMaterial({uniforms:{t:skyU.t,k:{value:i},a:accU},vertexShader:scrV,fragmentShader:scrF});mesh(new T.PlaneGeometry(.95,.53),m,0,0,.035,mo).castShadow=false;
   mesh(new RoundedBoxGeometry(.52,.03,.17,2,.01),iron2,x,.99,z+.24,inner);const g=mesh(new T.PlaneGeometry(.46,.11),i%2?accM:accM2,x,1.008,z+.24,inner);g.rotation.x=-Math.PI/2;g.castShadow=false;mesh(new RoundedBoxGeometry(.09,.04,.13,3,.02),iron2,x+.37,.995,z+.24,inner);
   mesh(new RoundedBoxGeometry(.2,.5,.46,3,.02),iron2,x+.68*(q>0?1:-1)*.98,1.21,z-.1,inner);for(const e of[-.07,.07]){const l=mesh(new T.BoxGeometry(.018,.42,.012),i%2?accM2:accM,x+.68*(q>0?1:-1)*.98+e,1.21,z+.135,inner);l.castShadow=false}
   mesh(new T.CylinderGeometry(.055,.045,.17,16),mat(i%2?'#f1ece2':'#2f7a4f'),x-.36,1.05,z+.3,inner);person(x,z+1.08,i)}}
/* the red scarf over a chair */
{const t=cvT(1024,160,x=>{x.fillStyle='#c81f2d';x.fillRect(0,0,1024,160);x.fillStyle='#15382b';x.fillRect(0,0,120,160);x.fillRect(904,0,120,160);x.fillStyle='#fff';x.font='800 84px "Barlow Condensed",sans-serif';x.textAlign='center';x.fillText('Europa kleurt rood',512,108)});const g=new T.PlaneGeometry(1.15,.24,24,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.pow(Math.abs(p.getX(i))*1.4,3)*.25);g.computeVertexNormals();mesh(g,mat('#fff',{map:t,side:T.DoubleSide,roughness:1}),-1.95-.08,1.25,2.3+1.08+.4,inner)}
/* arcade cabinet: the edition's game */
const joy=new T.Group(),arc=new T.Group();arc.position.set(-5.35,0,3.3);arc.rotation.y=.62;inner.add(arc);
{const sh=new T.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(.55,1.05);sh.lineTo(.28,1.25);sh.lineTo(.12,2.02);sh.lineTo(.46,2.2);sh.lineTo(.46,2.6);sh.lineTo(-.5,2.6);const side=mat('#20232b',{roughness:.4});for(const x of[-.56,.5]){const g=new T.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:true,bevelSize:.02,bevelThickness:.01});g.rotateY(-Math.PI/2);mesh(g,side,x+.06,0,0,arc)}
 mesh(new T.BoxGeometry(1,2.5,.1),side,0,1.25,-.42,arc);mesh(new T.BoxGeometry(1,1,.9),mat('#2d3340'),0,.52,.02,arc);const scr2=mesh(new T.PlaneGeometry(.94,.8),new T.ShaderMaterial({uniforms:{t:skyU.t,k:{value:4},a:accU},vertexShader:scrV,fragmentShader:scrF}),0,1.64,.2,arc);scr2.rotation.x=-.2;scr2.castShadow=false;
 mesh(new RoundedBoxGeometry(1,.34,.06,3,.02),accM,0,2.4,.45,arc).castShadow=false;const pan=mesh(new T.BoxGeometry(1,.06,.42),side,0,1.13,.38,arc);pan.rotation.x=.5;joy.position.set(-.25,1.16,.4);arc.add(joy);mesh(new T.CylinderGeometry(.02,.02,.2,8),iron2,0,.1,0,joy);mesh(new T.SphereGeometry(.06,14,12),new T.MeshBasicMaterial({color:'#ff4d5e'}),0,.21,0,joy);for(let i=0;i<3;i++)mesh(new T.CylinderGeometry(.04,.04,.05,14),new T.MeshBasicMaterial({color:['#ffd166','#5de0a0','#5cc4ff'][i]}),.08+i*.13,1.17,.36,arc)}
const arcL=new T.PointLight('#fff',7,5,1.8);arcL.position.set(-4.3,2.5,4.7);inner.add(arcL);
/* photo wall */
const photoG=[],noteG=[],ph=Array.from({length:10},()=>new T.MeshBasicMaterial({color:'#4a4550'})),phT={},phL=new T.TextureLoader();
/* the wall shows the edition's own photos; empty paper when there are none */
function hang(y){const list=WORLDS[y].ed.photos||[];ph.forEach((m,i)=>{const src=list.length?list[i%list.length]:null;m.map=src?(phT[src]??=load(src)):null;m.color.set(src?'#c9bfb2':'#4a4550');m.needsUpdate=true})}
function load(src){const t=phL.load(src,q=>{const a=q.image.width/q.image.height,b=1.25;a>b?(q.repeat.set(b/a,1),q.offset.set((1-b/a)/2,0)):(q.repeat.set(1,a/b),q.offset.set(0,(1-a/b)/2));R.initTexture(q)});t.colorSpace=T.SRGBColorSpace;return t}
{ for(let r=0;r<2;r++){mesh(new T.BoxGeometry(.015,.015,6.2),cream,-IW/2+.34,3.72-r*1.32,-3,inner);for(let i=0;i<5;i++){const g=new T.Group();photoG.push(g);g.position.set(-IW/2+.37,3.14-r*1.32+(i%2)*.05,-.6-i*1.2);g.rotation.y=Math.PI/2;g.rotation.z=(rnd()-.5)*.14;inner.add(g);mesh(new T.BoxGeometry(1.04,.98,.02),mat('#fbf6ea'),0,0,0,g);mesh(new T.PlaneGeometry(.92,.72),ph[i+r*5],0,.07,.016,g).castShadow=false;mesh(new T.BoxGeometry(.05,.13,.05),oak,0,.52,.02,g)}}}
/* bar with pizza */
const bar=new T.Group();bar.position.set(5.25,0,3.1);bar.rotation.y=-.5;inner.add(bar);
mesh(new RoundedBoxGeometry(2.5,1.08,.75,3,.03),mat('#fff',{map:rep(planks('#8b5630'),1.4,.8)}),0,.54,0,bar);mesh(new RoundedBoxGeometry(2.7,.09,.95,3,.03),oak,0,1.12,0,bar);
for(let i=0;i<4;i++){const b=mesh(new RoundedBoxGeometry(.68,.075,.68,2,.01),mat('#e5cda4'),.75,1.21+i*.08,0,bar);b.rotation.y=(rnd()-.5)*.3}
const wedge=new T.Group();bar.add(wedge);{const A=5.03,W=.8,pie=(r,r2,h,c,y)=>{mesh(new T.CylinderGeometry(r,r2,h,40,1,false,A+W,Math.PI*2-W),mat(c),-.1,y,.1,bar);mesh(new T.CylinderGeometry(r,r2,h,10,1,false,A,W),mat(c),-.1,y,.1,wedge)};mesh(new T.CylinderGeometry(.39,.39,.012,40),mat('#e5cda4'),-.1,1.171,.1,bar);pie(.36,.34,.05,'#c98a45',1.2);pie(.31,.31,.055,'#f2b63d',1.21);for(let i=0;i<9;i++){const x=Math.cos(i*2.4)*.085*Math.sqrt(i),z=Math.sin(i*2.4)*.085*Math.sqrt(i),q=(Math.atan2(x,z)+Math.PI*2)%(Math.PI*2);mesh(new T.CylinderGeometry(.045,.045,.07,14),mat('#b93224'),-.1+x,1.215,.1+z,i&&q>A&&q<A+W?wedge:bar)}}
for(let i=0;i<5;i++){mesh(new T.CylinderGeometry(.055,.055,.24,14),mat('#5b3414',{roughness:.2}),-.75-i%2*.14,1.29,-.25+i*.12,bar);mesh(new T.CylinderGeometry(.022,.045,.13,12),mat('#5b3414',{roughness:.2}),-.75-i%2*.14,1.47,-.25+i*.12,bar)}
{const g=person(5.75,1.75,12,inner,false),h=people[people.length-1].hd;g.rotation.y=2.7;for(const s of[-1,1])mesh(new T.SphereGeometry(.028,12,10),iron2,s*.08,.0,-.212,h);const m=mesh(new T.TorusGeometry(.07,.013,8,20,Math.PI),mat('#7a2f24'),0,-.06,-.205,h);m.rotation.z=Math.PI;mesh(new RoundedBoxGeometry(.42,.6,.05,3,.02),cream,0,.86,-.225,g)}
/* the trophy cabinet: one lit shelf per edition */
const kast=new T.Group();kast.position.set(IW/2-.28,0,-1.4);kast.rotation.y=-Math.PI/2;inner.add(kast);const kGlow={};
mesh(new T.BoxGeometry(3.5,2.86,.05),mat('#11131f',{roughness:.6}),0,2.76,-.2,kast);for(const x of[-1.75,1.75])mesh(new T.BoxGeometry(.08,2.9,.44),iron2,x,2.76,0,kast);for(const y of[1.33,4.19])mesh(new T.BoxGeometry(3.58,.07,.46),iron2,0,y,0,kast);
const metal=(c,e)=>mat(c,{roughness:.22,metalness:.65,emissive:e,emissiveIntensity:.55}),gold=metal('#f5bd3d','#7a4a08'),silver=metal('#d5dbe6','#3f4757'),bronze=metal('#cf8148','#5a2a0c'),ghost=new T.MeshBasicMaterial({color:'#8fdfe8',transparent:true,opacity:.2,depthWrite:false});
const cupG=new T.LatheGeometry([[0,0],[.1,0],[.1,.02],[.03,.05],[.022,.12],[.05,.15],[.115,.2],[.14,.28],[.145,.36],[.13,.36],[.1,.22],[0,.17]].map(p=>new T.Vector2(...p)),36),starS=new T.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.065:.155;starS[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
const starG=new T.ExtrudeGeometry(starS,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),glassS=new T.Shape();glassS.moveTo(-.11,0);glassS.lineTo(.11,0);glassS.bezierCurveTo(.15,.16,.1,.28,.13,.38);glassS.bezierCurveTo(.02,.42,-.08,.36,-.13,.3);glassS.bezierCurveTo(-.09,.2,-.14,.1,-.11,0);const glassG=new T.ExtrudeGeometry(glassS,{depth:.04,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:3});
function trophy(kind,m,ac,x,y){const g=new T.Group();g.position.set(x,y,.02);kast.add(g);const gh=m===ghost;mesh(new RoundedBoxGeometry(.27,.09,.24,3,.012),gh?ghost:mat('#1b1c26',{roughness:.4}),0,.045,0,g);if(!gh)mesh(new T.BoxGeometry(.19,.035,.01),new T.MeshBasicMaterial({color:ac}),0,.045,.124,g).castShadow=false;
  if(kind===0){mesh(cupG,m,0,.09,0,g);for(const s of[-1,1]){const h=mesh(new T.TorusGeometry(.062,.012,10,26),m,s*.155,.36,0,g);h.scale.y=1.15}}else if(kind===1){mesh(new T.CylinderGeometry(.018,.03,.11,14),m,0,.14,0,g);mesh(starG,m,0,.33,-.018,g)}else mesh(glassG,gh?ghost:mat('#bfeaff',{roughness:.08,metalness:.1,transparent:true,opacity:.72,emissive:ac,emissiveIntensity:.35}),0,.09,-.02,g);
  if(gh)g.traverse(o=>o.castShadow=false);return g}
const KIND={cup:0,star:1,glass:2},TIER={gold,silver,bronze},empty=[[0,ghost],[1,ghost],[2,ghost],[0,ghost]],shelves=[...editions].sort((a,b)=>b.year-a.year).slice(0,4),spins=[];
shelves.forEach((e,r)=>{const y=e.key;const Y=3.55-r*.7,ac=WORLDS[y].accent;mesh(new T.BoxGeometry(3.42,.045,.42),mat('#2a2d3e',{roughness:.35}),0,Y-.022,0,kast);const m=new T.MeshBasicMaterial({color:ac});mesh(new T.BoxGeometry(3.42,.022,.02),m,0,Y-.02,.215,kast).castShadow=false;kGlow[y]=m;
  const wash=new T.Mesh(new T.PlaneGeometry(3.4,.62),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:C(ac)},i:{value:.55}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float i;void main(){gl_FragColor=vec4(c,i*pow(1.-u.y,1.6)*.6);}'}));wash.position.set(0,Y+.31,-.165);kast.add(wash);m.userData.w=wash.material.uniforms.i;
  const lab=cvT(256,96,x=>{x.fillStyle='#0b0d1a';x.fillRect(0,0,256,96);x.strokeStyle=ac;x.lineWidth=6;x.strokeRect(3,3,250,90);x.fillStyle=ac;x.font='900 48px sans-serif';x.textAlign='center';x.fillText(e.name,128,65,236)});mesh(new T.PlaneGeometry(.72,.27),new T.MeshBasicMaterial({map:lab}),-1.32,Y+.2,.06,kast).castShadow=false;
  (e.shelf.length?e.shelf.map(([k,m])=>[KIND[k]??0,TIER[m]??gold]):empty).forEach(([k,mm],i)=>spins.push(trophy(k,mm,ac,-.62+i*.68,Y)))});
/* scoreboard on the back wall */
const sbC=document.createElement('canvas');sbC.width=640;sbC.height=480;const sbT=new T.CanvasTexture(sbC);sbT.colorSpace=T.SRGBColorSpace;mesh(new RoundedBoxGeometry(2.1,1.6,.09,3,.03),iron2,5.25,2.85,Z0+.22,inner);mesh(new T.PlaneGeometry(1.98,1.48),new T.MeshBasicMaterial({map:sbT}),5.25,2.85,Z0+.275,inner).castShadow=false;
function drawBoard(y){const x=sbC.getContext('2d'),a=WORLDS[y].accent,b=WORLDS[y].ed.board,f='Figtree,sans-serif';x.textAlign='left';x.fillStyle='#0b0d1a';x.fillRect(0,0,640,480);x.fillStyle=a;x.fillRect(0,0,640,104);x.fillStyle='#0b0d1a';x.font='900 56px '+f;x.fillText(b?b.title:'Ranglijst',34,72,572);
  for(let i=0;i<4;i++){const Y=172+i*84,row=b&&b.rows[i];x.fillStyle=i?'#c9cdec':a;x.font='900 52px '+f;x.fillText(row?row.place:i+1,38,Y);if(row){x.font='700 42px '+f;x.fillText(row.name,110,Y-3,340);x.textAlign='right';x.fillText(row.score,606,Y-3,140);x.textAlign='left'}else{x.fillStyle='#1c2038';x.fillRect(110,Y-34,480,32)}}sbT.needsUpdate=true}
/* notice board */
{const g=new T.Group();g.position.set(IW/2-.1,2.7,-6.3);g.rotation.y=-Math.PI/2;inner.add(g);mesh(new RoundedBoxGeometry(2.4,1.7,.08,2,.03),oak,0,0,0,g);mesh(new T.PlaneGeometry(2.2,1.5),mat('#c59460',{roughness:1}),0,0,.05,g);for(let i=0;i<7;i++){const n=mesh(new T.PlaneGeometry(.46,.5),mat(['#fff3b8','#ffd0c9','#cfeadf','#fbf6ea'][i%4],{side:T.DoubleSide}),-.75+(i%4)*.5,.33-Math.floor(i/4)*.66,.07,g);n.rotation.z=(rnd()-.5)*.2;noteG.push(n);mesh(new T.SphereGeometry(.03,10,8),mat('#d6413b'),n.position.x,n.position.y+.2,.09,g)}}
/* banners of the edition you are in */
const bc=document.createElement('canvas');bc.width=256;bc.height=640;const bT=new T.CanvasTexture(bc);bT.colorSpace=T.SRGBColorSpace;
for(const x of[-5.3]){const s=new T.Shape();s.moveTo(-.55,-1.35);s.lineTo(0,-1.02);s.lineTo(.55,-1.35);s.lineTo(.55,1.35);s.lineTo(-.55,1.35);const g=new T.ShapeGeometry(s),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(u.getX(i)+.55)/1.1,(u.getY(i)+1.35)/2.7);mesh(g,mat('#fff',{map:bT,roughness:1,emissive:'#fff',emissiveMap:bT,emissiveIntensity:.3}),x,2.95,Z0+.2,inner);mesh(new T.CylinderGeometry(.035,.035,1.3,10),beam,x,4.32,Z0+.22,inner).rotation.z=Math.PI/2}
/* fridge, crates */
mesh(new RoundedBoxGeometry(.85,1.25,.75,4,.05),mat('#dfe3ea',{roughness:.4}),4.15,.63,-.55+.9+.55,inner).visible=false;
{const f=new T.Group();f.position.set(6,0,4.85);f.rotation.y=-1.1;inner.add(f);mesh(new RoundedBoxGeometry(.9,1.7,.8,4,.05),mat('#e6e9f0',{roughness:.35}),0,.86,0,f);mesh(new T.BoxGeometry(.04,.5,.05),iron2,-.33,1.1,.42,f);for(let k=0;k<4;k++){mesh(new RoundedBoxGeometry(.62,.36,.46,3,.03),mat('#1c5a3c',{roughness:.6}),-.95,.19+k*.38,.05,f);if(k===3)for(let i=0;i<8;i++)mesh(new T.CylinderGeometry(.045,.05,.18,10),mat('#2d6e3e',{roughness:.2}),-1.15+(i%4)*.13,1.55,-.05+Math.floor(i/4)*.17,f)}}
/* wood stove */
{const g=new T.Group();g.position.set(-6.05,0,-7.5);g.rotation.y=.7;inner.add(g);mesh(new RoundedBoxGeometry(1.1,1,.8,4,.08),iron2,0,.75,0,g);const w=mesh(new RoundedBoxGeometry(.72,.5,.03,3,.02),new T.MeshBasicMaterial({color:C('#ff8a30').multiplyScalar(1.5)}),0,.78,.41,g);w.castShadow=false;mesh(new T.CylinderGeometry(.12,.12,4.4,18),iron2,0,3.4,0,g);for(const x of[-.4,.4])mesh(new T.BoxGeometry(.09,.28,.09),iron2,x,.14,.2,g)}
const stoveL=new T.PointLight('#ff7a2e',12,7,1.8);stoveL.position.set(-4.7,1.1,-6.4);inner.add(stoveL);
for(const [x,z] of[[0,6.5],[0,-1.8]]){const l=new T.PointLight('#ffb870',34,15,1.55);l.position.set(x,4.1,z);inner.add(l)}
/* the blue steel windows */
{const fr=mat('#243a8c',{roughness:.5});const paneM=new T.MeshBasicMaterial();for(const s of[-1,1]){const g=new T.Group();g.position.set(s*(IW/2-.05),2.35,6.6);g.rotation.y=-s*Math.PI/2;inner.add(g);for(let a=0;a<3;a++)for(let b=0;b<3;b++){const p=mesh(new T.PlaneGeometry(.92,1.02),paneM,(a-1)*1,(b-1)*1.1,0,g);p.castShadow=false}for(let a=0;a<4;a++)mesh(new T.BoxGeometry(.08,3.4,.08),fr,(a-1.5)*1,0,.03,g);for(let b=0;b<4;b++)mesh(new T.BoxGeometry(3.1,.08,.08),fr,0,(b-1.5)*1.1,.03,g)}var winM=paneM}
const duo=[];for(const [x,z] of[[-4.2,1],[4.2,-4.2]]){const l=new T.PointLight('#fff',x<0?19:14,11,1.5);l.position.set(x,3.5,z);inner.add(l);duo.push(l)}

/* the edition's world as a picture, without letters: for the projector and the banner */
function picture(x,w,h,W2){const a=W2.accent,b=W2.acc2,n=W2.scene,r=k=>{const v=Math.sin(k*91.7)*43758.5;return v-Math.floor(v)},g=x.createLinearGradient(0,0,0,h),m=Math.min(w,h);
  g.addColorStop(0,W2.top);g.addColorStop(.6,W2.mid);g.addColorStop(1,W2.low);x.globalAlpha=1;x.fillStyle=g;x.fillRect(0,0,w,h);
  const stars=(q,y1)=>{x.fillStyle='#fff';for(let i=0;i<q;i++){x.globalAlpha=.3+r(i+5)*.7;x.beginPath();x.arc(r(i)*w,r(i+300)*h*y1,m*(.0015+r(i+600)*.003),0,7);x.fill()}x.globalAlpha=1};
  const cx=w*.6,cy=h*.46;
  if(n===26){stars(70,.6);for(let k=0;k<3;k++){const q=x.createLinearGradient(0,h*(.1+k*.1),0,h*(.5+k*.08));q.addColorStop(0,'#0000');q.addColorStop(.6,k%2?b:a);q.addColorStop(1,'#0000');x.globalAlpha=.42;x.fillStyle=q;x.beginPath();x.moveTo(0,h*.1);for(let i=0;i<=24;i++)x.lineTo(i/24*w,h*(.1+k*.1+.06*Math.sin(i*.5+k*2)));for(let i=24;i>=0;i--)x.lineTo(i/24*w,h*(.5+k*.08+.05*Math.sin(i*.42+k)));x.fill()}x.globalAlpha=1;x.fillStyle='#eafff2';x.beginPath();x.arc(cx,h*.27,m*.1,0,7);x.fill();for(let l=0;l<2;l++){x.fillStyle=l?'#04140c':'#0c3321';const s=m*(l?.3:.2);for(let i=-1;i<w/(s*.42)+1;i++){const X=i*s*.42+r(i+l*40)*s*.2,H=s*(1+r(i+l*70)*.6),Y=h*(l?1.02:.9);for(let k=0;k<3;k++){x.beginPath();x.moveTo(X,Y-H+k*H*.22);x.lineTo(X-s*(.16+k*.07),Y-H*.55+k*H*.24);x.lineTo(X+s*(.16+k*.07),Y-H*.55+k*H*.24);x.fill()}}x.fillRect(0,h*(l?.94:.82),w,h)}}
  else if(n===25){const R2=m*.32,q=x.createLinearGradient(0,cy-R2,0,cy+R2);q.addColorStop(0,'#ffe08a');q.addColorStop(1,b);x.fillStyle=q;x.beginPath();x.arc(cx,h*.5,R2,0,7);x.fill();x.fillStyle=W2.mid;for(let i=0;i<5;i++)x.fillRect(0,h*.52+i*m*.055,w,m*(.006+i*.005));x.fillStyle='#2a0d14';x.fillRect(0,h*.72,w,h);x.fillStyle='#4a1a1c';for(let i=0;i<5;i++){const X=w*(i*.27-.08);x.fillRect(X,h*(.6+r(i)*.06),w*.15,h*.2)}x.fillStyle='#17090f';x.beginPath();x.moveTo(cx-m*.03,h*.72);x.lineTo(cx+m*.03,h*.72);x.lineTo(cx+w*.42,h);x.lineTo(cx-w*.42,h);x.fill();x.fillStyle=a;for(let i=0;i<5;i++){const t=(i+.4)/5,u=t*t;x.fillRect(cx-m*.012*(u*3+.2),h*(.72+.28*u),m*.024*(u*3+.2),h*.05*(u+.15))}}
  else if(n===24){stars(40,.4);const c=Math.round(w/(m*.075));for(let i=0;i<c;i++){const H=h*(.12+.42*Math.abs(Math.sin(i*.55)*Math.cos(i*.23+1))),q=x.createLinearGradient(0,h*.72-H,0,h*.72);q.addColorStop(0,b);q.addColorStop(1,a);x.fillStyle=q;x.fillRect(i*w/c+w/c*.16,h*.72-H,w/c*.68,H)}x.fillStyle='#0a0418';x.fillRect(0,h*.73,w,h);x.strokeStyle=a;x.lineWidth=m*.006;for(let i=0;i<8;i++){const Y=h*(.73+.27*(i/7)**2);x.beginPath();x.moveTo(0,Y);x.lineTo(w,Y);x.stroke()}for(let i=-9;i<10;i++){x.beginPath();x.moveTo(w/2+i*w*.05,h*.73);x.lineTo(w/2+i*w*.22,h);x.stroke()}}
  else{stars(130,1);const R2=m*.25,ring=(s,e)=>{for(let i=0;i<5;i++){x.strokeStyle=i%2?b:a;x.globalAlpha=.85-i*.12;x.lineWidth=m*.013;x.beginPath();x.ellipse(cx,cy,R2*(1.45+i*.13),R2*(.4+i*.04),-.35,s,e);x.stroke()}x.globalAlpha=1};ring(Math.PI,Math.PI*2);x.save();x.beginPath();x.arc(cx,cy,R2,0,7);x.clip();const q=x.createLinearGradient(cx+R2,cy-R2,cx-R2,cy+R2);q.addColorStop(0,'#e8ffff');q.addColorStop(.25,a);q.addColorStop(1,'#06202f');x.fillStyle=q;x.fillRect(cx-R2,cy-R2,R2*2,R2*2);x.globalAlpha=.22;x.fillStyle='#fff';for(let i=0;i<5;i++){x.beginPath();x.ellipse(cx,cy-R2*.7+i*R2*.36,R2*1.1,R2*.07,-.35,0,7);x.fill()}x.restore();x.globalAlpha=1;ring(0,Math.PI);x.fillStyle=b;x.beginPath();x.arc(cx-m*.42,cy-m*.26,m*.045,0,7);x.fill()}}

/* decoration that hangs in the barn, a set for each world */
const decor={};for(const n in BASE){decor[n]=new T.Group();decor[n].visible=false;inner.add(decor[n])}
const turn=[];
for(let i=0;i<6;i++)mesh(new T.BoxGeometry(6.3,.035,.035),i%2?accM2:accM,0,4.86,-7.4+i*4+.08,inner).castShadow=false;
mesh(new T.BoxGeometry(.05,.05,IL),accM2,-IW/2+.05,IH-.06,ZM,inner).castShadow=false;mesh(new T.BoxGeometry(.05,.05,IL),accM,IW/2-.05,IH-.06,ZM,inner).castShadow=false;
const hung=(n,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);decor[n].add(g);mesh(new T.CylinderGeometry(.008,.008,2.2,5),iron2,0,1.1,0,g).castShadow=false;return g},ownA=(k=.4)=>{const m=mat('#fff',{roughness:.5,emissiveIntensity:k});own.push([m,'accent']);return m},ownB=(k=.4)=>{const m=mat('#fff',{roughness:.5,emissiveIntensity:k});own.push([m,'acc2']);return m},own=[];
{ // 27 planets under the roof
  const band=cvT(128,256,x=>{for(let i=0;i<256;i+=4){x.fillStyle=`hsl(0 0% ${62+30*Math.sin(i*.11)+8*Math.sin(i*.37)}%)`;x.fillRect(0,i,128,4)}});
  for(const [x,y,z,r,k,o] of[[-2.3,4.9,1.5,.5,0,1],[2.4,5.15,-1.2,.62,1,1],[-1.7,5.3,-5,.42,1,0],[3.3,4.75,4.4,.34,0,0],[.7,5.6,3.2,.26,1,1]]){const g=hung(27,x,y,z),m=k?ownB(.3):ownA(.3);m.map=band;const p=mesh(new T.SphereGeometry(r,40,28),m,0,0,0,g);p.rotation.z=.3;turn.push(p);if(o)for(let i=0;i<3;i++){const q=mesh(new T.TorusGeometry(r*(1.5+i*.17),.018,8,72),i%2?accM2:accM,0,0,0,g);q.rotation.set(1.25,.3,0);q.scale.z=.4;q.castShadow=false}}
  const a=[];for(let i=0;i<420;i++){const v=k=>{const q=Math.sin((i+1)*k)*43758.5;return q-Math.floor(q)},x=(v(12.9)-.5)*2;a.push(x*IW/2*.96,IH+(IR-IH)*(1-Math.abs(x))-.12,Z0+v(78.2)*IL)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));decor[27].add(new T.Points(g,new T.PointsMaterial({color:'#dffcff',size:.05})))}
{ // 26 pine garlands and little trees
  const lf=mat('#1d6b3f',{roughness:1}),lf2=mat('#2f8a4f',{roughness:1}),pot=mat('#8a4b2c'),leaf=new T.ConeGeometry(.09,.3,6);
  for(let i=0;i<5;i++)for(const s of[-1,1])for(let k=0;k<26;k++){const f=k/25,m=mesh(leaf,k%2?lf:lf2,s*3.1*f,4.78-Math.sin(f*Math.PI)*.22,-3.4+i*4,decor[26]);m.rotation.set(k*1.3,k*2.1,2+k*.9);m.castShadow=false}
  for(const [x,z,s] of[[-6,1.2,1],[6.1,1,.9],[-6.1,9.4,1.15],[6.1,9.6,1.1],[-2.6,-8.1,.9],[2.6,-8.1,.9]]){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);decor[26].add(g);mesh(new T.CylinderGeometry(.26,.2,.42,18),pot,0,.21,0,g);for(let k=0;k<4;k++)mesh(new T.ConeGeometry(.55-k*.11,.62,16),k%2?lf:lf2,0,.72+k*.33,0,g);const st=mesh(new T.SphereGeometry(.07,12,10),accM2,0,2.12,0,g);st.castShadow=false}
  for(const [x,y,z] of[[-2.2,4.5,2.5],[2.2,4.4,-1.5],[-1.8,4.6,-5.5]]){const g=hung(26,x,y,z);mesh(new RoundedBoxGeometry(.26,.38,.26,3,.05),accM2,0,0,0,g).castShadow=false;for(const q of[-.22,.22])mesh(new RoundedBoxGeometry(.34,.06,.34,2,.02),iron2,0,q,0,g)}}
{ // 25 racing: chequered flags and tyres
  const ch=cvT(256,160,x=>{for(let i=0;i<8;i++)for(let j=0;j<5;j++){x.fillStyle=(i+j)%2?'#111':'#f6efe4';x.fillRect(i*32,j*32,32,32)}}),fm=mat('#fff',{map:ch,side:T.DoubleSide,roughness:1}),ty=mat('#17171b',{roughness:.9});
  for(const [x,z,r] of[[-2.6,1.6,.1],[2.6,1.6,-.1],[-2.6,-2.4,.1],[2.6,-2.4,-.1],[-2.6,-6.4,.1],[2.6,-6.4,-.1]]){const g=new T.PlaneGeometry(1.5,.95,20,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*5)*.07);g.computeVertexNormals();const f=mesh(g,fm,x,4.35,z,decor[25]);f.rotation.z=r}
  for(const [x,z,n] of[[-6,1.1,4],[6.1,1,3],[-6,9.2,3],[6,9.4,4]])for(let i=0;i<n;i++){const t=mesh(new T.TorusGeometry(.36,.17,14,32),i%2?ty:ty,x,.18+i*.31,z,decor[25]);t.rotation.x=Math.PI/2;const c=mesh(new T.TorusGeometry(.36,.045,8,32),i%2?accM2:accM,x,.18+i*.31+.15,z,decor[25]);c.rotation.x=Math.PI/2;c.castShadow=false}}
{ // 24 neon: mirror balls and tubes
  const mir=mat('#dfe6ff',{roughness:.12,metalness:.75,flatShading:true,emissive:'#5a4a86',emissiveIntensity:.5});for(const [x,y,z,r] of[[0,5.3,2.4,.52],[-2.5,4.9,-2.6,.36],[2.5,4.9,-2.6,.36],[2.4,5,5.4,.3]]){const g=hung(24,x,y,z);turn.push(mesh(new T.SphereGeometry(r,22,14),mir,0,0,0,g))}
  for(const s of[-1,1])for(let i=0;i<5;i++){const x=s*(IW/2-.08),z=-8.3+i*.9+(s>0?10:15),l=mesh(new T.CapsuleGeometry(.03,1,4,10),i%2?accM2:accM,x,3.1,z,decor[24]);l.rotation.x=(i%2?1:-1)*.75;l.castShadow=false}}
inner.traverse(o=>{if(o.isMesh&&o.position.y>4)o.castShadow=false});

/* everything that takes the edition's colours */
function accent(y){drawBoard(y);hang(y);const w=WORLDS[y],a=C(w.accent),b=C(w.acc2),white=C('#fff'),warmC=C('#ffc873'),deep=(c,k)=>c.clone().multiplyScalar(k);
  accU.value.copy(a);accM.color.copy(a).multiplyScalar(1.15);accM2.color.copy(b).multiplyScalar(1.2);ledA.color.copy(a).multiplyScalar(1.5);ledB.color.copy(b).multiplyScalar(1.6);
  beamL.color.copy(a).lerp(white,.35);duo[0].color.copy(b);duo[1].color.copy(a);arcL.color.copy(a);winM.color.copy(b).multiplyScalar(.22);
  curt.color.copy(deep(b,.62));navy.color.copy(deep(a,.16)).lerp(C('#141a3c'),.45);flagM[0].color.copy(a);flagM[1].color.copy(b);hoodA.color.copy(deep(a,.62));hoodB.color.copy(deep(b,.62));
  for(const l of[bulbs,bulbs2])l.forEach((o,i)=>o.userData.copy([a,warmC,b][i%3]));
  for(const [m,k] of own){const c=C(w[k]);m.color.copy(c);m.emissive.copy(c)}
  for(const n in decor)decor[n].visible=+n===w.scene;
  {const q=bc.getContext('2d');picture(q,256,640,w);q.strokeStyle=w.accent;q.lineWidth=12;q.strokeRect(6,6,244,628);bT.needsUpdate=true}
  picture(px2,1024,576,w);const now=w.ed.screen;if(now){const f='Figtree,sans-serif',g=px2.createLinearGradient(0,0,1024,0);g.addColorStop(0,'rgba(6,8,20,.94)');g.addColorStop(.62,'rgba(6,8,20,.82)');g.addColorStop(1,'rgba(6,8,20,.1)');px2.fillStyle=g;px2.fillRect(0,0,1024,576);px2.textAlign='left';px2.fillStyle=w.accent;px2.font='800 42px '+f;px2.fillText(now.label,64,100);px2.fillStyle='#fff';px2.font='900 80px '+f;px2.fillText(now.title,58,220,620);px2.font='700 40px '+f;now.next.forEach((n,i)=>px2.fillText(n,64,360+i*60,580))}pT.needsUpdate=true}

/* ===== Arti inside: she runs to what you click and does something there ===== */
/* where she can walk: down the middle, between the rows and along the walls */
const NODE={home:[0,3.6],out:[0,10.4],a0:[0,4.7],a1:[0,.95],a2:[0,-2.7],a3:[0,-6.3],b1:[3.9,4.6],f1:[-5.05,.95],f2:[-4.75,-2.45],p2:[4.55,-2.7],...STAND};
const MID=['home','out','a0','a1','a2','a3'],EDGE=['a1 f1','a2 f2','f1 f2','f2 fotos','a2 p2','p2 prijzen','a0 spel','a0 b1','b1 pizza','a3 nieuws','a3 ranglijst','a3 programma','nieuws ranglijst','nieuws prijzen','toernooien a1','toernooien a2','deelnemers a1','deelnemers a2'].map(e=>e.split(' '));
/* open floor: x0,x1,z0,z1 and the nodes it connects to */
const FLOOR=[[-.9,.9,-6.8,9,MID],[-5,5,.6,1.35,['a1']],[-5,5,-3,-2.3,['a2']],[-4.6,5.3,-7.3,-6.2,['a3']],[-4.3,4.1,4.5,8.5,['a0']]];
mesh(new RoundedBoxGeometry(BALE.w,BALE.y,BALE.d,4,.06),hay,BALE.x,BALE.y/2,BALE.z,inner);for(const k of[-.36,.36])mesh(new T.BoxGeometry(.03,BALE.y+.012,BALE.d+.012),mat('#8a6a28'),k,BALE.y/2,BALE.z,inner);
for(const k in CRATES){const {x,y:h,z,w,d}=CRATES[k],n=Math.round(h/.2);for(let i=0;i<n;i++)mesh(new RoundedBoxGeometry(w,h/n-(i===n-1?0:.025),d,2,.015),oak,x,h/n*(i+.5),z,inner);for(const a of[-1,1])for(const b of[-1,1])mesh(new T.BoxGeometry(.09,h-.03,.09),mat('#8a5f35'),x+a*(w/2-.03),h/2-.015,z+b*(d/2-.03),inner)}
/* the podium in front of the trophies */
for(const {x,y,z,w,d,n} of PODIUM){mesh(new RoundedBoxGeometry(w,y,d-.02,3,.03),mat(n===1?'#efe6d6':'#c9b79a',{roughness:.7}),x,y/2,z,inner);mesh(new T.BoxGeometry(.012,.03,d-.08),n===1?accM:accM2,x-w/2-.004,y-.07,z,inner).castShadow=false;const t=cvT(128,128,q=>{q.font='900 104px Figtree,sans-serif';q.textAlign='center';q.fillStyle='#1b1c26';q.fillText(n,64,100)}),m=mesh(new T.PlaneGeometry(.24,.24),new T.MeshBasicMaterial({map:t,transparent:true}),x-w/2-.012,Math.max(.13,y*.42),z,inner);m.rotation.y=-Math.PI/2;m.castShadow=false}
const slice=new T.Group();{const h=new T.Shape();h.moveTo(0,0);h.lineTo(.2,.085);h.quadraticCurveTo(.225,0,.2,-.085);const g=(d,c,y)=>{const m=mesh(new T.ExtrudeGeometry(h,{depth:d,bevelEnabled:false}),mat(c),0,y,0,slice);m.rotation.x=-Math.PI/2};g(.02,'#c98a45',0);g(.012,'#f2b63d',.02);for(const [x,z] of[[.1,.01],[.16,.04],[.16,-.04]])mesh(new T.CylinderGeometry(.018,.018,.01,10),mat('#b93224'),x,.036,z,slice);slice.position.set(.27,-.1,0);slice.scale.setScalar(1.3);slice.visible=false;head.add(slice)}
const paper=new T.Group();{const m=mesh(new T.PlaneGeometry(.46,.5),mat('#fbf6ea',{side:T.DoubleSide}),0,0,0,paper);for(let i=0;i<5;i++)mesh(new T.PlaneGeometry(i?.32-(i%3)*.05:.22,i?.022:.05),mat('#3b3a4a',{side:T.DoubleSide}),0,.15-i*.075,.004,paper).castShadow=false;paper.rotation.set(0,Math.PI/2,0);paper.position.set(.33,-.25,0);paper.scale.setScalar(.62);paper.visible=false;head.add(paper)}
/* confetti for the winner */
const confetti=[];{const g=new T.PlaneGeometry(.06,.035);for(let i=0;i<70;i++){const m=mesh(g,[accM,accM2,new T.MeshBasicMaterial({color:'#ffd166'})][i%3],0,-9,0,inner);m.castShadow=false;m.visible=false;confetti.push(m)}for(const m of [accM,accM2])m.side=T.DoubleSide;confetti.forEach(m=>m.material.side=T.DoubleSide)}let burst=9;
let trip=null,trick=null,links=['home'],react={spot:null,t:9},entry=false,bite=9,five=0,fiveTo=0,press=0;const visits={};
const drop=()=>{paper.visible=slice.visible=false;noteG[6].visible=wedge.visible=true;fiveTo=0};
const play=tricks({poke:k=>poke(k),face:()=>toFace(cam.position.x-E.b.x,cam.position.z-E.b.z),nose(){},five:v=>fiveTo=v?1:0,
  touch(k,i){if(k==='spel'){press=1;if(i===3)react={spot:'spel',t:0}}else poke(k)},
  mouth(w){if(w==='slice'){slice.visible=true;wedge.visible=false;bite=0}else{paper.visible=true;noteG[6].visible=false}},
  party(){burst=0;confetti.forEach((m,i)=>{const a=i*2.4,v=.5+(i%7)*.22;m.visible=true;m.position.set(PODIUM[1].x,PODIUM[1].y+1,PODIUM[1].z);m.userData={x:Math.cos(a)*v,y:1.6+(i*7%13)*.17,z:Math.sin(a)*v}})}});
const poke=k=>{react={spot:k,t:0}};
function route(to,toLinks,speed=6.4){const high=E.b.y>.05&&trick&&!E.down,P={...NODE,me:high?NODE[trick.k]:E.down?E.down:[aP.x,aP.z]},W=[...EDGE];if(toLinks){P.pt=to;to='pt';for(const l of toLinks)W.push(['pt',l])}
  for(let i=0;i<MID.length;i++)for(let j=i+1;j<MID.length;j++)W.push([MID[i],MID[j]]);for(const l of Math.abs(aP.x)<.95?[...links,...MID]:links)W.push(['me',l]);
  const D={me:0},B={},todo=new Set(Object.keys(P)),d=(a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);
  while(todo.size){let n=null;for(const k of todo)if(D[k]!==undefined&&(n===null||D[k]<D[n]))n=k;if(n===null||n===to)break;todo.delete(n);for(const [a,b] of W){const o=a===n?b:b===n?a:null;if(o&&P[o]&&todo.has(o)&&D[n]+d(n,o)<(D[o]??1e9)){D[o]=D[n]+d(n,o);B[o]=n}}}
  if(D[to]===undefined)return 0;const names=[];for(let n=to;n;n=B[n])names.unshift(n);
  const pts=[];for(const n of names){const v=new T.Vector3(P[n][0],0,P[n][1]);if(!pts.length||v.distanceTo(pts[pts.length-1])>.12)pts.push(v)}
  const leg=k=>k==='pt'?toLinks:k==='me'?links:[k];
  drop();if(high){E.down=NODE[trick.k];const [x,z]=E.down;E.after([{turn:b=>toFace(x-b.x,z-b.z)},{jump:true,to:{x,y:0,z}},()=>E.down=false])}
  if(pts.length<2&&high)pts.push(new T.Vector3(pts[0].x,0,pts[0].z+.13));if(pts.length<2){trip=null;arrive(to,leg(to));return 0}
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal'),len=curve.getLength();speed=Math.max(speed,Math.min(11,len/1.45));entry=false;trip={curve,len,s:0,v:Math.abs(aV.z),speed,to,legs:names.map(leg),near:[...new Set(names.flatMap(leg))]};trick=null;return len/speed*1000+350+(high?1100:0)}
function arrive(to,l){links=l;trip=null;const f=play[to];if(f&&!still){visits[to]=(visits[to]??-1)+1;trick={k:to};E.b.x=aP.x;E.b.z=aP.z;E.play(f(visits[to]))}}
const toFace=(x,z)=>Math.atan2(-z,x);
function dogInside(t,dt){bite+=dt;if(slice.visible){slice.scale.setScalar(1.3*Math.max(.01,1-c01((bite-7)/1.2)));if(bite>8.2){slice.visible=false;wedge.visible=true}}
  const B=E.b;let want=aAng,slow=6,v=0;
  if(E.down||(!entry&&!trip&&trick)){E.act(dt,t);aP.x=B.x;aP.z=B.z;aAng=B.yaw;return}
  if(entry){damp(aP,aV,{x:0,y:0,z:3.6},2.1,dt);v=Math.abs(aV.z);want=v>.3?Math.PI/2:4.27;slow=5;if(v<.03&&Math.abs(aP.z-3.6)<.05){entry=false;arrive('home',['home']);return}}
  else if(trip){trip.v+=(trip.speed*Math.min(1,(trip.len-trip.s)/1.3+.14)-trip.v)*(1-Math.exp(-dt*7));trip.s+=trip.v*dt;v=trip.v;const u=c01(trip.s/trip.len),p=trip.curve.getPointAt(u,v3);aP.x=p.x;aP.z=p.z;const q=trip.curve.getTangentAt(Math.min(u,.995),v3);want=toFace(q.x,q.z);slow=11;
    links=trip.near;aV.z=0;if(u>=1){const to=trip.to;arrive(to,trip.legs[trip.legs.length-1]);if(trick)return}}
  else want=4.27;
  let turn=(want-aAng)%(Math.PI*2);if(turn>Math.PI)turn-=Math.PI*2;if(turn<-Math.PI)turn+=Math.PI*2;const d=turn*(1-Math.exp(-dt*slow));aAng+=d;
  B.x=aP.x;B.y=0;B.z=aP.z;B.yaw=aAng;E.move(dt,t,v,d/Math.max(dt,.001))}

const SPOTS={
  programma:{label:'Programma',p:[0,4.95,Z0+.8],at:[0,2.15,Z0],cam:[0,2.6,-1.9]},
  toernooien:{label:'Toernooien',p:[2.75,2.35,-1.6],at:[1.8,1.2,-1.6],cam:[.4,2.5,3.5]},
  deelnemers:{label:'Deelnemers',p:[-2.75,2.35,-1.6],at:[-1.75,1.2,-1.3],cam:[-.2,2.5,3.6]},
  spel:{label:'Editiespel',p:[-5.35,3.05,3.3],at:[-5.2,1.25,3.6],cam:[-1.9,2.1,5.9]},
  fotos:{label:"Foto's",p:[-6,4.05,-2.4],at:[-6.6,1.85,-2.7],cam:[-.6,3,-1.5]},
  pizza:{label:'Pizza',p:[5.15,1.95,3.35],at:[4.9,1.15,3.3],cam:[3.2,2.5,6.9]},
  prijzen:{label:'Prijzenkast',p:[6.1,4.05,-1.4],at:[6.5,1.95,-2.55],cam:[.55,2.95,-2.1]},
  ranglijst:{label:'Ranglijst',p:[5.25,3.95,Z0+.5],at:[5.1,1.9,Z0],cam:[3.7,2.7,-4.1]},
  nieuws:{label:'Nieuws',p:[6.3,1.75,-6.2],at:[6.6,1.85,-6.2],cam:[1.7,2.65,-5.3]},
};
shelves.forEach((e,r)=>SPOTS['kast'+e.key]={at:[6.5,3.75-r*.665,-1.4],cam:[3.6,3.6-r*.42,-1.25]});
const spotEl={},sv=new T.Vector3();{const h=spots;for(const k in SPOTS){if(!SPOTS[k].label)continue;const b=document.createElement('button');b.textContent=SPOTS[k].label;b.type='button';b.onclick=()=>onSpot(k);b.dataset.spot=k;h.append(b);spotEl[k]=b}}
function placeSpots(cam,w,h,goal,panel){cam.updateMatrixWorld();for(const k in spotEl){sv.fromArray(SPOTS[k].p).project(cam);const x=(sv.x+1)/2*w,y=(1-sv.y)/2*h,b=spotEl[k],m=b.offsetWidth/2+8,on=!goal&&panel<.3&&sv.z<1&&x>m&&x<w-m&&y>70&&y<h-90;b.classList.toggle('on',on);b.tabIndex=on?0:-1;if(on)b.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`}}
const fiveQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-.25,-.45).normalize(),new T.Vector3(...FIVE.hand).sub(new T.Vector3(...FIVE.shoulder)).normalize());
function insideTick(t){const rt=react.t,rk=react.spot,fade=Math.exp(-rt*1.5),hit=k=>rk===k?fade:0;photoG.forEach((g,i)=>{g.userData.z??=g.rotation.z;g.rotation.z=g.userData.z+Math.sin(rt*9-i%5*.8)*.22*hit('fotos')});noteG.forEach((g,i)=>{g.userData.z??=g.rotation.z;g.rotation.z=g.userData.z+Math.sin(rt*11-i)*.3*hit('nieuws')});arcL.intensity=3+3*hit('spel');beamL.intensity=26+4*hit('programma');people.forEach(p=>p.wave=p.sit&&p.i%2?(p.i===FIVE.person?0:hit('deelnemers')):p.sit?hit('toernooien'):0);five+=(fiveTo-five)*.12;press*=.86;joy.rotation.set(Math.sin(t*31)*.3*press,0,Math.sin(t*23)*.35*press);const spin=rk==='prijzen'?Math.PI*4*(1-Math.exp(-rt*1.6)):0;turn.forEach((o,i)=>o.rotation.y=t*(.18+i*.04));spins.forEach((g,i)=>g.rotation.y=Math.sin(t*.7+i*.9)*.35+spin);for(const y in kGlow){const on=!lit||lit==y;kGlow[y].userData.w.value+=((on?(lit?1:.6):.12)-kGlow[y].userData.w.value)*.08}stoveL.intensity=12+3*Math.sin(t*8)+2*Math.sin(t*19);bulbs2.forEach((b,i)=>b.material.color.copy(b.userData).multiplyScalar(1.15+.35*Math.sin(t*1.7+i*.8)));
  people.forEach(p=>{const a=t*1.1+p.i*1.7;p.hd.rotation.y=Math.sin(a*.6)*.22+(Math.sin(a*.23)>.86?.7:0);p.hd.rotation.x=Math.sin(a)*.06;const cheer=p.sit?T.MathUtils.smoothstep(Math.sin(t*.45+p.i*2.4),.93,.99):T.MathUtils.smoothstep(Math.sin(t*.8),.3,.8)*.45;const wave=Math.max(cheer,c01((p.wave||0)*2.2));p.arms.forEach((r,j)=>{r.rotation.x=wave*2.5+Math.sin(t*9+j*3+p.i)*.025;r.rotation.z=(j?1:-1)*cheer*.25});if(p.i===FIVE.person&&five>.01){p.hd.rotation.y+=(-1.15-p.hd.rotation.y)*five;const r=p.arms[1];r.rotation.x*=1-five;r.rotation.z*=1-five;r.quaternion.slerp(fiveQ,five)}})}

/* camera, switching */
const is=n=>WORLDS[now].scene===n;let now=FIRST,mix=1,from=null,mx=0,my=0,px=0,py=0,swoop=0;
const cur={};const keys=['top','mid','low','fog','key','rim','ground'];for(const k of keys)cur[k]=C(WORLDS[FIRST][k]);cur.fogD=WORLDS[FIRST].fogD;cur.keyI=WORLDS[FIRST].keyI;cur.star=1;cur.aur=0;
function setWorld(y){const g=()=>vis();
  if(+y===now)return;now=+y;dissolve(1100,()=>{sw.x=still?0:.34;swV.x=0;for(const q of keys)cur[q].copy(C(WORLDS[now][q]));cur.fogD=WORLDS[now].fogD;cur.keyI=WORLDS[now].keyI;cur.star=is(27)?1:is(25)?0:.45;cur.aur=is(26)?1:0;g(y);accent(y)})}
function vis(){const o=!inside;for(const e in env)env[e].visible=o&&is(+e);island.visible=is(27);land.visible=!is(27);stage.visible=o;inner.visible=!o}
const damp=(o,v,to,time,dt)=>{const w=2/time,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x);for(const k of['x','y','z']){const c=o[k]-to[k],q=(v[k]+w*c)*dt;v[k]=(v[k]-w*q)*e;o[k]=to[k]+(c+q)*e}};
const ipV=new T.Vector3(),ilV=new T.Vector3(),pan={x:0,y:0,z:0},panV={x:0,y:0,z:0},sw={x:0,y:0,z:0},swV={x:0,y:0,z:0},ZERO={x:0,y:0,z:0},smoother=x=>x*x*x*(x*(x*6-15)+10);
const snapX=snap.getContext('2d');let wantSnap=null;
/* freeze the last frame on top, change the world underneath, then dissolve */
function dissolve(ms,change){if(still){change();return}wantSnap=()=>{snap.width=R.domElement.width/2;snap.height=R.domElement.height/2;snapX.drawImage(R.domElement,0,0,snap.width,snap.height);snap.style.transition='none';snap.style.opacity=1;change();requestAnimationFrame(()=>requestAnimationFrame(()=>{snap.style.transition='opacity '+ms+'ms cubic-bezier(.45,0,.2,1)';snap.style.opacity=0}))}}
let paused=false;
let inside=false,run=null,e01=0,goal=null,panel=0,panelTo=0,yaw=0,yawTo=0,drag=null,barkT=9;
const cp=new T.Vector3(),cl=new T.Vector3(),ip=new T.Vector3(),il=new T.Vector3(),v3=new T.Vector3();
/* The yard and the interior are two spaces. K, ZF and ZP tie them together at the
   doorway, so the camera and Arti can cross without a cut. */
const K=.8/.66,ZF=D/2,ZP=14.47,SWAP=ZF+1.1;
const toIn=(v,o)=>o.set(v.x*K,(v.y-stage.position.y)*K,ZP+(v.z-ZF)*K),toOut=(v,o)=>o.set(v.x/K,v.y/K+stage.position.y,(v.z-ZP)/K+ZF);
const zero=()=>({x:0,y:0,z:0}),clear=o=>{o.x=o.y=o.z=0},off=zero(),offV=zero(),lof=zero(),lofV=zero(),aP={x:0,y:0,z:3.6},aV=zero(),aOff=zero(),aOffV=zero();let aAng=Math.PI/2;
const c01=x=>T.MathUtils.clamp(x,0,1);
/* the walk to the door: e 0 is the yard, 1 is the doorstep */
const near=smoother(.8/.95);
function walk(e,p,l){const oy=stage.position.y,k1=smoother(c01(e/.62)),k2=smoother(c01((e-.2)/.95))/near;v3.set(0,2.1+oy,ZF+10.5);p.lerp(v3,k1);v3.set(0,1.75+oy,SWAP);p.lerp(v3,k2);v3.set(0,1.95+oy,-1);l.lerp(v3,k1);return k1}
function dogWalk(e,z,back){const f=c01(e/.36),g=f*f*(3-2*f),s1=T.MathUtils.smoothstep(e,0,.09),s2=T.MathUtils.smoothstep(e,.24,.4);v3.set(3.15*(1-g),0,Math.min(T.MathUtils.lerp(6.15,8.3,g),z-4.5));return back?-1.57+2.15*(1-s2)-1.08*(1-s1):-.5-s1*2.06-s2*2.15}
const enter=k=>{if(!canEnter||run||inside)return;run='in';e01=0;goal=k||null;yaw=yawTo=0;onMode('enter')};
const leave=()=>{if(run||!inside)return;run='out';e01=1;goal=null;yawTo=0;route('out',null,13);onMode('exit')};
/* camera and Arti go there; returns how long she needs, in ms */
const focus=k=>{const was=goal;goal=k&&SPOTS[k]?k:null;yawTo=0;if(!inside||run)return 0;const to=goal?(NODE[goal]?goal:'prijzen'):'home',a=trip?trip.to:trick?trick.k:entry?'home':links[0];return to===a&&(was||!goal)?0:route(to)};const setPanel=o=>panelTo=o?1:0;
function yardDog(){stage.add(arti);arti.position.set(3.15,0,6.15);arti.rotation.y=-.5;arti.scale.setScalar(.66)}
/* over the doorstep: same view, same speed, other space */
const end=[new T.Vector3(),new T.Vector3()],before=[new T.Vector3(),new T.Vector3()];
function stepIn(){for(const [e,o] of[[1,end],[.99,before]]){o[0].set(0,0,0);o[1].set(0,0,0);walk(e,o[0],o[1]);o.forEach(v=>toIn(v,v))}
  ip.copy(end[0]);il.copy(end[1]);const s=1/(.01*4.2);ipV.copy(end[0]).sub(before[0]).multiplyScalar(s);ilV.copy(end[1]).sub(before[1]).multiplyScalar(s);
  toOut(end[0],cp);dogWalk(1,cp.z);v3.y=stage.position.y;toIn(v3,v3);aP.x=0;aP.z=v3.z;clear(aV);aV.z=ipV.z;aAng=Math.PI/2;entry=true;trip=trick=null;links=['home'];drop();E.down=false;E.reset(aP.x,0,aP.z,aAng);
  inside=true;vis();inner.add(arti);arti.scale.setScalar(.8);clear(pan);clear(panV);run=null;onMode('in')}
function stepOut(){const at=new T.Vector3(),look=new T.Vector3();toOut(ip,at);toOut(il,look);cp.set(0,0,0);cl.set(0,0,0);walk(1,cp,cl);off.x=at.x-cp.x;off.y=at.y-cp.y;off.z=at.z-cp.z;lof.x=look.x-cl.x;lof.y=look.y-cl.y;lof.z=look.z-cl.z;clear(offV);clear(lofV);offV.z=Math.max(0,ipV.z/K-1.6);
  dogWalk(1,cp.z,true);clear(aOff);clear(aOffV);aOff.z=(aP.z-ZP)/K+ZF-v3.z;aOff.x=aP.x/K;inside=false;trip=trick=null;drop();E.down=false;E.stop();arti.rotation.set(0,0,0);vis();stage.add(arti);arti.scale.setScalar(.66);clear(sw);clear(swV);e01=1}
function home(p,l){const tall=cam.aspect<.9;p.set(0,tall?3.1:2.95,tall?14.2:13.2);l.set(0,tall?2.9:2.75,-4)}
holder.addEventListener('pointerdown',e=>{drag={x:e.clientX,y0:e.clientY,y:yawTo}});addEventListener('pointerup',()=>setTimeout(()=>drag=null));addEventListener('pointermove',e=>{if(drag&&inside&&!goal)yawTo=T.MathUtils.clamp(drag.y+(e.clientX-drag.x)/innerWidth*1.5,-.62,.62)});

/* click a thing to go there, or the floor to send Arti */
const ray=new T.Raycaster(),spotAt=(x,y)=>{let best=null,far=80;const b=holder.getBoundingClientRect();for(const k in spotEl){sv.fromArray(SPOTS[k].at).project(cam);if(sv.z>1)continue;const d=Math.hypot((sv.x+1)/2*b.width-x,(1-sv.y)/2*b.height-y);if(d<far){far=d;best=k}}return best};
holder.addEventListener('pointerup',e=>{if(!drag||!inside||run||goal||Math.hypot(e.clientX-drag.x,e.clientY-drag.y0)>7)return;const k=spotAt(e.clientX,e.clientY);if(k){onSpot(k);return}
  const b=holder.getBoundingClientRect();ray.setFromCamera({x:e.clientX/b.width*2-1,y:1-e.clientY/b.height*2},cam);const o=ray.ray.origin,d=ray.ray.direction;if(d.y>-.02)return;const n=-o.y/d.y,x=o.x+d.x*n,z=o.z+d.z*n;let best=null;for(const [x0,x1,z0,z1,l] of FLOOR){const X=T.MathUtils.clamp(x,x0,x1),Z=T.MathUtils.clamp(z,z0,z1),q=Math.hypot(X-x,Z-z);if(!best||q<best[0])best=[q,X,Z,l]}if(best[0]<2)route([best[1],best[2]],best[3])});
holder.addEventListener('pointermove',e=>{holder.style.cursor=inside&&!goal&&!drag&&spotAt(e.clientX,e.clientY)?'pointer':''});
addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});
const comp=new EffectComposer(R);comp.addPass(new RenderPass(S,cam));const bloom=new UnrealBloomPass(new T.Vector2(2,2),.5,.7,.82);comp.addPass(bloom);comp.addPass(new OutputPass());
function resize(){const w=holder.clientWidth,h=holder.clientHeight,d=Math.min(devicePixelRatio,w<700?1.5:1.75);R.setPixelRatio(d);R.setSize(w,h);comp.setPixelRatio(d);comp.setSize(w,h);view&&view.setSize(Math.round(w*d),Math.round(h*d));cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
/* light and air: outside or inside */
function mood(i){if(i){hemi.color.set('#c9c0ff');hemi.groundColor.set('#3a2436');hemi.intensity=.5;key.color.set('#ffdcc0');key.intensity=.5;key.position.set(5,16,16);rim.intensity=0;S.fog.density=.004}else{hemi.color.copy(cur.key);hemi.groundColor.copy(cur.mid);hemi.intensity=.7;key.color.copy(cur.key);key.intensity=cur.keyI;key.position.set(14,20,18);rim.intensity=2.6;S.fog.density=cur.fogD}bloom.strength=inside?.42:T.MathUtils.lerp(.5,.42,run?e01:0)}
/* draw the interior as seen through the door, only the part of the picture the door covers */
const view=canEnter?new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:comp.renderTarget1.samples}):null,eye=new T.PerspectiveCamera(),dogAt=new T.Vector3();portalU.map.value=view&&view.texture;let frames=0;
function doorway(t){cam.updateMatrixWorld();let x0=1,y0=1,x1=-1,y1=-1;for(const x of[-1.5,1.5])for(const y of[-.1,2.9]){v3.set(x,y+stage.position.y,ZF-.19).project(cam);x0=Math.min(x0,v3.x);x1=Math.max(x1,v3.x);y0=Math.min(y0,v3.y);y1=Math.max(y1,v3.y)}
  const vw=view.width,vh=view.height,px0=Math.max(0,Math.floor((x0*.5+.5)*vw)-4),py0=Math.max(0,Math.floor((y0*.5+.5)*vh)-4),px1=Math.min(vw,Math.ceil((x1*.5+.5)*vw)+4),py1=Math.min(vh,Math.ceil((y1*.5+.5)*vh)+4);if(px1<=px0||py1<=py0)return;
  view.scissorTest=true;view.scissor.set(px0,py0,px1-px0,py1-py0);
  toIn(cam.position,eye.position);eye.quaternion.copy(cam.quaternion);eye.projectionMatrix.copy(cam.projectionMatrix);eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse);portalU.m.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  dogAt.copy(arti.position);v3.copy(dogAt);v3.y+=stage.position.y;const bloomWas=bloom.strength;inside=true;vis();mood(true);insideTick(t);inner.add(arti);toIn(v3,arti.position);arti.scale.setScalar(.8);
  R.setRenderTarget(view);R.clear();R.render(S,eye);R.setRenderTarget(null);
  inside=false;vis();stage.add(arti);arti.position.copy(dogAt);arti.scale.setScalar(.66);mood(false);bloom.strength=bloomWas}
/* an invisible button that stays on top of Arti */
function placeDog(w,h){if(!dog)return;arti.getWorldPosition(v3);v3.y+=.62*arti.scale.x;const d=v3.distanceTo(cam.position),size=Math.max(48,1.7*arti.scale.x/(2*d*Math.tan(cam.fov*Math.PI/360))*h);v3.project(cam);const x=(v3.x+1)/2*w,y=(1-v3.y)/2*h,on=!run&&v3.z<1&&x>0&&x<w&&y>0&&y<h;dog.classList.toggle('on',on);if(on){dog.style.width=dog.style.height=size+'px';dog.style.transform=`translate(${x-size/2}px,${y-size/2}px)`}}
let last=0,seen=true;new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(holder);
function frame(ms){const t=ms/1000,dt=Math.min(.05,t-last);last=t;if(!still)requestAnimationFrame(frame);if(!seen||paused)return;
  const w=WORLDS[now],k=still?1:1-Math.exp(-dt*4);for(const q of keys)cur[q].lerp(C(w[q]),k);
  for(const [q,v] of[['fogD',w.fogD],['keyI',w.keyI],['star',is(27)?1:is(25)?0:.45],['aur',is(26)?1:0]])cur[q]+=(v-cur[q])*k;
  skyU.top.value.copy(cur.top);skyU.mid.value.copy(cur.mid);skyU.low.value.copy(cur.low);skyU.t.value=t;skyU.star.value=cur.star;skyU.aur.value=cur.aur;starMat.opacity=cur.star;
  S.fog.color.copy(cur.fog);S.fog.density=cur.fogD;key.color.copy(cur.key);key.intensity=cur.keyI;rim.color.copy(cur.rim);groundM.color.copy(cur.ground);hemi.color.copy(cur.key);hemi.groundColor.copy(cur.mid);wind.value=t;
  damp(sw,swV,ZERO,1.1,dt);swoop=sw.x;px+=(mx-px)*.04;py+=(my-py)*.04;
  stage.position.y=is(27)?Math.sin(t*.6)*.22:0;barkT+=dt;
  if(run==='in'){e01=still?1:Math.min(1,e01+dt/4.2);if(e01>=1){stepIn();onMove(true,goal)}}
  else if(run==='out'){if(inside){if(still||ip.z>=ZP+(SWAP-ZF)*K)stepOut()}else{e01=still?0:Math.max(0,e01-dt/3.4);if(e01<=0){run=null;yardDog();clear(off);clear(lof);onMode('out');onMove(false,null)}}}
  const fovIn=cam.aspect<.9?66:cam.aspect<1.3?56:44,fovTo=inside?fovIn:run?T.MathUtils.lerp(36,fovIn,smoother(e01)):36;if(cam.fov!==fovTo){cam.fov=fovTo;cam.updateProjectionMatrix()}
  damp(pan,panV,{x:panelTo,y:0,z:0},.6,dt);panel=pan.x;const pw=holder.clientWidth,ph=holder.clientHeight;if(panel>.002)cam.setViewOffset(pw,ph,pw>760?pw*.19*panel:0,pw>760?0:ph*.24*panel,pw,ph);else if(cam.view)cam.clearViewOffset();
  if(!inside){
  const tall=cam.aspect<.9,r=(tall?35:26)+swoop*7,a=.52+Math.sin(t*.09)*.09+px*.34+swoop*1.5;
  cp.set(Math.sin(a)*r,(is(27)?6.4:4.6)-py*2.4+swoop*3,Math.cos(a)*r);const s=tall?0:-6.2;cl.set(Math.cos(a)*s,tall?5.6:2.9,-Math.sin(a)*s);
    const k1=walk(run?e01:0,cp,cl);
    if(run==='out'){damp(off,offV,ZERO,1,dt);damp(lof,lofV,ZERO,1,dt);damp(aOff,aOffV,ZERO,.8,dt);cp.x+=off.x;cp.y+=off.y;cp.z+=off.z;cl.x+=lof.x;cl.y+=lof.y;cl.z+=lof.z}
    cam.position.copy(cp);cam.lookAt(cl);
    doors.forEach(o=>o.rotation.y=o.userData.s*(.42-k1*.75));
    if(run){arti.rotation.y=dogWalk(e01,cp.z,run==='out');arti.position.set(v3.x+(run==='out'?aOff.x:0),Math.abs(Math.sin(t*12))*.06,v3.z+(run==='out'?aOff.z:0));trot(t,1)}else{arti.position.y=0;trot(t,0)}
  }else{
    home(cp,cl);if(goal){cp.fromArray(SPOTS[goal].cam);cl.fromArray(SPOTS[goal].at)}
    if(run==='out'&&aP.z>1.5){v3.set(0,1.75+stage.position.y,SWAP+2.6);toIn(v3,cp);v3.set(0,1.95+stage.position.y,-1);toIn(v3,cl)}
    if(still){ip.copy(cp);il.copy(cl)}else{const far=ip.distanceTo(cp);damp(ip,ipV,cp,.85,dt);damp(il,ilV,cl,.78,dt)}yaw+=((goal?0:yawTo)-yaw)*(1-Math.exp(-dt*5));
    cam.position.copy(ip);v3.copy(il).sub(ip);v3.applyAxisAngle(T.Object3D.DEFAULT_UP,yaw);v3.add(ip);cam.lookAt(v3);
    react.t+=dt;if(burst<4){burst+=dt;for(const [i,m] of confetti.entries()){const u=m.userData;u.y-=dt*3.4;if(u.y<-.9)u.y=-.9;u.x*=1-dt*.9;u.z*=1-dt*.9;m.position.x+=u.x*dt;m.position.y+=u.y*dt;m.position.z+=u.z*dt;m.rotation.set(t*5+i,t*3+i*2,i);m.visible=burst<3.9&&m.position.y>.02}}if(still){if(trip){const p=trip.curve.getPointAt(1,v3);aP.x=p.x;aP.z=p.z;arrive(trip.to,trip.legs[trip.legs.length-1]);trick=null}aAng=4.27;arti.rotation.y=aAng;arti.position.set(aP.x,0,aP.z)}else dogInside(t,dt);
    insideTick(t);placeSpots(cam,pw,ph,goal,panel);
  }
  puffs.forEach((p,i)=>{const q=(t*.11+i/9)%1;p.position.set(1.6+q*1.5+Math.sin(t*.5+i)*.12,6.8+q*3.6,-2.2-q*.6);p.scale.setScalar(.5+q*1.9);p.material.opacity=.42*(1-q)*Math.min(1,q*6)});
  flames.forEach((f,i)=>{f.scale.y=f.userData.y*(1+.2*Math.sin(t*(9+i*2)+i)+.1*Math.sin(t*17+i));f.position.x=Math.sin(t*5+i*2)*.03});fireL.intensity=20+5*Math.sin(t*9)+3*Math.sin(t*23);
  mood(inside);
  if(!inside||still){tail.rotation.x=Math.sin(t*9)*.55;tail.rotation.z=0;head.rotation.y=Math.sin(t*.7)*.35;head.rotation.z=Math.sin(t*1.1)*.05}if(barkT<.8){const q=Math.max(0,Math.sin(c01((barkT%.36)/.26)*Math.PI))*(barkT<.72?1:0);head.rotation.z+=q*.5;arti.position.y+=q*.13;ears.forEach((e,i)=>e.rotation.x+=(i?-1:1)*q*.35)}
  bulbs.forEach((b,i)=>b.material.color.copy(b.userData).multiplyScalar(1+1.1*Math.max(0,Math.sin(t*2.4+i*1.4))));
  if(ringG)ringG.rotation.z=t*.02;rocks.forEach((o,i)=>{const u=o.userData,q=u.a+t*u.s;o.position.set(Math.cos(q)*u.r,u.y+Math.sin(t*.4+i)*.3,Math.sin(q)*u.r-5);o.rotation.set(t*.1+i,t*.13,0)});
  eq.forEach(b=>{const i=b.userData.a,h=1.2+5.2*Math.pow(.5+.5*Math.sin(t*2.1+i*.55)*Math.sin(t*1.3+i*.21),1.4);b.scale.y=h;b.position.y=h/2});
  beams.forEach((b,i)=>b.rotation.z=Math.sin(t*.5+i*.9)*.5);
  streaks.forEach(b=>{b.position.x+=b.userData.v*dt;if(b.position.x>95)b.position.x=-95});
  if(canEnter&&!inside&&(run||still||frames++%(cam.aspect<.9?6:3)===0))doorway(t);
  comp.render();placeDog(pw,ph);if(wantSnap){const f=wantSnap;wantSnap=null;f()}document.body.classList.add('ready')}
resize();vis();accent(FIRST);R.compileAsync&&(inner.visible=true,R.compile(S,cam),inner.visible=false);
function prewarm(){inside=true;vis();inner.add(arti);home(ip,il);cam.position.copy(ip);cam.lookAt(il);inner.traverse(o=>{if(o.material)for(const m of[].concat(o.material))for(const k of['map','emissiveMap'])m[k]&&m[k].image&&m[k].image.width&&R.initTexture(m[k])});comp.render();inside=false;stage.add(arti);vis()}canEnter&&prewarm();document.fonts&&document.fonts.ready.then(()=>accent(now));setTimeout(()=>{if(!inside&&!run)canEnter&&prewarm()},2200);
if(still){const f=()=>frame(4000);f();setInterval(f,120)}else requestAnimationFrame(frame);
return{setWorld,enter,leave,focus,setPanel,refresh:()=>accent(now),
  bark(){barkT=0},pause:v=>paused=v,light:y=>lit=y,
  /* straight inside, for people who know the way */
  jumpIn(){if(!canEnter||run||inside)return;inside=true;vis();inner.add(arti);arti.scale.setScalar(.8);home(ip,il);ipV.set(0,0,0);ilV.set(0,0,0);aP.x=0;aP.z=3.6;clear(aV);aAng=4.27;entry=false;trip=trick=null;links=['home'];drop();E.down=false;E.reset(aP.x,0,aP.z,aAng);trick={k:'home'};E.play(play.home(0));onMode('in');onMove(true,null)}};
}
