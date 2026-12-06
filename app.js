import express from 'express';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Serve static frontend build
app.use(express.static(join(__dirname, 'dist')));

// Proxy API requests to backend (or serve directly if combined)
// In production, the backend server/index.js handles API routes.
// This file serves as a lightweight entry point for hosting platforms
// that expect an app.js in the project root.

// Fallback to index.html for SPA routing
app.get('/{*path}', (req, res) => {
  res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`MSC Eschershausen app listening on port ${PORT}`);
});
