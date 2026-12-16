import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = '.amplify-hosting';
const compute = join(output, 'compute/default');
const assets = join(output, 'static');
const version = JSON.parse(await readFile('node_modules/next/package.json', 'utf8')).version;
await rm(output, { recursive: true, force: true });
await mkdir(compute, { recursive: true });
await cp('.next/standalone', compute, { recursive: true, verbatimSymlinks: true });
await cp('public', assets, { recursive: true });
await cp('.next/static', join(assets, '_next/static'), { recursive: true });
// Next's image optimizer also reads public images from disk.
await cp('public', join(compute, 'public'), { recursive: true });

// Forward only the two public origins needed during server rendering.
const origins = { SITE_URL: process.env.SITE_URL, BE_URL: process.env.BE_URL };
await writeFile(
  join(compute, 'start.cjs'),
  'Object.assign(process.env, ' +
    JSON.stringify({ ...origins, HOSTNAME: '0.0.0.0', PORT: '3000' }) +
    ');\nrequire("./server.js");\n',
);
const directories = await readdir('public', { withFileTypes: true });
const paths = ['_next/static', ...directories.filter((d) => d.isDirectory()).map((d) => d.name)];
const manifest = {
  version: 1,
  framework: { name: 'next.js', version },
  routes: [
    ...paths.map((path) => ({ path: '/' + path + '/*', target: { kind: 'Static' } })),
    { path: '/*', target: { kind: 'Compute', src: 'default' } },
  ],
  computeResources: [{ name: 'default', runtime: 'nodejs24.x', entrypoint: 'start.cjs' }],
};
await writeFile(join(output, 'deploy-manifest.json'), JSON.stringify(manifest, null, 2));
