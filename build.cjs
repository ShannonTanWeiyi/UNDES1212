const fs=require('fs'),path=require('path'),esbuild=require('esbuild');
const root=__dirname,assets={};
function include(file){const ext=path.extname(file),mime=ext==='.jpg'?'image/jpeg':ext==='.png'?'image/png':ext==='.glb'?'model/gltf-binary':'application/octet-stream';assets['assets/'+file]='data:'+mime+';base64,'+fs.readFileSync(path.join(root,'assets',file)).toString('base64');}
for(const file of fs.readdirSync(path.join(root,'assets')).filter(x=>x.endsWith('.jpg')))include(file);
for(const file of fs.readdirSync(path.join(root,'assets/nature')).filter(x=>/\.(jpg|hdr|png|glb)$/.test(x)))include('nature/'+file);
for(const file of ['cow.glb','sheep.glb'])include('pets/'+file);
include('interior/horse-realtime.glb');
fs.writeFileSync(path.join(root,'assets-embedded.js'),'window.UNDES_ASSETS='+JSON.stringify(assets)+';');
esbuild.buildSync({entryPoints:[path.join(root,'src/main.js')],nodePaths:require.resolve.paths('three'),bundle:true,format:'iife',target:'es2020',minify:true,outfile:path.join(root,'exterior.bundle.js')});
console.log('UNDES 三维外景已更新。');
