import * as T from 'three';

let seed=63147;
export function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
export const loading=new T.LoadingManager();
loading.setURLModifier(url=>window.UNDES_ASSETS?.[url]||url);
const loader=new T.TextureLoader(loading);
export const plain=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.75,...props});
function texture(name,color=false,repeat=[1,1]){
  const t=loader.load(`assets/${name}.jpg`);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=8;
  if(color)t.colorSpace=T.SRGBColorSpace;return t;
}
function surface(name,color,repeat,normal=.5,roughness=.85){return plain(color,{map:texture(`${name}-color`,true,repeat),normalMap:texture(`${name}-normal`,false,repeat),normalScale:new T.Vector2(normal,normal),roughness});}
export function canvasMap(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}

// A woven ornament texture, not a substituted image of the room.
const rugMap=canvasMap(1536,2048,(c,w,h)=>{
 c.fillStyle='#713c31';c.fillRect(0,0,w,h);
 function diamond(x,y,r,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();c.fill();}
 function flower(x,y,r,col){c.save();c.translate(x,y);for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillStyle=col;c.beginPath();c.ellipse(0,r*.52,r*.16,r*.4,0,0,Math.PI*2);c.fill();}diamond(0,0,r*.3,'#c8a278');c.restore();}
 const bands=[[20,8,'#c3a47c'],[44,12,'#382f2c'],[78,30,'#a9825d'],[125,12,'#382e2a'],[158,44,'#d0af7d'],[207,12,'#352d29'],[232,7,'#b58d62']];
 for(const [m,l,col] of bands){c.strokeStyle=col;c.lineWidth=l;c.strokeRect(m,m,w-2*m,h-2*m);}
 for(let x=80;x<w-80;x+=64){flower(x,80,23,'#55392f');flower(x,h-80,23,'#55392f');}
 for(let y=80;y<h-80;y+=64){flower(80,y,23,'#55392f');flower(w-80,y,23,'#55392f');}
 for(let x=160;x<w-160;x+=82){diamond(x,158,24,'#6b4033');flower(x,158,18,'#2b3b3d');diamond(x,h-158,24,'#6b4033');flower(x,h-158,18,'#2b3b3d');}
 for(let y=160;y<h-160;y+=82){diamond(158,y,24,'#6b4033');flower(158,y,18,'#2b3b3d');diamond(w-158,y,24,'#6b4033');flower(w-158,y,18,'#2b3b3d');}
 c.strokeStyle='#b59868';c.lineWidth=3;
 for(let y=285;y<h-250;y+=92)for(let x=270;x<w-240;x+=92){const xx=x+(Math.floor(y/92)%2)*34;flower(xx,y,22,'#c2a077');c.beginPath();c.moveTo(xx-30,y-24);c.quadraticCurveTo(xx+30,y-35,xx+45,y+25);c.stroke();diamond(xx+37,y+24,8,'#293e3d');}
 for(const cy of [680,1368]){diamond(w/2,cy,305,'#c3a478');diamond(w/2,cy,280,'#263e41');diamond(w/2,cy,250,'#956544');diamond(w/2,cy,218,'#713c31');for(let i=0;i<12;i++){const a=i*Math.PI/6;flower(w/2+Math.cos(a)*140,cy+Math.sin(a)*140,40,'#c8aa7f');}flower(w/2,cy,105,'#be9663');flower(w/2,cy,58,'#273d3e');}
 // Irregular fading and warp/weft break up the printed appearance.
 for(let i=0;i<180000;i++){const v=random();c.fillStyle=v>.5?'rgba(240,220,180,.035)':'rgba(28,22,16,.035)';c.fillRect(random()*w,random()*h,1+random()*9,1+random()*2);}
 for(let y=0;y<h;y+=3){c.fillStyle=y%6?'#e6ca9f0a':'#1c171613';c.fillRect(0,y,w,1);}
 for(let x=0;x<w;x+=4){c.fillStyle='#e8c99f09';c.fillRect(x,0,1,h);}
});
const linenNormal=texture('linen-normal',false,[6,6]);
export const M={
 wood:surface('wood',0xb69b7b,[1,2],.5,.72),timber:surface('wood',0xc0a181,[.18,1.5],.6,.83),darkWood:surface('wood',0x6d5542,[1,2],.4,.78),
 felt:surface('linen',0xd2c3a8,[8,3],.55,.98),cloth:surface('linen',0xdacdb6,[2,2],.4,.98),blueCloth:surface('linen',0x354856,[2,2],.45,.95),
 leather:surface('leather',0x9b7659,[1,1],.5,.75),floor:surface('floor',0xc5b9a5,[1.5,1.5],.8,.96),
 rug:plain(0xffffff,{map:rugMap,normalMap:linenNormal,normalScale:new T.Vector2(.45,.45),roughness:1,side:T.DoubleSide}),
 brass:plain(0x9e7e4d,{metalness:.72,roughness:.46}),iron:plain(0x35332e,{metalness:.6,roughness:.6}),silver:plain(0xadaca5,{metalness:.8,roughness:.32}),
 black:plain(0x1d201f,{roughness:.65}),cream:plain(0xdac9a9),paper:plain(0xc7b995),blue:plain(0x2d424e),red:plain(0x6f372a),green:plain(0x53604d),
 glass:plain(0x344b50,{metalness:.6,roughness:.14}),warm:plain(0xffdc9b,{emissive:0xffb74d,emissiveIntensity:1.7,roughness:.75})
};
M.felt.side=M.cloth.side=M.blueCloth.side=T.DoubleSide;
M.felt.map=texture('nature/felt-white',true,[6,2]);M.cloth.map=texture('linen-neutral',true,[2,2]);M.blueCloth.map=texture('linen-neutral',true,[2,2]);
M.felt.color.set(0xf4ead5);M.cloth.color.set(0xf1e5d0);
M.wood.map=texture('wood-light',true,[1,2]);M.timber.map=texture('wood-light',true,[.18,1.5]);M.darkWood.map=texture('wood-light',true,[1,2]);
M.wood.color.set(0xe2c3a4);M.timber.color.set(0xe0c6a8);M.darkWood.color.set(0xc8a281);
M.floor.color.set(0xded3bf);M.leather.color.set(0xb99471);
export function furMaterial(kind){
 const colors=kind==='tabby'?['#837a69','#3b3831','#b3a58e']:kind==='orange'?['#ba8450','#96633c','#dfc59b']:['#7d573f','#4f3528','#b08b62'];
 const map=canvasMap(512,512,(c,w,h)=>{c.fillStyle=colors[0];c.fillRect(0,0,w,h);if(kind!=='horse'){
  for(let j=0;j<9;j++){c.strokeStyle=colors[1];c.lineWidth=12+random()*16;c.beginPath();c.moveTo(j*67,0);c.bezierCurveTo(j*67-55,160,j*67+45,340,j*67-30,512);c.stroke();}
 }for(let i=0;i<40000;i++){c.strokeStyle=colors[i%3]+(i%2?'40':'25');c.lineWidth=.5;c.beginPath();const x=random()*w,y=random()*h;c.moveTo(x,y);c.lineTo(x+random()*3,y+3+random()*7);c.stroke();}});
 return plain(0xffffff,{map,roughness:1});
}
