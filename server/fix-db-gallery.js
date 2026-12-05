import { readFileSync, writeFileSync } from 'fs';
const dbFile = 'data/db.json';
const db = JSON.parse(readFileSync(dbFile, 'utf-8'));

// Replace old categories with migrated ones
db.gallery = [
  {
    id: 'wp-2025-02',
    title: 'Grünkohlwanderung Januar 2025',
    name: 'Grünkohlwanderung Januar 2025',
    cover: '/uploads/gallery/wp-2025-02/WhatsApp-Bild-2025-01-18-um-16.48.51_7fe22a5c.webp',
    images: db.gallery.find(g => g.id === 'wp-2025-02')?.images || []
  },
  {
    id: 'wp-2025-06',
    title: 'Spargelfahrt Mai 2025',
    name: 'Spargelfahrt Mai 2025',
    cover: '',
    images: db.gallery.find(g => g.id === 'wp-2025-06')?.images || []
  }
];

// Set cover for spargel if images exist
if (db.gallery[1].images.length > 0 && !db.gallery[1].cover) {
  db.gallery[1].cover = db.gallery[1].images[0].url;
}

writeFileSync(dbFile, JSON.stringify(db, null, 2));
console.log('DB updated with migrated gallery data');
console.log(`  ${db.gallery[0].title}: ${db.gallery[0].images.length} images`);
console.log(`  ${db.gallery[1].title}: ${db.gallery[1].images.length} images`);
