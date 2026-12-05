import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

const dbFile = 'data/db.json';
const db = JSON.parse(readFileSync(dbFile, 'utf-8'));

const categories = [
  { id: 'wp-2025-02', title: 'Grünkohlwanderung Januar 2025', dir: 'uploads/gallery/wp-2025-02' },
  { id: 'wp-2025-06', title: 'Spargelfahrt Mai 2025', dir: 'uploads/gallery/wp-2025-06' }
];

db.gallery = categories.map(cat => {
  const files = readdirSync(cat.dir).filter(f => f.endsWith('.webp')).sort();
  const images = files.map((f, i) => ({
    id: `${cat.id}-img-${i}`,
    url: `/uploads/gallery/${cat.id}/${f}`,
    title: '',
    uploadedAt: new Date().toISOString()
  }));
  console.log(`${cat.title}: ${images.length} images found`);
  return {
    id: cat.id,
    title: cat.title,
    name: cat.title,
    cover: images.length > 0 ? images[0].url : '',
    images
  };
});

writeFileSync(dbFile, JSON.stringify(db, null, 2));
console.log('DB populated successfully');
