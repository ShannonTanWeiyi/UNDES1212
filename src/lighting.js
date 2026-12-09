import * as T from 'three';

// Measured from the upper hemisphere of the shipped CC0 HDRs, in Three's
// equirectangular convention. Cloudy skies have no disc: their direction is
// the weighted bright-cloud centroid, used only as a soft directional fill.
const measured={
 morning:[.612530,.788494,.055528],sunset:[.810119,.044175,.584599],
 sunny:[.714551,.470043,.518147],snow:[.779548,.383677,.495072]
};
export function skyOrientation(id,direction){
 const from=new T.Vector3(...measured[id]).normalize(),to=new T.Vector3(...direction).normalize();
 // Yaw first so clouds keep their horizon. Only sunset gains a small elevation
 // adjustment, because the original 2.5° solar disc sits below the local hills.
 const yaw=Math.atan2(to.x,to.z)-Math.atan2(from.x,from.z),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 const aligned=from.clone().applyQuaternion(q),tilt=new T.Quaternion().setFromUnitVectors(aligned,to);
 return new T.Euler().setFromQuaternion(tilt.multiply(q));
}
export function makeIndirectSky(hdr){
 // Keep the HDR sky for display, but separate direct solar energy from IBL.
 // Otherwise its unshadowed solar hotspot fills in the actual sun shadows.
 const texture=hdr.clone(),data=hdr.image.data.slice();
 let total=0,count=0;
 for(let i=0;i<data.length/2;i+=4){const r=T.DataUtils.fromHalfFloat(data[i]),g=T.DataUtils.fromHalfFloat(data[i+1]),b=T.DataUtils.fromHalfFloat(data[i+2]);total+=.2126*r+.7152*g+.0722*b;count++;}
 const limit=Math.max(4,total/count*6);
 for(let i=0;i<data.length;i+=4){
  const rgb=[0,1,2].map(c=>T.DataUtils.fromHalfFloat(data[i+c])),l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  if(l>limit)for(let c=0;c<3;c++)data[i+c]=T.DataUtils.toHalfFloat(rgb[c]*limit/l);
 }
 // Texture.clone() shares its Source; isolate it so the displayed solar disc
 // is not accidentally clamped along with the indirect-light texture.
 texture.source=new T.Source({...hdr.image,data});texture.needsUpdate=true;return texture;
}
