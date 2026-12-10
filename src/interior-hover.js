import * as THREE from 'three';

// Each complete object owns its materials; shared room materials stay untouched.
export function installFurnitureShimmer(groups){
 for(const group of Object.values(groups)){
  const bounds=new THREE.Box3().setFromObject(group),size=bounds.getSize(new THREE.Vector3());
  const uniforms={uArchiveHover:{value:0},uArchiveTime:{value:0},uArchiveStill:{value:0},uArchiveMin:{value:bounds.min.clone()},uArchiveSize:{value:size.max(new THREE.Vector3(.01,.01,.01))}};
  group.userData.shimmer=uniforms;
  group.traverse(object=>{
   if(!object.isMesh)return;
   const upgrade=original=>{
    const material=original.clone(),previous=original.onBeforeCompile;
    material.onBeforeCompile=(shader,renderer)=>{
     previous.call(material,shader,renderer);Object.assign(shader.uniforms,uniforms);
     shader.vertexShader='varying vec3 vArchivePosition;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvArchivePosition = (modelMatrix * vec4(transformed, 1.0)).xyz;');
     shader.fragmentShader='varying vec3 vArchivePosition;\nuniform float uArchiveHover, uArchiveTime, uArchiveStill;\nuniform vec3 uArchiveMin, uArchiveSize;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 archiveP = (vArchivePosition - uArchiveMin) / uArchiveSize;
      float archiveBand = mix(fract(uArchiveTime * .65) * 1.65 - .25, .55, uArchiveStill);
      float archiveDistance = abs(archiveP.y + archiveP.x * .24 - archiveBand);
      float archiveShine = exp(-pow(archiveDistance / .10, 2.0));
      float archivePulse = mix(.8 + .2 * sin(uArchiveTime * 4.0), .8, uArchiveStill);
      outgoingLight += vec3(1.0, .84, .57) * uArchiveHover * (.12 + archiveShine * .9) * archivePulse;
      #include <opaque_fragment>
     `);
    };
    material.customProgramCacheKey=()=>original.type+'-undes-furniture-shimmer-r11';
    return material;
   };
   object.material=Array.isArray(object.material)?object.material.map(upgrade):upgrade(object.material);
  });
 }
}
