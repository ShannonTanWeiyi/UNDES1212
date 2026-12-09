import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {M,random} from './materials.js';
export const v=p=>new T.Vector3(...p);
export function group(parent,p=[0,0,0],ry=0){const g=new T.Group();g.position.set(...p);g.rotation.y=ry;parent.add(g);return g;}
export function mesh(parent,geo,mat,p=[0,0,0],r=[0,0,0]){const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
export function box(parent,size,p,mat=M.wood,r=[0,0,0],round=.025){return mesh(parent,round?new RoundedBoxGeometry(...size,2,round):new T.BoxGeometry(...size),mat,p,r);}
export function ellipsoid(parent,size,p,mat=M.wood,r=[0,0,0]){const m=mesh(parent,new T.SphereGeometry(1,24,16),mat,p,r);m.scale.set(...size);return m;}
export function cylinder(parent,rt,rb,h,p,mat=M.wood,r=[0,0,0],segments=24){return mesh(parent,new T.CylinderGeometry(rt,rb,h,segments),mat,p,r);}
export function torus(parent,r,t,p,mat=M.wood,rot=[Math.PI/2,0,0],arc=Math.PI*2){return mesh(parent,new T.TorusGeometry(r,t,8,64,arc),mat,p,rot);}
export function rod(parent,a,b,r,mat=M.wood,rb=r){const av=v(a),bv=v(b);const m=cylinder(parent,r,rb,av.distanceTo(bv),av.clone().add(bv).multiplyScalar(.5).toArray(),mat);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return m;}
export function beam(parent,a,b,width=.075,depth=.04,mat=M.timber){const av=v(a),bv=v(b);const m=box(parent,[width,av.distanceTo(bv),depth],av.clone().add(bv).multiplyScalar(.5).toArray(),mat,[0,0,0],.012);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),bv.sub(av).normalize());return m;}
export function tube(parent,points,r,mat=M.wood){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)),24,r,7,false),mat);}
export function arcBeam(parent,r,y,start,angle,mat=M.timber,width=.1){const pts=[];for(let i=0;i<=64;i++){const a=start+angle*i/64;pts.push([Math.sin(a)*r,y,Math.cos(a)*r]);}return tube(parent,pts,width,mat);}
export function cloth(parent,w,d,p,mat=M.cloth,rx=-Math.PI/2,wrinkle=.025){const geo=new T.PlaneGeometry(w,d,50,40);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,Math.sin(x*10+y*3)*Math.sin(y*9)*wrinkle+Math.sin(y*4+x)*wrinkle*.5);}geo.computeVertexNormals();return mesh(parent,geo,mat,p,[rx,0,0]);}
export function cushion(parent,size,p,mat=M.cloth,r=[0,0,0]){
 const g=group(parent,p);g.rotation.set(...r);const m=mesh(g,new T.SphereGeometry(1,32,24),mat);
 const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){for(const [axis,n] of [['X',0],['Y',1],['Z',2]]){const val=a[`get${axis}`](i);a[`set${axis}`](i,Math.sign(val)*Math.pow(Math.abs(val),.45)*size[n]*.5);}}m.geometry.computeVertexNormals();
 const pts=[];for(let i=0;i<=64;i++){const t=i*Math.PI/32;pts.push([Math.sign(Math.cos(t))*Math.pow(Math.abs(Math.cos(t)),.45)*size[0]*.5,0,Math.sign(Math.sin(t))*Math.pow(Math.abs(Math.sin(t)),.45)*size[2]*.5]);}tube(g,pts,.009,M.paper);return g;
}
export function rug(parent,w,d,p,rotation=0){const g=group(parent,p,rotation);box(g,[w,.035,d],[0,.01,0],M.rug,[0,0,0],.015);cloth(g,w,d,[0,.04,0],M.rug,-Math.PI/2,.008);for(const side of [-1,1])for(let i=0;i<80;i++){const x=-w/2+w*i/79;rod(g,[x,.025,side*d/2],[x+(random()-.5)*.035,.018,side*(d/2+.09+random()*.08)],.006,M.paper);}return g;}
// Batch rigid details without flattening articulated parts or the 3D scene.
export function batch(root){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map(),remove=[];
 root.traverse(o=>{if(!o.isMesh||o.userData.keep||Array.isArray(o.material))return;let p=o.parent;while(p&&p!==root){if(p.userData.animated)return;p=p.parent;}const key=o.material.uuid;if(!sets.has(key))sets.set(key,{mat:o.material,geos:[]});let geo=o.geometry.clone();if(geo.index)geo=geo.toNonIndexed();for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k);geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));sets.get(key).geos.push(geo);remove.push(o);});
 remove.forEach(o=>o.removeFromParent());for(const {mat,geos} of sets.values()){const geo=mergeGeometries(geos);if(geo)mesh(root,geo,mat);}return root;
}
