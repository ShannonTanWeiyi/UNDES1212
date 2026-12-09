// Ground coordinates use the Blender room's XY plane. Heights remain in the
// rig. Keep these clear of the furniture and cushions.
const catRoute=[[-1.45,-1.7],[-.65,-2.15],[.35,-2.1],[1.0,-1.6],[.95,-.8],[.25,-1.25],[-.65,-1.35],[-1.4,-1.1]];
export const routes={
 tabby:catRoute,orange:catRoute
};
export const obstacles=[
 {name:'LP 柜',x:-4.02,y:.48,half:[.79,.56],rotation:.17},
 {name:'高窄木书柜',x:-3.22,y:2.65,half:[1.06,.43],rotation:.68},
 {name:'书桌',x:-.25,y:3.96,half:[1.77,.68]},
 {name:'椅子',x:-.2,y:2.8,half:[.45,.45],rotation:-.15},
 {name:'衣帽架',x:3.68,y:2.55,half:[1,.40],rotation:-.32},
 {name:'圣诞树',x:-4.30,y:-2.05,radius:.77},
 {name:'煤炉与防护底座',x:4.22,y:.42,half:[.60,.55],rotation:-.19},
 {name:'大画幅相机',x:3.62,y:-2.78,radius:.46},
 {name:'香薰矮桌',x:-.4,y:-.53,radius:.55},
 {name:'坐垫',x:-1.3,y:.75,half:[.65,.42]},
 {name:'蒙古马鞍',x:2.05,y:2.75,half:[.62,.60],rotation:1.22}
];
