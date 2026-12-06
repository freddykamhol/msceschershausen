import express from 'express';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'fs';
import multer from 'multer';
import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import Imap from 'imap';
import { simpleParser } from 'mailparser';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, 'data', 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'msc-eschershausen-secret-2026';
if (!process.env.JWT_SECRET) console.warn('[SECURITY] JWT_SECRET not set via env, using default. Set JWT_SECRET env var for production!');
const PORT = process.env.PORT || 3001;

const defaultDb = {
  users: [{ username: 'admin', password: bcrypt.hashSync('msc2025', 10), role: 'admin' }],
  news: [
    { id: '1', date: '2025', title: 'Grünkohlwanderung 2025', text: 'Unsere traditionelle Grünkohlwanderung steht an. Alle Mitglieder und Freunde des Vereins sind herzlich eingeladen.' },
    { id: '2', date: '2025', title: 'Spargelfahrt 2025', text: 'Gemeinsame Ausfahrt in die Spargelsaison – ein geselliger Tag für die ganze Familie.' },
    { id: '3', date: '2024', title: 'Jahreshauptversammlung 2024', text: 'Rückblick auf ein erfolgreiches Vereinsjahr mit positiven Entwicklungen und neuen Mitgliedern.' }
  ],
  events: [
    { id: '1', date: '2026-01-10', title: 'Grünkohlwanderung 2026', desc: 'Traditionelle Wanderung mit anschließendem Grünkohlessen' },
    { id: '2', date: '2026-05-16', title: 'Spargelfahrt 2026', desc: 'Gemeinsame Ausfahrt in die Spargelsaison' }
  ],
  gallery: [],
  messages: [],
  smtp: { host: '', port: 587, user: '', pass: '', secure: false, from: 'info@msc-eschershausen.de' }
};

function loadDb() {
  try {
    if (!existsSync(DATA_FILE)) return structuredClone(defaultDb);
    return JSON.parse(readFileSync(DATA_FILE, 'utf-8'));
  } catch { return structuredClone(defaultDb); }
}

function saveDb(db) {
  writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ error: 'Kein Token' });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Token ungültig' }); }
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
// Security headers
app.use(compression());
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xContentTypeOptions: true,
  xDnsPrefetchControl: { allow: true },
  xFrameOptions: { action: 'deny' },
  xXssProtection: true
}));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Zu viele Anfragen, bitte warten.' }
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Zu viele Login-Versuche, bitte warten.' }
});

// Additional security headers for all responses
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});
app.use('/api/', apiLimiter);
app.use('/api/login', authLimiter);

// Input sanitization helper
function sanitize(obj) {
  if (typeof obj === 'string') return obj.replace(/<script[^>]*>.*?<\/script>/gi, '').trim().slice(0, 10000);
  if (Array.isArray(obj)) return obj.map(sanitize);
  if (obj && typeof obj === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(obj)) clean[k] = sanitize(v);
    return clean;
  }
  return obj;
}


// Public endpoints
app.get('/api/news', (req, res) => res.json(loadDb().news));
app.get('/api/events', (req, res) => res.json(loadDb().events));
app.get('/api/gallery', (req, res) => res.json(loadDb().gallery));

// Auth
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const db = loadDb();
  const user = db.users.find(u => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Falsche Zugangsdaten' });
  const token = jwt.sign({ username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, username: user.username, role: user.role });
});

// Protected admin endpoints
app.get('/api/admin/messages', authMiddleware, (req, res) => res.json(loadDb().messages));
app.get('/api/admin/smtp', authMiddleware, (req, res) => {
  const smtp = loadDb().smtp;
  res.json({ ...smtp, pass: smtp.pass ? '••••••' : '' });
});
app.get('/api/admin/users', authMiddleware, (req, res) => {
  const users = loadDb().users.map(u => ({ username: u.username, role: u.role }));
  res.json(users);
});

app.post('/api/admin/news', authMiddleware, (req, res) => {
  const db = loadDb();
  const entry = { id: crypto.randomUUID(), ...req.body };
  db.news.unshift(entry);
  saveDb(db);
  res.json(entry);
});
app.put('/api/admin/news/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  const idx = db.news.findIndex(n => n.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Nicht gefunden' });
  db.news[idx] = { ...db.news[idx], ...req.body, id: req.params.id };
  saveDb(db);
  res.json(db.news[idx]);
});
app.delete('/api/admin/news/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  db.news = db.news.filter(n => n.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/events', authMiddleware, (req, res) => {
  const db = loadDb();
  const entry = { id: crypto.randomUUID(), ...req.body };
  db.events.push(entry);
  saveDb(db);
  res.json(entry);
});
app.put('/api/admin/events/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  const idx = db.events.findIndex(e => e.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Nicht gefunden' });
  db.events[idx] = { ...db.events[idx], ...req.body, id: req.params.id };
  saveDb(db);
  res.json(db.events[idx]);
});
app.delete('/api/admin/events/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  db.events = db.events.filter(e => e.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/gallery', authMiddleware, (req, res) => {
  const db = loadDb();
  const cat = { id: crypto.randomUUID(), images: [], ...req.body };
  db.gallery.push(cat);
  saveDb(db);
  res.json(cat);
});
app.put('/api/admin/gallery/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  const idx = db.gallery.findIndex(g => g.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Nicht gefunden' });
  db.gallery[idx] = { ...db.gallery[idx], ...req.body, id: req.params.id };
  saveDb(db);
  res.json(db.gallery[idx]);
});
app.delete('/api/admin/gallery/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  db.gallery = db.gallery.filter(g => g.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/smtp', authMiddleware, (req, res) => {
  const db = loadDb();
  if (req.body.pass === '••••••') delete req.body.pass;
  db.smtp = { ...db.smtp, ...req.body };
  saveDb(db);
  res.json({ ok: true });
});


// --- PROFESSIONAL EMAIL TEMPLATES ---
const SITE_URL = process.env.SITE_URL || 'https://msc-eschershausen.de';
const LOGO_URL = `${SITE_URL}/LogoWhite.png`;

function emailLayout(title, bodyHtml, preheaderText) {
  return `<!DOCTYPE html>
<html lang="de">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
${preheaderText ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheaderText}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.06);">
<!-- Header -->
<tr><td style="background:#2d4a3e;padding:32px 40px;text-align:center;">
<img src="${LOGO_URL}" alt="MSC Eschershausen" width="180" style="display:block;margin:0 auto;max-width:180px;height:auto;" />
</td></tr>
<!-- Body -->
<tr><td style="padding:40px;">
${bodyHtml}
</td></tr>
<!-- Footer -->
<tr><td style="padding:24px 40px;background:#fafaf8;border-top:1px solid #eee;text-align:center;">
<p style="margin:0 0 8px;font-size:13px;color:#666;line-height:1.6;">
<strong>MSC Eschershausen e.V. im ADAC</strong><br/>
<a href="mailto:info@msc-eschershausen.de" style="color:#2d4a3e;text-decoration:none;">info@msc-eschershausen.de</a> &middot; <a href="${SITE_URL}" style="color:#2d4a3e;text-decoration:none;">www.msc-eschershausen.de</a>
</p>
<p style="margin:0;font-size:11px;color:#999;">&copy; ${new Date().getFullYear()} MSC Eschershausen e.V. im ADAC</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

app.post('/api/contact', async (req, res) => {
  const { name, email, message, consent } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Alle Felder sind erforderlich.' });
  if (!consent) return res.status(400).json({ error: 'Bitte stimmen Sie der Datenschutzerklärung zu.' });
  const db = loadDb();
  const msg = { id: crypto.randomUUID(), name: sanitize(name), email: sanitize(email), text: sanitize(message), consent: true, createdAt: new Date().toISOString(), read: false, replied: false };
  db.messages.push(msg);
  saveDb(db);

  // Send email to admin via configured SMTP
  const smtp = db.smtp;
  if (smtp.host && smtp.user && smtp.pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host, port: smtp.port, secure: smtp.secure || false,
        auth: { user: smtp.user, pass: smtp.pass }
      });
      await transporter.sendMail({
        from: smtp.from || smtp.user,
        to: smtp.from || smtp.user,
        replyTo: email,
        subject: `Neue Kontaktanfrage von ${name}`,
        text: `Name: ${name}\nE-Mail: ${email}\n\n${message}\n\n---\nGesendet am: ${msg.createdAt}\nDatenschutz-Einwilligung: erteilt`,
        html: emailLayout('Neue Kontaktanfrage', `
<h2 style="margin:0 0 20px;color:#2d4a3e;font-size:22px;">Neue Kontaktanfrage</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
<tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><span style="font-weight:bold;color:#333;">Name:</span> <span style="color:#555;">${name}</span></td></tr>
<tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><span style="font-weight:bold;color:#333;">E-Mail:</span> <a href="mailto:${email}" style="color:#2d4a3e;">${email}</a></td></tr>
<tr><td style="padding:8px 0;border-bottom:1px solid #eee;"><span style="font-weight:bold;color:#333;">Zeitpunkt:</span> <span style="color:#555;">${new Date(msg.createdAt).toLocaleString('de-DE', {timeZone:'Europe/Berlin'})}</span></td></tr>
<tr><td style="padding:8px 0;"><span style="font-weight:bold;color:#333;">DSGVO:</span> <span style="color:#2d7a4f;font-weight:bold;">Einwilligung erteilt</span></td></tr>
</table>
<div style="background:#f9f9f7;border-left:4px solid #2d4a3e;padding:16px 20px;border-radius:0 8px 8px 0;margin-bottom:16px;">
<p style="margin:0;color:#444;line-height:1.7;font-size:15px;">${message.replace(/\n/g, '<br/>')}</p>
</div>
<p style="margin:0;"><a href="${SITE_URL}/admin" style="display:inline-block;background:#2d4a3e;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px;">Im AdminPanel antworten</a></p>
`, `Neue Nachricht von ${name}: ${message.substring(0,80)}...`)
      });
      // Send confirmation to customer
      await transporter.sendMail({
        from: smtp.from || smtp.user,
        to: email,
        subject: 'Ihre Nachricht an MSC Eschershausen – Eingangsbestätigung',
        text: `Sehr geehrte/r ${name},\n\nvielen Dank für Ihre Nachricht an den MSC Eschershausen e.V. Wir haben Ihre Anfrage erhalten und werden uns zeitnah bei Ihnen melden.\n\nIhre Nachricht:\n"${message}"\n\nMit freundlichen Grüßen\nMSC Eschershausen e.V. im ADAC\ninfo@msc-eschershausen.de`,
        html: emailLayout('Eingangsbestätigung', `
<h2 style="margin:0 0 20px;color:#2d4a3e;font-size:22px;">Vielen Dank für Ihre Nachricht!</h2>
<p style="margin:0 0 16px;color:#444;line-height:1.7;font-size:15px;">Sehr geehrte/r <strong>${name}</strong>,</p>
<p style="margin:0 0 24px;color:#444;line-height:1.7;font-size:15px;">wir haben Ihre Anfrage erhalten und werden uns zeitnah bei Ihnen melden. Hier eine Zusammenfassung Ihrer Nachricht:</p>
<div style="background:#f4f7f5;border:1px solid #dde8e2;border-radius:8px;padding:20px;margin-bottom:24px;">
<p style="margin:0 0 8px;font-size:12px;color:#2d4a3e;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">Ihre Nachricht</p>
<p style="margin:0;color:#555;line-height:1.7;font-size:14px;">${message.replace(/\n/g, '<br/>')}</p>
</div>
<p style="margin:0 0 8px;color:#444;line-height:1.7;font-size:15px;">Bei Rückfragen erreichen Sie uns jederzeit unter <a href="mailto:info@msc-eschershausen.de" style="color:#2d4a3e;font-weight:bold;">info@msc-eschershausen.de</a>.</p>
<p style="margin:0;color:#444;line-height:1.7;font-size:15px;">Mit freundlichen Grüßen<br/><strong>Ihr Team vom MSC Eschershausen e.V. im ADAC</strong></p>
`, `Wir haben Ihre Nachricht erhalten und melden uns zeitnah.`)
      });
    } catch (err) {
      console.error('[SMTP] Fehler beim E-Mail-Versand:', err.message);
    }
  }
  res.json({ ok: true });
});
app.put('/api/admin/messages/:id/read', authMiddleware, (req, res) => {
  const db = loadDb();
  const msg = db.messages.find(m => m.id === req.params.id);
  if (msg) msg.read = true;
  saveDb(db);
  res.json({ ok: true });
});
app.delete('/api/admin/messages/:id', authMiddleware, (req, res) => {
  const db = loadDb();
  db.messages = db.messages.filter(m => m.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});
app.post('/api/admin/messages/:id/reply', authMiddleware, async (req, res) => {
  const { replyText } = req.body;
  if (!replyText) return res.status(400).json({ error: 'Antworttext fehlt.' });
  const db = loadDb();
  const msg = db.messages.find(m => m.id === req.params.id);
  if (!msg) return res.status(404).json({ error: 'Nachricht nicht gefunden.' });
  const smtp = db.smtp;
  if (!smtp.host || !smtp.user || !smtp.pass) return res.status(400).json({ error: 'SMTP nicht konfiguriert.' });
  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host, port: smtp.port, secure: smtp.secure || false,
      auth: { user: smtp.user, pass: smtp.pass }
    });
    await transporter.sendMail({
      from: smtp.from || smtp.user,
      to: msg.email,
      subject: 'AW: Ihre Nachricht an MSC Eschershausen',
      text: `Sehr geehrte/r ${msg.name},\n\n${replyText}\n\nMit freundlichen Grüßen\nMSC Eschershausen e.V. im ADAC\ninfo@msc-eschershausen.de`,
      html: emailLayout('Antwort auf Ihre Nachricht', `
<h2 style="margin:0 0 20px;color:#2d4a3e;font-size:22px;">Antwort auf Ihre Nachricht</h2>
<p style="margin:0 0 16px;color:#444;line-height:1.7;font-size:15px;">Sehr geehrte/r <strong>${msg.name}</strong>,</p>
<div style="background:#f9f9f7;border-left:4px solid #2d4a3e;padding:16px 20px;border-radius:0 8px 8px 0;margin-bottom:24px;">
<p style="margin:0;color:#444;line-height:1.7;font-size:15px;">${replyText.replace(/\n/g, '<br/>')}</p>
</div>
<div style="background:#f4f7f5;border:1px solid #dde8e2;border-radius:8px;padding:16px 20px;margin-bottom:24px;">
<p style="margin:0 0 6px;font-size:11px;color:#2d4a3e;font-weight:bold;text-transform:uppercase;letter-spacing:1px;">Ihre ursprüngliche Nachricht</p>
<p style="margin:0;color:#888;line-height:1.6;font-size:13px;">${(msg.text || msg.message || '').replace(/\n/g, '<br/>')}</p>
</div>
<p style="margin:0 0 8px;color:#444;line-height:1.7;font-size:15px;">Bei weiteren Fragen stehen wir Ihnen gerne zur Verfügung.</p>
<p style="margin:0;color:#444;line-height:1.7;font-size:15px;">Mit freundlichen Grüßen<br/><strong>Ihr Team vom MSC Eschershausen e.V. im ADAC</strong></p>
`, `Antwort auf Ihre Nachricht an MSC Eschershausen`)
    });
    msg.replied = true;
    msg.repliedAt = new Date().toISOString();
    msg.replyText = sanitize(replyText);
    saveDb(db);
    res.json({ ok: true });
  } catch (err) {
    console.error('[SMTP] Antwort-Fehler:', err.message);
    res.status(500).json({ error: 'E-Mail konnte nicht gesendet werden.' });
  }
});



// --- POP3 WHITELIST API ---
app.get('/api/admin/pop3-whitelist', authMiddleware, (req, res) => {
  const db = loadDb();
  res.json(db.smtp.pop3Whitelist || []);
});

app.put('/api/admin/pop3-whitelist', authMiddleware, (req, res) => {
  const { emails } = req.body;
  if (!Array.isArray(emails)) return res.status(400).json({ error: 'Ungültiges Format' });
  const db = loadDb();
  db.smtp.pop3Whitelist = emails.map(e => e.trim().toLowerCase()).filter(Boolean);
  saveDb(db);
  res.json({ ok: true, whitelist: db.smtp.pop3Whitelist });
});

// Serve uploaded files statically
const staticCache = { maxAge: '1y', immutable: true, etag: true };
const uploadCache = { maxAge: '30d', etag: true };
app.use('/uploads', express.static(join(__dirname, 'uploads'), uploadCache));

// Serve legacy gallery images from public/images
const publicImagesDir = join(__dirname, '..', 'public', 'images');
if (existsSync(publicImagesDir)) {
 app.use('/images', express.static(publicImagesDir, staticCache));
}
// Also serve from src/images as fallback
const srcImagesDir = join(__dirname, '..', 'src', 'images');
if (existsSync(srcImagesDir)) {
 app.use('/images', express.static(srcImagesDir, staticCache));
}

// Multer config for image uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    cb(null, allowed.includes(file.mimetype));
  }
});

async function processAndSaveImage(buffer, folder, filename) {
  const dir = join(__dirname, 'uploads', folder);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const webpName = filename.replace(/\.[^.]+$/, '') + '.webp';
  const outputPath = join(dir, webpName);
  await sharp(buffer)
    .resize(1920, 1080, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(outputPath);
  return '/uploads/' + folder + '/' + webpName;
}

// Image upload endpoint
app.post('/api/admin/upload/:folder', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    const folder = req.params.folder;
    if (!['news', 'events', 'gallery'].includes(folder)) {
      return res.status(400).json({ error: 'Ungueltiger Ordner' });
    }
    if (!req.file) return res.status(400).json({ error: 'Keine Datei' });
    const url = await processAndSaveImage(req.file.buffer, folder, req.file.originalname);
    res.json({ url });
  } catch (err) {
    res.status(500).json({ error: 'Upload fehlgeschlagen: ' + err.message });
  }
});

// Delete uploaded image
app.delete('/api/admin/upload', authMiddleware, (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !url.startsWith('/uploads/')) return res.status(400).json({ error: 'Ungueltiger Pfad' });
    const filePath = join(__dirname, url);
    if (existsSync(filePath)) unlinkSync(filePath);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Loeschen fehlgeschlagen' });
  }
});

// Gallery images management
app.get('/api/admin/gallery/:id/images', authMiddleware, (req, res) => {
  const db = loadDb();
  const cat = db.gallery.find(g => g.id === req.params.id);
  if (!cat) return res.status(404).json({ error: 'Nicht gefunden' });
  res.json(cat.images || []);
});

app.post('/api/admin/gallery/:id/images', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    const db = loadDb();
    const idx = db.gallery.findIndex(g => g.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Kategorie nicht gefunden' });
    if (!req.file) return res.status(400).json({ error: 'Keine Datei' });
    
    const subfolder = 'gallery/' + req.params.id;
    const url = await processAndSaveImage(req.file.buffer, subfolder, req.file.originalname);
    
    if (!db.gallery[idx].images) db.gallery[idx].images = [];
    const img = { id: crypto.randomUUID(), url, title: req.body.title || '', uploadedAt: new Date().toISOString() };
    db.gallery[idx].images.push(img);
    saveDb(db);
    res.json(img);
  } catch (err) {
    res.status(500).json({ error: 'Upload fehlgeschlagen: ' + err.message });
  }
});

app.delete('/api/admin/gallery/:catId/images/:imgId', authMiddleware, (req, res) => {
  const db = loadDb();
  const idx = db.gallery.findIndex(g => g.id === req.params.catId);
  if (idx === -1) return res.status(404).json({ error: 'Kategorie nicht gefunden' });
  if (!db.gallery[idx].images) return res.status(404).json({ error: 'Bild nicht gefunden' });
  
  const imgIdx = db.gallery[idx].images.findIndex(i => i.id === req.params.imgId);
  if (imgIdx === -1) return res.status(404).json({ error: 'Bild nicht gefunden' });
  
  const imgUrl = db.gallery[idx].images[imgIdx].url;
  const filePath = join(__dirname, imgUrl);
  if (existsSync(filePath)) unlinkSync(filePath);
  
  db.gallery[idx].images.splice(imgIdx, 1);
  saveDb(db);
  res.json({ ok: true });
});



// --- IMAP AUTO-POST SERVICE (Poll every 10 minutes) ---
let imapInterval = null;

async function processAutoPost() {
  const db = loadDb();
  const smtp = db.smtp;
  
  if (!smtp.pop3AutoPost || !smtp.pop3Host || !smtp.pop3User || !smtp.pop3Pass) return;
  
  const imap = new Imap({
    user: smtp.pop3User,
    password: smtp.pop3Pass,
    host: smtp.pop3Host,
    port: smtp.pop3Port || 995,
    tls: smtp.pop3Secure !== false,
    tlsOptions: { rejectUnauthorized: false },
    authTimeout: 10000,
    connTimeout: 10000
  });

  try {
    await new Promise((resolve, reject) => {
      imap.once('ready', () => {
        imap.openBox('INBOX', false, (err) => {
          if (err) return reject(err);
          
          // Search for UNSEEN messages
          imap.search(['UNSEEN'], (err, results) => {
            if (err || !results.length) {
              imap.end();
              return resolve();
            }

            const f = imap.fetch(results, { bodies: '' });
            let processed = 0;
            const total = results.length;

            f.on('message', (msg) => {
              msg.on('body', async (stream) => {
                try {
                  const parsed = await simpleParser(stream);
                  const sender = (parsed.from?.text || '').toLowerCase().trim();
                  const subject = (parsed.subject || '').trim();
                  const whitelist = (smtp.pop3Whitelist || []).map(e => e.toLowerCase());
                  
                  // Whitelist check
                  const isAllowed = whitelist.length === 0 || whitelist.some(w => sender.includes(w));
                  
                  if (!isAllowed) {
                    console.log(`[POP3] Nachricht von ${sender} nicht in Whitelist - übersprungen`);
                    // Mark as seen to avoid reprocessing
                    imap.addFlags(results, ['\\Seen'], () => {});
                    if (++processed === total) { imap.end(); resolve(); }
                    return;
                  }

                  // Parse fixed format based on subject
                  const textContent = parsed.text || '';
                  const lines = textContent.split('\n').map(l => l.trim());
                  
                  const getField = (label) => {
                    const line = lines.find(l => l.toLowerCase().startsWith(label.toLowerCase() + ':'));
                    return line ? line.substring(line.indexOf(':') + 1).trim() : '';
                  };

                  const title = getField('titel');
                  const year = getField('jahr');
                  const bodyText = getField('text');
                  
                  // Handle first attachment as cover image
                  let imageUrl = null;
                  if (parsed.attachments && parsed.attachments.length > 0) {
                    const att = parsed.attachments[0];
                    const ext = att.filename?.split('.').pop()?.toLowerCase() || 'jpg';
                    const fname = `autopost-${Date.now()}.${ext}`;
                    const uploadDir = join(__dirname, 'uploads');
                    if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });
                    
                    // Optimize to webp
                    try {
                      const webpName = fname.replace(/\.[^.]+$/, '.webp');
                      await sharp(att.content).resize(1200, null, { withoutEnlargement: true }).webp({ quality: 85 }).toFile(join(uploadDir, webpName));
                      imageUrl = `/uploads/${webpName}`;
                    } catch (imgErr) {
                      // Fallback: save original
                      writeFileSync(join(uploadDir, fname), att.content);
                      imageUrl = `/uploads/${fname}`;
                    }
                  }

                  // Create entry based on subject keyword
                  const now = new Date().toISOString();
                  const id = crypto.randomUUID();
                  
                  if (subject.toLowerCase().includes('news') && smtp.pop3NotifyNews && title) {
                    db.news.unshift({ id, date: year || new Date().getFullYear().toString(), title, text: bodyText || textContent, image: imageUrl, createdAt: now });
                    console.log(`[POP3] News erstellt: "${title}" von ${sender}`);
                  } else if ((subject.toLowerCase().includes('termin') || subject.toLowerCase().includes('event')) && smtp.pop3NotifyEvents && title) {
                    // Try to parse date from text or use today
                    const dateMatch = textContent.match(/(\d{4}-\d{2}-\d{2})/);
                    const eventDate = dateMatch ? dateMatch[1] : now.split('T')[0];
                    db.events.unshift({ id, date: eventDate, title, desc: bodyText || textContent, image: imageUrl, createdAt: now });
                    console.log(`[POP3] Termin erstellt: "${title}" von ${sender}`);
                  } else {
                    console.log(`[POP3] Betreff "${subject}" passt zu keinem aktivierten Bereich oder Titel fehlt`);
                  }
                  
                  saveDb(db);
                  
                } catch (parseErr) {
                  console.error('[POP3] Fehler beim Verarbeiten:', parseErr.message);
                }
                
                if (++processed === total) { imap.end(); resolve(); }
              });
            });
            
            f.once('error', reject);
            f.once('end', () => { if (processed === 0) { imap.end(); resolve(); } });
          });
        });
      });
      
      imap.once('error', reject);
      imap.connect();
    });
  } catch (err) {
    console.error('[POP3] Verbindungsfehler:', err.message);
  }
}

// Start polling interval
function startImapPolling() {
  if (imapInterval) clearInterval(imapInterval);
  imapInterval = setInterval(processAutoPost, 10 * 60 * 1000); // 10 minutes
  // Also run once on startup after 5 seconds
  setTimeout(processAutoPost, 5000);
  console.log('[POP3] Auto-Post Polling gestartet (alle 10 Minuten)');
}

startImapPolling();

// Manual POP3 fetch endpoint
// SMTP test endpoint
app.post('/api/admin/smtp-test', authMiddleware, async (req, res) => {
  const db = loadDb();
  const smtp = db.smtp;
  if (!smtp.host || !smtp.user || !smtp.pass) return res.status(400).json({ error: 'SMTP nicht vollständig konfiguriert' });
  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host, port: smtp.port, secure: smtp.secure || false,
      auth: { user: smtp.user, pass: smtp.pass }
    });
    await transporter.verify();
    await transporter.sendMail({
      from: smtp.from || smtp.user,
      to: smtp.from || smtp.user,
      subject: 'MSC Eschershausen – SMTP-Test',
      text: 'Die SMTP-Verbindung funktioniert korrekt.',
      html: '<p>Die SMTP-Verbindung funktioniert korrekt.</p><p>Zeit: ' + new Date().toLocaleString('de-DE') + '</p>'
    });
    res.json({ ok: true, message: 'Test-E-Mail erfolgreich gesendet' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POP3 test endpoint
app.post('/api/admin/pop3-test', authMiddleware, async (req, res) => {
  const db = loadDb();
  const smtp = db.smtp;
  if (!smtp.pop3Host || !smtp.pop3User || !smtp.pop3Pass) return res.status(400).json({ error: 'POP3 nicht vollständig konfiguriert' });
  function tryConnect(useTls) {
    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: smtp.pop3User, password: smtp.pop3Pass,
        host: smtp.pop3Host, port: smtp.pop3Port || (useTls ? 995 : 110),
        tls: useTls,
        tlsOptions: { rejectUnauthorized: false }
      });
      imap.once('ready', () => { imap.end(); resolve(); });
      imap.once('error', reject);
      imap.connect();
    });
  }
  const preferredTls = smtp.pop3Secure !== false;
  try {
    await tryConnect(preferredTls);
    res.json({ ok: true, message: 'POP3-Verbindung erfolgreich (' + (preferredTls ? 'TLS' : 'unverschlüsselt') + ')' });
  } catch (firstErr) {
    const isSslError = firstErr.message && (firstErr.message.includes('wrong version') || firstErr.message.includes('SSL'));
    if (isSslError) {
      try {
        await tryConnect(!preferredTls);
        res.json({ ok: true, message: 'POP3-Verbindung erfolgreich (' + (!preferredTls ? 'unverschlüsselt' : 'TLS') + ' – Fallback)' });
      } catch (secondErr) {
        res.status(500).json({ error: 'TLS: ' + firstErr.message + ' | Non-TLS: ' + secondErr.message });
      }
    } else {
      res.status(500).json({ error: firstErr.message });
    }
  }
});

app.post('/api/admin/pop3-fetch-now', authMiddleware, async (req, res) => {
  try {
    await processAutoPost();
    res.json({ ok: true, message: 'POP3-Abruf abgeschlossen' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Health check for Plesk/hosting platforms
app.get("/health", (req, res) => res.status(200).json({ status: "ok", timestamp: new Date().toISOString() }));
console.log("[START] Server initializing on port " + PORT);

// --- FRONTEND STATIC SERVING (fix whitescreen) ---
const distDir = join(__dirname, '..', 'dist');
if (existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1y', immutable: true, etag: true }));
  app.get('{*path}', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/images/')) return next();
    res.sendFile(join(distDir, 'index.html'));
  });
} else {
  console.warn('[WARN] dist/ not found. Run npm run build.');
}


app.listen(PORT, () => console.log(`MSC Backend running on http://localhost:${PORT}`));
