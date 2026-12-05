import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import https from 'https';
import sharp from 'sharp';

const serverDir = '/Users/fkaramazmy/Desktop/Projekte/msceschershausen/server';
const dbFile = join(serverDir, 'data', 'db.json');
const uploadsBase = join(serverDir, 'uploads', 'gallery');

let db = JSON.parse(readFileSync(dbFile, 'utf-8'));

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
 await sharp(buf).resize(1920, 1080, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toFile(out);
 return `/uploads/gallery/${dir.split('/').pop()}/${webp}`;
}

async function migrateCategory(catId, title, urls) {
 const dir = join(uploadsBase, catId);
 if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
 const images = [];
 let ok = 0, fail = 0;
 for (let i = 0; i < urls.length; i++) {
 const fname = urls[i].split('/').pop().split('?')[0];
 try {
 const buf = await download(urls[i]);
 const url = await optimize(buf, dir, fname);
 images.push({ id: `${catId}-${i}`, url, title: '', uploadedAt: new Date().toISOString() });
 ok++;
 } catch(e) { fail++; console.log(` FAIL ${fname}: ${e.message}`); }
 if ((i+1) % 20 === 0) console.log(` ${catId}: ${ok}/${urls.length} (${fail} fail)`);
 }
 console.log(` ${catId} DONE: ${ok} ok, ${fail} fail`);
 return { id: catId, title, name: title, cover: images[0]?.url || '', images };
}

async function main() {
 // Fetch page HTML
 const html = await new Promise((res, rej) => {
 https.get('https://www.msc-eschershausen.de/?page_id=143', { timeout: 15000 }, r => {
 let d=''; r.on('data', c => d+=c); r.on('end', () => res(d));
 }).on('error', rej);
 });

 // Extract ALL unique image URLs per upload path
 const allUrls = new Set();
 const re = /(?:src|data-src|href)=["']([^"'>]*(?:\.jpg|\.jpeg|\.png|\.webp|\.gif)[^"'>]*)["']/gi;
 let m;
 while ((m = re.exec(html)) !== null) {
 if (m[1].includes('msc-eschershausen.de')) allUrls.add(m[1].split('?')[0]);
 }

 const byPath = {};
 for (const u of allUrls) {
 const pm = u.match(/\/uploads\/(\d{4})\/(\d{2})\//);
 if (pm) {
 const key = `${pm[1]}-${pm[2]}`;
 if (!byPath[key]) byPath[key] = [];
 byPath[key].push(u);
 }
 }

 console.log('Found paths:', Object.keys(byPath).map(k => `${k}(${byPath[k].length})`).join(', '));

 // Map paths to category names
 const catMap = {
 '2025-02': { id: 'gruenkohl-2025', title: 'Grünkohlwanderung 2025' },
 '2025-06': { id: 'spargel-2025', title: 'Spargelfahrt 2025' },
 };

 // Search for 2024 categories in page content - look for headings/text near images
 const textContent = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
 const has2024Gruenkohl = /grünkohl.*2024|2024.*grünkohl/i.test(textContent);
 const has2024Kartoffel = /kartoffel.*2024|2024.*kartoffel/i.test(textContent);
 const has2024JHV = /jahreshauptversammlung.*2024|2024.*jahreshauptversammlung|hauptversammlung.*2024/i.test(textContent);
 console.log('2024 categories detected in text:', { has2024Gruenkohl, has2024Kartoffel, has2024JHV });

 // Check WP media library for 2024 uploads
 const mediaUrl = 'https://www.msc-eschershausen.de/index.php?rest_route=/wp/v2/media&per_page=100&after=2024-01-01T00:00:00&before=2024-12-31T23:59:59';
 let media2024 = [];
 try {
 const mData = await new Promise((res, rej) => {
 https.get(mediaUrl, { timeout: 15000 }, r => {
 let d=''; r.on('data', c => d+=c); r.on('end', () => res(d));
 }).on('error', rej);
 });
 media2024 = JSON.parse(mData);
 console.log(`WP Media 2024: ${media2024.length} items`);
 } catch(e) { console.log('WP Media fetch failed:', e.message); }

 // Group 2024 media by month
 const media2024ByMonth = {};
 for (const item of media2024) {
 const src = item.source_url || item.guid?.rendered || '';
 if (!src) continue;
 const pm = src.match(/\/uploads\/2024\/(\d{2})\//);
 if (pm) {
 const mon = pm[1];
 if (!media2024ByMonth[mon]) media2024ByMonth[mon] = [];
 media2024ByMonth[mon].push(src);
 }
 }
 console.log('2024 media by month:', Object.entries(media2024ByMonth).map(([k,v]) => `${k}(${v.length})`).join(', '));

 // Build final category list
 const categories = [];

 // 2025 categories from page
 for (const [pathKey, catInfo] of Object.entries(catMap)) {
 if (byPath[pathKey]) {
 categories.push(await migrateCategory(catInfo.id, catInfo.title, byPath[pathKey]));
 }
 }

 // 2024 categories from WP media
 const cat2024Map = {
 '01': { id: 'gruenkohl-2024', title: 'Grünkohlwanderung 2024' },
 '02': { id: 'gruenkohl-2024-feb', title: 'Grünkohlwanderung Februar 2024' },
 '10': { id: 'kartoffelbraten-2024', title: 'Kartoffelbraten 2024' },
 '11': { id: 'jhv-2024', title: 'Jahreshauptversammlung 2024' },
 '03': { id: 'maerz-2024', title: 'März 2024' },
 '04': { id: 'april-2024', title: 'April 2024' },
 '05': { id: 'mai-2024', title: 'Mai 2024' },
 '06': { id: 'juni-2024', title: 'Juni 2024' },
 '07': { id: 'juli-2024', title: 'Juli 2024' },
 '08': { id: 'august-2024', title: 'August 2024' },
 '09': { id: 'september-2024', title: 'September 2024' },
 '12': { id: 'dezember-2024', title: 'Dezember 2024' },
 };

 for (const [mon, urls] of Object.entries(media2024ByMonth)) {
 if (urls.length < 3) continue; // Skip logo-only months
 const info = cat2024Map[mon] || { id: `2024-${mon}`, title: `Galerie 2024-${mon}` };
 categories.push(await migrateCategory(info.id, info.title, urls));
 }

 db.gallery = categories;
 writeFileSync(dbFile, JSON.stringify(db, null, 2));
 console.log('\n=== FINAL ===');
 db.gallery.forEach(c => console.log(` ${c.title}: ${c.images.length} Bilder`));
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
