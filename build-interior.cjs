const fs=require('fs'),path=require('path'),esbuild=require('esbuild'),zlib=require('node:zlib');
const dir=__dirname,assets={};
for(const name of ['room-live','cat-realtime','orange-realtime'])assets[name]=zlib.gzipSync(fs.readFileSync(path.join(dir,'assets/interior',name+'.glb')),{level:9}).toString('base64');
fs.writeFileSync(path.join(dir,'interior-assets.js'),'window.UNDES_INTERIOR_ENCODING="gzip";window.UNDES_INTERIOR_ASSETS='+JSON.stringify(assets)+';');
esbuild.buildSync({entryPoints:[path.join(dir,'src/interior.js')],nodePaths:require.resolve.paths('three'),bundle:true,format:'iife',target:'es2020',minify:true,outfile:path.join(dir,'interior.bundle.js')});
console.log('Live Blender interior and cats built; exterior unchanged.');
