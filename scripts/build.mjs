import { copyFile, mkdir } from 'node:fs/promises';

const lenis = new URL('../node_modules/lenis/', import.meta.url);
const vendor = new URL('../vendor/lenis/', import.meta.url);

await mkdir(vendor, { recursive: true });
await Promise.all([
  ['dist/lenis.mjs', 'lenis.mjs'],
  ['dist/lenis.mjs.map', 'lenis.mjs.map'],
  ['dist/lenis.css', 'lenis.css'],
  ['LICENSE', 'LICENSE'],
].map(([source, destination]) => copyFile(new URL(source, lenis), new URL(destination, vendor))));
