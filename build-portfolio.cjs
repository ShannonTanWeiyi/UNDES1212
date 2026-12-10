const path=require('path'),esbuild=require('esbuild');
esbuild.buildSync({entryPoints:[path.join(__dirname,'src/portfolio/index.jsx')],nodePaths:require.resolve.paths('three'),bundle:true,format:'iife',target:'es2020',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},minify:true,legalComments:'eof',outfile:path.join(__dirname,'portfolio.bundle.js')});
console.log('Portfolio interactions built locally (React + existing Three.js version).');
