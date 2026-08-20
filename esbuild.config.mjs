import * as esbuild from 'esbuild';

await esbuild.build({
  entryPoints: ['src/worker.ts'],
  bundle: true,
  outfile: 'dist/worker.js',
  platform: 'neutral',
  target: 'es2020',
  format: 'esm',
  minify: false,
  sourcemap: true,
});

console.log('Build complete');