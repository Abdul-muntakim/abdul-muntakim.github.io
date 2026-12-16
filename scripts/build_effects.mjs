import { build } from 'esbuild';

await build({
  entryPoints: ['src/effects.js'],
  outfile: 'effects.js',
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  legalComments: 'eof',
});

for (const name of ['hero3d', 'concept3d']) {
  await build({
    entryPoints: [`src/${name}.js`],
    outfile: `${name}.js`,
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    legalComments: 'eof',
  });
}
