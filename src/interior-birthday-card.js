import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function face(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(512 * height / width);
  const context = canvas.getContext('2d');
  draw(context, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, roughness: .94 }));
}

export function addBirthdayCard(room) {
  const card = new THREE.Group();
  card.name = 'Birthday card on the low table';
  card.position.set(-.72, .527, .66);
  card.rotation.set(-.22, .14, 0, 'YXZ');

  const paper = new THREE.Mesh(new RoundedBoxGeometry(.372, .252, .012, 2, .005),
    new THREE.MeshStandardMaterial({ color: 0xece0c6, roughness: .95 }));
  paper.position.set(0, .185, -.012);
  const cover = face(.36, .24, (ctx, h) => {
    ctx.fillStyle = '#f2e5cb';
    ctx.fillRect(0, 0, 512, h);
    ctx.strokeStyle = '#9c6e45';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 16, 476, h - 32);
    ctx.fillStyle = '#66362e';
    ctx.font = '48px "Songti SC", "Noto Serif CJK SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('生日快乐', 256, 65);
  });
  cover.position.set(0, .185, -.005);

  const envelope = new THREE.Mesh(new RoundedBoxGeometry(.42, .204, .024, 2, .008),
    new THREE.MeshStandardMaterial({ color: 0x713437, roughness: .88 }));
  envelope.position.y = .102;
  const folds = face(.408, .192, (ctx, h) => {
    ctx.fillStyle = '#8a4448';
    ctx.fillRect(0, 0, 512, h);
    ctx.strokeStyle = '#643238';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(15, h - 10);
    ctx.lineTo(256, 60);
    ctx.lineTo(497, h - 10);
    ctx.stroke();
    ctx.fillStyle = '#a75859';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(256, h * .65);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#723339';
    ctx.beginPath();
    ctx.arc(256, h * .60, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d79783';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, h * .60, 19, 0, Math.PI * 2);
    ctx.stroke();
  });
  folds.position.set(0, .102, .013);

  card.add(paper, cover, envelope, folds);
  for (const part of card.children) {
    Object.assign(part.userData, { component:'birthdayCard', hotspot:'birthdayCard', hoverGroup:'birthdayCard' });
  }
  room.add(card);
}
