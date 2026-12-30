#!/usr/bin/env node
// Adds a picture to the library:  npm run add-picture -- fox.png "Forest Fox" 16 "Waldfuchs"
// Only add pictures you may share: the file goes into pictures/ and with it to everyone who opens the app.
import { copyFileSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';

const [file, name, colors = '16', nameDe] = process.argv.slice(2), kind = extname(file || '').toLowerCase();
if (!file || !name || !existsSync(file) || !['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(kind)) {
  console.error('Usage: npm run add-picture -- <png, jpg, webp or svg> "Name" [colors 6-30] ["German name"]');
  process.exit(1);
}
const dir = new URL('../pictures/', import.meta.url), list = new URL('pictures.json', dir);
const id = name.toLowerCase().normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') || 'picture';
copyFileSync(file, new URL(id + kind, dir));
const rest = JSON.parse(readFileSync(list, 'utf8')).filter((p) => p.id !== id);
rest.unshift({ id, name, file: id + kind, colors: Math.min(30, Math.max(6, +colors || 16)), ...(nameDe ? { name_de: nameDe } : {}) });
writeFileSync(list, JSON.stringify(rest, null, 2) + '\n');
console.log(`Added "${name}" as pictures/${id + kind}`);
