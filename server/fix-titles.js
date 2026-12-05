import { readFileSync, writeFileSync } from 'fs';
const dbFile = 'data/db.json';
const db = JSON.parse(readFileSync(dbFile, 'utf-8'));

// Rename categories: remove month from title
const titleMap = {
  'Grünkohlwanderung Januar 2025': 'Grünkohlwanderung 2025',
  'Spargelfahrt Mai 2025': 'Spargelfahrt 2025'
};

for (const cat of db.gallery) {
  if (titleMap[cat.title]) {
    console.log(`Renaming: "${cat.title}" -> "${titleMap[cat.title]}"`);
    cat.title = titleMap[cat.title];
    cat.name = titleMap[cat.title];
  }
}

writeFileSync(dbFile, JSON.stringify(db, null, 2));
console.log('Titles updated');
db.gallery.forEach(c => console.log(`  ${c.id}: ${c.title} (${c.images.length} images)`));
