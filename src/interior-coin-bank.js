import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const storageKey = 'undes-kendo-bank-coins';
const shelfCameraMaterial = /Coated blue lens glass|Soft black camera leather|Warm ivory camera shell|Blue cloth binding|Cream paper edges|Rainbow stripe [0-4]|Brushed cartridge aluminium/;
const slotHeight = .535;
const slotDepth = -.045;

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function tube(parent, points, radius, material, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed);
  mesh(parent, new THREE.TubeGeometry(curve, closed ? 72 : 22, radius, 8, closed), material);
}

function padding(parent, outline, material, z) {
  const part = mesh(parent, new THREE.ExtrudeGeometry(outline, {
    depth:.026, bevelEnabled:true, bevelThickness:.016, bevelSize:.013, bevelSegments:3, curveSegments:12
  }), material, 0, 0, z);
  return part;
}

function helmet(group) {
  const navy = new THREE.MeshStandardMaterial({color:0x263451,roughness:.82});
  const seam = new THREE.MeshStandardMaterial({color:0x3a4863,roughness:.75});
  const edge = new THREE.MeshStandardMaterial({color:0x171c25,roughness:.69});
  const face = new THREE.MeshStandardMaterial({color:0x0d1219,roughness:.92});
  const steel = new THREE.MeshStandardMaterial({color:0x818c99,metalness:.74,roughness:.34});
  const crown = mesh(group, new THREE.SphereGeometry(1,40,28), navy, 0,.265,-.045);
  crown.scale.set(.24,.265,.216);

  const guard = new THREE.Shape();
  guard.moveTo(.115,.245);
  guard.quadraticCurveTo(.205,.25,.24,.16);
  guard.quadraticCurveTo(.282,.091,.37,.046);
  guard.quadraticCurveTo(.335,.007,.228,.018);
  guard.quadraticCurveTo(.15,.022,.11,.078);
  guard.closePath();
  for (const side of [-1, 1]) {
    const wing = padding(group, guard, navy, .013);
    wing.scale.x = side;
    wing.rotation.y = side * .12;
    tube(group, [[.144,.197,.048],[.194,.152,.048],[.237,.087,.042],[.317,.045,.025]]
      .map(([x,y,z]) => new THREE.Vector3(x*side,y,z)), .006, seam);
  }
  const bib = new THREE.Shape();
  bib.moveTo(-.105,.179);
  bib.quadraticCurveTo(-.093,.092,-.077,.036);
  bib.quadraticCurveTo(0,.001,.077,.036);
  bib.quadraticCurveTo(.093,.092,.105,.179);
  bib.closePath();
  padding(group, bib, navy, .134);
  for (const y of [.048,.072,.096]) {
    tube(group, [
      new THREE.Vector3(-.054,y,.171), new THREE.Vector3(0,y-.004,.175), new THREE.Vector3(.054,y,.171)
    ], .004, seam);
  }

  const grilleCenter = .293;
  const grilleWidth = .172;
  const grilleHeight = .203;
  const shadow = mesh(group, new THREE.SphereGeometry(1,36,22), face, 0,grilleCenter,.135);
  shadow.scale.set(grilleWidth,grilleHeight,.084);
  const rim = Array.from({length:40}, (_, i) => {
    const a = i / 40 * Math.PI * 2;
    return new THREE.Vector3(grilleWidth*Math.cos(a),grilleCenter+grilleHeight*Math.sin(a),.193+.022*Math.cos(a*2));
  });
  tube(group, rim, .022, edge, true);
  tube(group, rim.map(p=>p.clone().multiply(new THREE.Vector3(.91,1,1)).add(new THREE.Vector3(0,0,.009))), .008, steel, true);
  for (let row = -4; row <= 4; row++) {
    const y = row * .039;
    const half = (grilleWidth-.014) * Math.sqrt(1-(y / grilleHeight)**2);
    const z = .204 - .02 * Math.abs(y / grilleHeight);
    tube(group, [
      new THREE.Vector3(-half,grilleCenter+y,z),
      new THREE.Vector3(0,grilleCenter+y,z+.042),
      new THREE.Vector3(half,grilleCenter+y,z)
    ], .008, steel);
  }
  tube(group, [-1,-.55,0,.55,1].map(t=>new THREE.Vector3(
    0,grilleCenter+t*(grilleHeight-.01),.254-.054*t*t
  )), .011, steel);
  mesh(group, new RoundedBoxGeometry(.163,.02,.043,2,.008), edge, 0,slotHeight-.008,slotDepth);
  mesh(group, new RoundedBoxGeometry(.133,.003,.022,1,.001), face, 0,slotHeight+.004,slotDepth);
}

function createCoin() {
  const coin = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({color:0xd2a044,metalness:.64,roughness:.29});
  const inset = new THREE.MeshStandardMaterial({color:0xf8ce71,metalness:.58,roughness:.32});
  const disc = mesh(coin, new THREE.CylinderGeometry(.062,.062,.014,40), gold);
  disc.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    mesh(coin, new THREE.TorusGeometry(.047,.003,6,32), inset, 0,0,.008*side);
    mesh(coin, new RoundedBoxGeometry(.009,.035,.003,1,.001), inset, 0,0,.009*side);
  }
  return coin;
}

export class InteriorCoinBank {
  constructor(room) {
    const cameras = [];
    room.traverse(part => {
      if (part.isMesh && part.userData.hotspot === 'shelf' && shelfCameraMaterial.test(part.userData.name || part.name)) cameras.push(part);
    });
    cameras.forEach(part => part.removeFromParent());
    const base = new THREE.Group();
    // Center of the camera cubby in the baked room model.
    base.position.set(-2.79,1.475,-2.77);
    base.rotation.y = .66;
    room.add(base);
    helmet(base);
    base.traverse(part => {
      if (part.isMesh) Object.assign(part.userData,{component:'coinBank',hotspot:'coinBank',hoverGroup:'coinBank'});
    });
    this.base = base;
    this.coin = createCoin();
    this.coin.visible = false;
    // The animation group sits outside the raycastable room meshes.
    this.remaining = 0;
    this.time = 0;
    this.count = 0;
    try {
      const saved = Number(localStorage.getItem(storageKey));
      if (Number.isSafeInteger(saved) && saved > 0) this.count = saved;
    } catch {}
  }

  attach(scene) {
    const holder = new THREE.Group();
    this.base.updateWorldMatrix(true, false);
    this.base.matrixWorld.decompose(holder.position, holder.quaternion, holder.scale);
    holder.add(this.coin);
    scene.add(holder);
  }

  deposit(reduced) {
    this.count++;
    try { localStorage.setItem(storageKey, String(this.count)); } catch {}
    if (!reduced) {
      this.remaining++;
      this.update(0);
    }
    return this.count;
  }

  update(dt) {
    if (!this.remaining) return;
    const duration = .95;
    this.time += dt;
    if (this.time >= duration) {
      this.time -= duration;
      this.remaining--;
      if (!this.remaining) {
        this.time = 0;
        this.coin.visible = false;
        return;
      }
    }
    const t = this.time / duration;
    const fall = THREE.MathUtils.smoothstep(t, .3, 1);
    const spin = THREE.MathUtils.smoothstep(t, 0, .8);
    this.coin.position.set(-.12 * (1 - fall), slotHeight+.30*(1-fall)-.075*fall, slotDepth+.035*(1-fall));
    this.coin.rotation.set(.25*Math.sin(Math.PI*spin), spin*Math.PI*2, -.19*(1-spin));
    this.coin.visible = true;
  }

  get state() { return {count:this.count, pending:this.remaining, progress:this.time, visible:this.coin.visible}; }
}
