import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import https from 'https';
import http from 'http';
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverDir = '/Users/fkaramazmy/Desktop/Projekte/msceschershausen/server';
const dbFile = join(serverDir, 'data', 'db.json');
const uploadsBase = join(serverDir, 'uploads', 'gallery');

// Load current DB
let db;
try {
  db = JSON.parse(readFileSync(dbFile, 'utf-8'));
} catch (e) {
  console.log('Cannot load DB:', e.message);
  process.exit(1);
}

// Fetch all image URLs from the live site
async function fetchPage() {
  return new Promise((resolve, reject) => {
    const url = 'https://www.msc-eschershausen.de/index.php?rest_route=/wp/v2/pages/143';
    https.get(url, { timeout: 15000 }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch(e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function downloadImage(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    client.get(url, { timeout: 10000 }, (res) => {
      if (res.statusCode !== 200) { reject(new Error(`HTTP ${res.statusCode}`)); return; }
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

async function optimizeAndSave(buffer, outputDir, filename) {
  if (!existsSync(outputDir)) mkdirSync(outputDir, { recursive: true });
  const webpName = filename.replace(/\.[^.]+$/, '') + '.webp';
  const outputPath = join(outputDir, webpName);
  await sharp(buffer)
    .resize(1920, 1080, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(outputPath);
  return '/uploads/gallery/' + webpName;
}

async function main() {
  console.log('Fetching gallery page...');
  const page = await fetchPage();
  const content = page.content?.rendered || '';
  
  // Extract all image URLs
  const imgRegex = /(?:src|href)=["']([^"'>]+(?:\.jpg|\.jpeg|\.png|\.webp|\.gif)[^"'>]*)["']/gi;
  const allUrls = [];
  let match;
  while ((match = imgRegex.exec(content)) !== null) {
    const url = match[1];
    if (url.includes('msc-eschershausen.de') && !allUrls.includes(url)) {
      allUrls.push(url);
    }
  }
  
  console.log(`Found ${allUrls.length} unique images`);
  
  // Group by month/category based on URL path
  // URLs look like: .../uploads/2025/02/IMG-....jpg and .../uploads/2025/05/IMG-....jpg
  const categories = {};
  for (const url of allUrls) {
    const dateMatch = url.match(/\/uploads\/(\d{4})\/(\d{2})\//);
    if (dateMatch) {
      const year = dateMatch[1];
      const month = dateMatch[2];
      const key = `${year}-${month}`;
      if (!categories[key]) categories[key] = [];
      categories[key].push(url);
    }
  }
  
  console.log(`Found ${Object.keys(categories).length} categories:`);
  for (const [key, urls] of Object.entries(categories)) {
    console.log(`  ${key}: ${urls.length} images`);
  }
  
  // Create/update gallery categories in DB
  const existingIds = new Set((db.gallery || []).map(g => g.id));
  
  for (const [catKey, urls] of Object.entries(categories)) {
    const catId = `wp-${catKey}`;
    const catTitle = catKey === '2025-02' ? 'Grünkohlwanderung Januar 2025' 
                   : catKey === '2025-05' ? 'Spargelfahrt Mai 2025'
                   : `Galerie ${catKey}`;
    
    const catDir = join(uploadsBase, catId);
    if (!existsSync(catDir)) mkdirSync(catDir, { recursive: true });
    
    const images = [];
    let downloaded = 0;
    let failed = 0;
    
    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      const filename = url.split('/').pop();
      const webpName = filename.replace(/\.[^.]+$/, '') + '.webp';
      const localPath = join(catDir, webpName);
      
      // Skip if already downloaded
      if (existsSync(localPath)) {
        images.push({
          id: `${catId}-img-${i}`,
          url: `/uploads/gallery/${catId}/${webpName}`,
          title: '',
          uploadedAt: new Date().toISOString()
        });
        downloaded++;
        continue;
      }
      
      try {
        const buffer = await downloadImage(url);
        const relUrl = await optimizeAndSave(buffer, catDir, filename);
        images.push({
          id: `${catId}-img-${i}`,
          url: relUrl,
          title: '',
          uploadedAt: new Date().toISOString()
        });
        downloaded++;
      } catch (err) {
        failed++;
        console.log(`  FAILED: ${filename} - ${err.message}`);
      }
      
      // Progress every 10 images
      if ((i + 1) % 10 === 0) {
        console.log(`  ${catKey}: ${downloaded}/${urls.length} downloaded (${failed} failed)`);
      }
    }
    
    console.log(`  ${catKey}: DONE - ${downloaded} ok, ${failed} failed`);
    
    // Update or create category in DB
    const existingIdx = db.gallery.findIndex(g => g.id === catId);
    const catData = {
      id: catId,
      title: catTitle,
      name: catTitle,
      cover: images.length > 0 ? images[0].url : '',
      images: images
    };
    
    if (existingIdx >= 0) {
      db.gallery[existingIdx] = catData;
    } else {
      db.gallery.push(catData);
    }
  }
  
  // Save DB
  writeFileSync(dbFile, JSON.stringify(db, null, 2));
  console.log('\nMigration complete!');
  console.log(`Total categories: ${db.gallery.length}`);
  db.gallery.forEach(c => console.log(`  ${c.id}: ${c.title} (${c.images.length} images)`));
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
