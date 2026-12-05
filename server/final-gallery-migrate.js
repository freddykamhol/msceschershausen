import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import https from 'https';
import sharp from 'sharp';

const dbFile = 'data/db.json';
const uploadsBase = 'uploads/gallery';
let db = JSON.parse(readFileSync(dbFile, 'utf-8'));

const galleries = JSON.parse(readFileSync('/tmp/galleries-list.json', 'utf-8'));

// Category ID mapping (clean slugs without month)
const catIdMap = {
 'Grünkohlwanderung 2024': 'gruenkohl-2024',
 'Kartoffelbraten 2024': 'kartoffelbraten-2024',
 'Jahreshauptversammlung 2024': 'jhv-2024',
 'Grünkohlwanderung 2025': 'gruenkohl-2025',
 'Spargelfahrt 2025': 'spargel-2025',
};

function download(url) {
 return new Promise((resolve, reject) => {
 https.get(url, { timeout: 15000 }, (res) => {
 if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}`)); res.resume(); return; }
 const chunks = [];
 res.on('data', c => chunks.push(c));
 res.on('end', () => resolve(Buffer.concat(chunks)));
 }).on('error', reject);
 });
}

async function optimize(buf, dir, name) {
 if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
 const webp = name.replace(/\.[^.]+$/, '') + '.webp';
 const out = join(dir, webp);
 if (existsSync(out)) return `/uploads/gallery/${dir.split('/').pop()}/${webp}`;
 try {
 await sharp(buf).resize(1920, 1080, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toFile(out);
 } catch(e) {
 // Fallback: copy original if sharp fails (e.g. corrupt file)
 console.log(` sharp failed for ${name}: ${e.message}, skipping`);
 return null;
 }
 return `/uploads/gallery/${dir.split('/').pop()}/${webp}`;
}

async function main() {
 const newGallery = [];
 
 for (const g of galleries) {
 const title = g.gallery_title || '';
 const catId = catIdMap[title] || title.toLowerCase().replace(/[^a-z0-9]/g, '-');
 const items = g.multiple_gallery || [];
 const dir = join(uploadsBase, catId);
 
 console.log(`\n${title} (${items.length} images) -> ${catId}`);
 
 const images = [];
 let ok = 0, fail = 0;
 
 for (let i = 0; i < items.length; i++) {
 const item = items[i];
 const url = item.url || '';
 if (!url) { fail++; continue; }
 
 const fname = url.split('/').pop().split('?')[0];
 try {
 const buf = await download(url);
 const relUrl = await optimize(buf, dir, fname);
 if (relUrl) {
 images.push({ id: `${catId}-${i}`, url: relUrl, title: '', uploadedAt: new Date().toISOString() });
 ok++;
 } else {
 fail++;
 }
 } catch(e) {
 fail++;
 if (fail <= 3) console.log(` FAIL ${fname}: ${e.message}`);
 }
 
 if ((i+1) % 20 === 0) console.log(` ${ok}/${items.length} (${fail} fail)`);
 }
 
 console.log(` DONE: ${ok} ok, ${fail} fail`);
 
 newGallery.push({
 id: catId,
 title: title,
 name: title,
 cover: images.length > 0 ? images[0].url : '',
 images
 });
 }
 
 db.gallery = newGallery;
 writeFileSync(dbFile, JSON.stringify(db, null, 2));
 
 console.log('\n=== FINAL GALLERY ===');
 db.gallery.forEach(c => console.log(` ${c.title}: ${c.images.length} Bilder`));
 const total = db.gallery.reduce((sum, c) => sum + c.images.length, 0);
 console.log(`\nTotal: ${total} Bilder in ${db.gallery.length} Kategorien`);
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
