import * as T from 'three';
import {M,plain,canvasMap,random} from './materials.js';
import {group,mesh,box,ellipsoid,cylinder,torus,rod,tube,cloth,rug,batch} from './geometry.js';
import {makeLandscape,snowSurface} from './landscape.js';

export function makeExterior(parent,register){
 const landscape=makeLandscape(parent),snow=landscape.snow;
 const ger=group(parent);ger.userData.animated=true;
 const felt=snowSurface(M.felt.clone(),snow,{roof:true});felt.color.set(0xe0d5bf);felt.normalScale.set(.46,.46);felt.roughness=.96;
 const feltCompile=felt.onBeforeCompile;felt.onBeforeCompile=s=>{feltCompile(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float mottling=fb(snowWorld.xz*2.6+snowWorld.y*.37);
  float hem=1.-smoothstep(.05,.56,snowWorld.y);
  diffuseColor.rgb*=mix(.86,1.04,mottling);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.68,.66,.61),hem*.34);
 `);};felt.customProgramCacheKey=()=> 'felt-weathered-fibres-v2';
 const wood=M.wood.clone();wood.color.set(0xcaa079);
 const darkWood=M.darkWood.clone();darkWood.color.set(0xa17a57);
 const ropeMat=plain(0x9b8666,{roughness:1}),ropeLight=plain(0xbcab8a,{roughness:1});
 const red=plain(0x754336,{map:M.wood.map,roughness:.83}),navy=plain(0x294954,{map:M.wood.map,roughness:.88}),cream=plain(0xb9a37e,{roughness:.92});
 const wallRadius=(a,y)=>3.54+.022*Math.sin(a*21+y*.5)+.015*Math.sin(a*37-y*2)+.025*Math.sin(y*5+a*3)*Math.sin(y/2.4*Math.PI);
 const roofY=(r,a)=>{const t=T.MathUtils.clamp((r-.54)/3.12,0,1);return 2.46+1.64*Math.pow(1-t,.86)+.13*Math.sin(t*Math.PI)-.025*Math.sin(a*23)*Math.sin(t*Math.PI)+.015*Math.sin(a*37+t*7)*t;};
 function roofGeometry(offset=0){
  const verts=[],uv=[],idx=[],N=192,R=42;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=.54+3.12*j/R;verts.push(Math.sin(a)*r,roofY(r,a)+offset,Math.cos(a)*r);uv.push(i/N*3,j/R);}
  for(let j=0;j<R;j++)for(let i=0;i<N;i++){const k=j*(N+1)+i;idx.push(k,k+N+1,k+1,k+1,k+N+1,k+N+2);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return geo;
 }
 const wallGeo=new T.CylinderGeometry(3.54,3.54,2.44,192,22,true,.22,Math.PI*2-.44),wp=wallGeo.attributes.position;
 for(let i=0;i<wp.count;i++){const y=wp.getY(i)+1.22,a=Math.atan2(wp.getX(i),wp.getZ(i)),r=wallRadius(a,y);wp.setXYZ(i,Math.sin(a)*r,y,Math.cos(a)*r);}wallGeo.computeVertexNormals();mesh(ger,wallGeo,felt);
 mesh(ger,roofGeometry(),felt);
 // Visible rolled felt at the lower roof edge, rather than a mathematically sharp rim.
 const rim=[];for(let i=0;i<=192;i++){const a=i/192*Math.PI*2;rim.push([Math.sin(a)*3.65,roofY(3.65,a)-.015,Math.cos(a)*3.65]);}tube(ger,rim,.034,felt);
 // Very fine stitched panel seams; only a few structural ropes cross the roof.
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+.12,pts=[];for(let j=0;j<=28;j++){const r=.57+3.07*j/28;pts.push([Math.sin(a)*r,roofY(r,a)+.009,Math.cos(a)*r]);}tube(ger,pts,.0055,cream);
 }
 for(let i=0;i<16;i++){const a=.25+i*(Math.PI*2-.5)/15,pts=[];for(let j=0;j<=16;j++){const y=.06+j*2.34/16,r=wallRadius(a,y)+.008;pts.push([Math.sin(a)*r,y,Math.cos(a)*r]);}tube(ger,pts,.005,M.cloth);}
 // Textile ornament inspired by the supplied border: woven scroll rhythm, not text.
 const bandMap=canvasMap(2048,192,(c,w,h)=>{
  c.fillStyle='#243d45';c.fillRect(0,0,w,h);c.strokeStyle='#bcaa83';c.lineWidth=4;c.strokeRect(0,8,w,176);c.strokeRect(0,20,w,152);
  for(let i=0;i<16;i++){c.save();c.translate(i*128+64,96);c.strokeStyle='#d4c6a4';c.lineWidth=7;c.lineCap='round';
   for(const side of [-1,1]){c.save();c.scale(side,1);c.beginPath();c.moveTo(0,42);c.bezierCurveTo(5,18,54,34,53,0);c.bezierCurveTo(52,-36,20,-42,16,-15);c.bezierCurveTo(13,4,38,8,34,-9);c.stroke();c.restore();}
   c.beginPath();c.moveTo(-12,-42);c.lineTo(0,-56);c.lineTo(12,-42);c.lineTo(0,-28);c.closePath();c.stroke();c.restore();
  }
  for(let y=0;y<h;y+=3){c.fillStyle='#d4b98b12';c.fillRect(0,y,w,1);}for(let i=0;i<18000;i++){c.fillStyle=i%2?'#e8d0a216':'#10252d22';c.fillRect(random()*w,random()*h,random()*4+1,1);}
 });bandMap.wrapS=T.RepeatWrapping;bandMap.repeat.set(2,1);
 const bandMat=plain(0xffffff,{map:bandMap,normalMap:M.cloth.normalMap,normalScale:new T.Vector2(.24,.24),roughness:1,side:T.DoubleSide});
 const band=mesh(ger,new T.CylinderGeometry(3.576,3.58,.31,192,4,true),bandMat,[0,2.265,0]);
 // Three individually twisted strands create visible hand-bound rope texture.
 function braided(parent,points,radius=.025){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),steps=Math.max(50,Math.ceil(curve.getLength()*20)),frames=curve.computeFrenetFrames(steps,false);
  for(let strand=0;strand<3;strand++){
   const pts=[];for(let j=0;j<=steps;j++){const p=curve.getPoint(j/steps),angle=j*.64+strand*Math.PI*2/3;p.addScaledVector(frames.normals[j],Math.cos(angle)*radius*.42);p.addScaledVector(frames.binormals[j],Math.sin(angle)*radius*.42);pts.push(p);}
   const m=mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),steps,radius*.43,5,false),strand===0?ropeLight:ropeMat);m.castShadow=false;
  }
 }
 for(const y of [.33,1.05,2.46]){
  const pts=[];for(let i=0;i<=120;i++){const a=.235+i*(Math.PI*2-.47)/120,r=3.59;pts.push([Math.sin(a)*r,y+.018*Math.sin(a*5),Math.cos(a)*r]);}braided(ger,pts,.026);
 }
 for(const [angle,offset] of [[.70,.65],[-.85,-.72],[1.42,.58]]){
  const pts=[];for(let j=0;j<=80;j++){const u=-3.5+j*7/80,x=Math.cos(angle)*u-Math.sin(angle)*offset,z=Math.sin(angle)*u+Math.cos(angle)*offset,r=Math.hypot(x,z),a=Math.atan2(x,z);if(r<=3.65)pts.push([x,roofY(r,a)+.052,z]);}braided(ger,pts,.022);
 }
 for(const side of [-1,1]){
  const x=side*1.04,z=Math.sqrt(3.59**2-x*x);braided(ger,[[x,2.48,z],[x+.05*side,1.72,z+.02],[x,1.04,z+.04],[x+.1*side,.85,z+.1],[x-.04*side,.87,z+.12],[x,1.04,z+.04],[x+.14*side,.46,z+.1]],.024);
  for(let j=0;j<4;j++)torus(ger,.046,.013,[x,.94+j*.033,z+.05],j%2?ropeLight:ropeMat,[0,0,0]);
 }
 // Wooden crown, radial spokes and a slightly folded felt cover.
 torus(ger,.56,.055,[0,4.11,0],wood);torus(ger,.58,.036,[0,4.23,0],darkWood);
 for(let i=0;i<10;i++){const a=i*Math.PI/5;rod(ger,[Math.sin(a)*.53,4.16,Math.cos(a)*.53],[0,4.37,0],.024,wood);}
 const cover=cloth(ger,1.12,.46,[0,4.26,-.32],felt,-1.15,.045);cover.rotation.z=.08;
 // A separate, lightly raised snow skin gives accumulation an actual edge thickness.
 const roofSnowMat=plain(0xebeff0,{roughness:1,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false});
 const roofSnow=mesh(ger,roofGeometry(.027),roofSnowMat);roofSnow.userData.keep=true;roofSnow.castShadow=false;
 roofSnowMat.onBeforeCompile=s=>{s.uniforms.snowAmount=snow;s.vertexShader='varying vec3 snowPoint;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsnowPoint=position;');s.fragmentShader='uniform float snowAmount;varying vec3 snowPoint;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <alphamap_fragment>','#include <alphamap_fragment>\nfloat snowPatch=.90+.10*sin(snowPoint.x*3.7+sin(snowPoint.z*2.4))*sin(snowPoint.z*4.8);diffuseColor.a=snowAmount*snowPatch*.72;if(diffuseColor.a<.03)discard;');};
 roofSnowMat.opacity=1;roofSnowMat.customProgramCacheKey=()=> 'UNDES-snow-thickness';
 const frame=group(ger,[0,0,3.48]);
 for(const x of [-.78,.78]){box(frame,[.16,2.39,.24],[x,1.2,0],wood);box(frame,[.037,2.30,.027],[x-.035*Math.sign(x),1.2,.14],cream);}
 box(frame,[1.78,.22,.27],[0,2.36,0],wood);box(frame,[1.46,.05,.04],[0,2.39,.16],navy);
 for(let i=0;i<11;i++)ellipsoid(frame,[.028,.043,.013],[-.65+i*.13,2.39,.19],cream);
 // The vestibule has real depth: a shadowed floor, textile back and warm interior light.
 box(frame,[1.48,2.25,.04],[0,1.12,-.36],plain(0x3a2a22));cloth(frame,1.41,2.12,[0,1.1,-.33],M.rug,0,.025);
 box(frame,[1.5,.06,.82],[0,.04,-.22],darkWood);
 const door=group(frame,[-.69,0,.035]);door.userData.animated=true;door.rotation.y=-.16;
 box(door,[1.36,2.25,.105],[.68,1.14,0],red);
 for(const x of [.06,1.30])box(door,[.055,2.18,.025],[x,1.14,.07],cream);
 for(const y of [.06,1.12,2.22])box(door,[1.3,.052,.025],[.68,y,.07],cream);
 for(const y of [.59,1.68]){
  box(door,[1.12,.89,.035],[.68,y,.075],navy);box(door,[.98,.76,.045],[.68,y,.095],wood);
  box(door,[.89,.67,.05],[.68,y,.115],red);
  const ornament=group(door,[.68,y,.152]);
  for(const sx of [-1,1])for(const sy of [-1,1]){
   tube(ornament,[[0,sy*.27,0],[sx*.18,sy*.28,0],[sx*.29,sy*.14,0],[sx*.14,sy*.06,0],[sx*.13,sy*.16,0],[sx*.22,sy*.17,0]],.012,cream);
   ellipsoid(ornament,[.02,.027,.013],[sx*.34,sy*.24,0],cream);
  }
  for(let i=0;i<8;i++){const a=i*Math.PI/4;ellipsoid(ornament,[.025,.065,.014],[Math.sin(a)*.065,Math.cos(a)*.065,.008],cream,[0,0,-a]);}
  ellipsoid(ornament,[.033,.033,.018],[0,0,.02],M.brass);
 }
 for(const y of [.43,1.90]){box(door,[.18,.10,.02],[.06,y,.11],M.iron);for(const x of [.025,.12])ellipsoid(door,[.014,.014,.008],[x,y,.13],M.brass);}
 torus(door,.058,.012,[1.18,1.14,.15],M.brass,[0,0,0]);box(door,[.10,.17,.018],[1.18,1.14,.12],M.brass);
 box(ger,[1.95,.12,.61],[0,.015,3.72],wood);rug(ger,1.86,1.75,[.02,-.043,4.28],-.025);
 register(ger,'entrance','进入 studio','exterior');
 const props=group(parent);props.userData.animated=true;
 const chest=group(props,[-3.15,-.06,2.25],.12);
 box(chest,[1.21,.66,.74],[0,.33,0],darkWood);box(chest,[1.25,.09,.78],[0,.7,0],wood);
 box(chest,[1.06,.48,.035],[0,.34,.38],wood);for(const x of [-.47,.47]){box(chest,[.05,.63,.76],[x,.34,0],M.leather);for(let j=0;j<5;j++)ellipsoid(chest,[.014,.014,.012],[x,.12+j*.11,.40],M.brass);}
 for(let i=0;i<3;i++){const ox=(i-1)*.27;for(const s of [-1,1])tube(chest,[[ox,.16,.405],[ox+s*.10,.24,.405],[ox+s*.075,.43,.405],[ox,.48,.405]],.007,cream);}
 torus(chest,.048,.011,[0,.52,.42],M.brass,[0,0,0]);
 // Buckets have staves, rim thickness, hoops, and curved handles.
 function bucket(x,z,size=1){const g=group(props,[x,-.065,z],.2);g.scale.setScalar(size);
  cylinder(g,.25,.21,.40,[0,.2,0],wood,[0,0,0],36);cylinder(g,.222,.222,.012,[0,.405,0],darkWood);
  for(const y of [.07,.31])torus(g,.21+y*.10,.014,[0,y,0],M.iron);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;rod(g,[Math.sin(a)*.214,.015,Math.cos(a)*.214],[Math.sin(a)*.252,.40,Math.cos(a)*.252],.004,ropeMat);}
  torus(g,.239,.014,[0,.41,0],wood);tube(g,[[-.25,.34,0],[-.20,.66,0],[.18,.67,0],[.25,.34,0]],.014,M.iron);return g;
 }
 bucket(2.3,3.0,1);bucket(2.75,3.05,.73);bucket(-3.78,1.9,.82);
 const kettle=group(props,[-3.30,.70,2.27]);ellipsoid(kettle,[.15,.16,.15],[0,.15,0],M.brass);torus(kettle,.14,.017,[0,.29,0],M.brass);ellipsoid(kettle,[.11,.025,.11],[0,.31,0],M.brass);ellipsoid(kettle,[.025,.03,.025],[0,.35,0],darkWood);tube(kettle,[[.11,.16,0],[.21,.22,0],[.24,.30,0]],.028,M.brass);tube(kettle,[[-.12,.18,0],[-.2,.42,0],[.11,.43,0],[.13,.22,0]],.014,M.iron);
 const drying=group(props,[3.60,-.07,1.25],-.2);for(const x of [-.56,.56]){rod(drying,[x,0,0],[x,1.30,0],.03,darkWood);ellipsoid(drying,[.038,.055,.038],[x,1.33,0],wood);}rod(drying,[-.68,1.12,0],[.68,1.12,0],.028,wood);
 cloth(drying,.78,1.03,[0,.65,.028],M.rug,0,.026);cloth(drying,.78,.47,[0,.89,-.05],M.rug,0,.019);
 for(let i=0;i<25;i++)tube(drying,[[-.37+i*.031,.15,.03],[-.37+i*.031,.08+random()*.025,.035]],.004,M.paper);
 // Sun-bleached stones make the threshold feel grounded.
 for(let i=0;i<7;i++){const x=(i-3)*.48;ellipsoid(props,[.24,.045,.16],[x,-.04,5.23+Math.sin(i)*.15],plain(0xa4a494),[0,random()*3,.1]);}
 batch(props);batch(ger);
 return {door,landscape,ger};
}
