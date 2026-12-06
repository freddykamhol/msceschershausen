import express from 'express';
import compression from 'compression';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, renameSync } from 'fs';
import multer from 'multer';
import sharp from 'sharp';
import { PDFiumLibrary } from '@hyzyla/pdfium';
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
const eventDateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Berlin',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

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

function readDb() {
  return existsSync(DATA_FILE)
    ? JSON.parse(readFileSync(DATA_FILE, 'utf-8'))
    : structuredClone(defaultDb);
}

function loadDb() {
  try { return readDb(); }
  catch { return structuredClone(defaultDb); }
}

function saveDb(db) {
  const temporaryFile = DATA_FILE + '.tmp-' + process.pid;
  writeFileSync(temporaryFile, JSON.stringify(db, null, 2), { mode: 0o600 });
  renameSync(temporaryFile, DATA_FILE);
}

function removeExpiredEvents() {
  const hasDatabase = existsSync(DATA_FILE);
  const db = readDb();
  const today = eventDateFormatter.format(new Date());
  const events = db.events.filter(({ date }) => {
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date >= today) return true;
    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date;
  });
  if (hasDatabase && events.length !== db.events.length) saveDb({ ...db, events });
  return events;
}

function cleanUpEvents() {
  try { removeExpiredEvents(); }
  catch (err) { console.error('[Termine] Bereinigung fehlgeschlagen:', err.message); }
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
app.get('/api/events', (req, res) => res.json(removeExpiredEvents()));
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

function createImapConnection(smtp) {
  const host = smtp.pop3Host?.trim();
  if (!host || !smtp.pop3User || !smtp.pop3Pass) {
    throw new Error('IMAP ist nicht vollständig konfiguriert.');
  }

  const tls = smtp.pop3Secure !== false;
  const port = Number(smtp.pop3Port || (tls ? 993 : 143));
  if (port === 995 || port === 110) {
    throw new Error('Für den Empfang den IMAP-Host und Port 993 mit direktem TLS eintragen.');
  }
  if ((port === 143 && tls) || (port === 993 && !tls)) {
    throw new Error('IMAP-Port und Verschlüsselung passen nicht zusammen. Für direktes TLS Port 993 verwenden.');
  }

  return new Imap({
    user: smtp.pop3User,
    password: smtp.pop3Pass,
    host,
    port,
    tls,
    tlsOptions: { servername: host },
    authTimeout: 10000,
    connTimeout: 10000,
    socketTimeout: 30000
  });
}

function imapErrorMessage(err) {
  if (err.code === 'ERR_SSL_WRONG_VERSION_NUMBER' || /wrong version number/i.test(err.message)) {
    return 'Der Mailserver antwortet auf diesem Port ohne direktes TLS. IMAP-Host und TLS-Port prüfen (üblicherweise 993).';
  }
  return err.message;
}

// Let a manual request join a poll that is already using the inbox.
let activeAutoPost;

async function processAutoPost({ manual = false } = {}) {
  const { smtp } = loadDb();
  if (!manual && !smtp.pop3AutoPost) return;
  if (activeAutoPost) return activeAutoPost;

  activeAutoPost = pollInbox(smtp);
  try {
    await activeAutoPost;
  } finally {
    activeAutoPost = undefined;
  }
}

function imapRequest(imap, send) {
  return new Promise((resolve, reject) => {
    const finish = (err, result) => {
      imap.removeListener('error', finish);
      imap.removeListener('close', onClose);
      if (err) reject(err);
      else resolve(result);
    };
    const onClose = () => finish(new Error('Die IMAP-Verbindung wurde vorzeitig beendet.'));
    imap.once('error', finish);
    imap.once('close', onClose);
    try {
      send(finish);
    } catch (err) {
      finish(err);
    }
  });
}

async function findOrCreateArchive(imap, prefix) {
  const boxes = await imapRequest(imap, done => imap.getBoxes(prefix, done));
  const mailboxes = [];
  function collect(children, prefix = '') {
    for (const [name, box] of Object.entries(children || {})) {
      const path = prefix + name;
      if ((!prefix || path.startsWith(prefix)) && !box.attribs?.includes('\\Noselect')) {
        mailboxes.push({ name, path, box });
      }
      collect(box.children, path + (box.delimiter || ''));
    }
  }
  collect(boxes);
  const archive = mailboxes.find(({ box }) => box.attribs?.includes('\\Archive'))
    || mailboxes.find(({ name }) => /^(archive|archiv)$/i.test(name));
  if (archive) return archive.path;

  const path = prefix + 'Archiv';
  await imapRequest(imap, done => imap.addBox(path, done));
  return path;
}

async function archiveMailbox(imap) {
  const prefix = imap.namespaces?.personal?.[0]?.prefix || '';
  try {
    return await findOrCreateArchive(imap, prefix);
  } catch (err) {
    // Some servers require an INBOX namespace without advertising it.
    const inboxPrefix = /prefixed with:\s*(INBOX[./])/i.exec(err.message)?.[1];
    if (prefix || !inboxPrefix) throw err;
    return findOrCreateArchive(imap, inboxPrefix.toUpperCase());
  }
}

function readInboxMail(imap, uid) {
  return imapRequest(imap, done => {
    const fetch = imap.fetch(uid, { bodies: '', markSeen: false });
    let parsed;
    fetch.on('message', message => {
      message.once('body', stream => {
        parsed = simpleParser(stream).then(mail => ({ mail }), error => ({ error }));
      });
    });
    fetch.once('error', done);
    fetch.once('end', async () => {
      const result = await parsed;
      done(result?.error, result?.mail);
    });
  });
}

function isPdfAttachment(attachment) {
  return /^application\/pdf$/i.test(attachment.contentType)
    || /\.pdf$/i.test(attachment.filename)
    || attachment.content.subarray(0, 5).toString() === '%PDF-';
}

async function writePdfPreview(content, outputPath) {
  const library = await PDFiumLibrary.init();
  let document;
  try {
    document = await library.loadDocument(content);
    const page = document.getPage(0);
    const { originalWidth, originalHeight } = page.getOriginalSize();
    const scale = 1200 / Math.max(originalWidth, originalHeight);
    const renderWidth = Math.max(1, Math.round(originalWidth * scale));
    const renderHeight = Math.max(1, Math.round(originalHeight * scale));
    const { data, width, height } = await page.render({ width: renderWidth, height: renderHeight });
    await sharp(data, { raw: { width, height, channels: 4 } }).webp({ quality: 85 }).toFile(outputPath);
  } finally {
    document?.destroy();
    library.destroy();
  }
}

async function createMailPost(parsed, smtp) {
  const subject = (parsed.subject || '').trim().toLowerCase();
  const text = parsed.text || '';
  const lines = text.split('\n').map(line => line.trim());
  const getField = label => {
    const line = lines.find(value => value.toLowerCase().startsWith(label + ':'));
    return line ? line.slice(line.indexOf(':') + 1).trim() : '';
  };
  const title = getField('titel');
  const isNews = subject.includes('news') && smtp.pop3NotifyNews;
  const isEvent = (subject.includes('termin') || subject.includes('event')) && smtp.pop3NotifyEvents;
  if (!title || (!isNews && !isEvent)) return;

  const id = crypto.randomUUID();
  const pdf = parsed.attachments?.find(isPdfAttachment);
  const attachment = pdf || parsed.attachments?.[0];
  let image = null;
  if (attachment) {
    const uploadDir = join(__dirname, 'uploads');
    mkdirSync(uploadDir, { recursive: true });
    const baseName = 'autopost-' + id;
    try {
      const outputPath = join(uploadDir, baseName + '.webp');
      if (pdf) {
        await writePdfPreview(pdf.content, outputPath);
      } else {
        await sharp(attachment.content).resize(1200, null, { withoutEnlargement: true })
          .webp({ quality: 85 }).toFile(outputPath);
      }
      image = `/uploads/${baseName}.webp`;
    } catch (err) {
      if (pdf) throw new Error('Das PDF konnte nicht in WebP umgewandelt werden.', { cause: err });
      const extension = attachment.filename?.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() || 'jpg';
      const fileName = baseName + '.' + extension;
      writeFileSync(join(uploadDir, fileName), attachment.content);
      image = '/uploads/' + fileName;
    }
  }

  const now = new Date();
  const createdAt = now.toISOString();
  const content = getField('text') || text;
  const common = { id, title, image, createdAt };
  return isNews
    ? { collection: 'news', entry: { ...common, date: getField('jahr') || new Date().getFullYear().toString(), text: content } }
    : { collection: 'events', entry: { ...common, date: text.match(/\d{4}-\d{2}-\d{2}/)?.[0] || eventDateFormatter.format(now), desc: content } };
}

async function pollInbox(smtp) {
  const imap = createImapConnection(smtp);
  let connectionError;
  imap.on('error', err => { connectionError = err; });
  imap.once('close', () => { connectionError ||= new Error('Die IMAP-Verbindung wurde vorzeitig beendet.'); });
  const request = send => {
    if (connectionError) throw connectionError;
    return imapRequest(imap, send);
  };

  try {
    await request(done => {
      imap.once('ready', () => done());
      imap.connect();
    });
    const inbox = await request(done => imap.openBox('INBOX', false, done));
    const mailboxKey = JSON.stringify([
      smtp.pop3Host.trim().toLowerCase(), smtp.pop3User, Number(smtp.pop3Port || (smtp.pop3Secure !== false ? 993 : 143)), inbox.uidvalidity
    ]);
    const pending = loadDb().pendingMailArchives?.[mailboxKey] || {};
    const pendingUids = Object.keys(pending);
    const criteria = pendingUids.length ? [['OR', 'UNSEEN', ['UID', ...pendingUids]]] : ['UNSEEN'];
    const uids = await request(done => imap.search(criteria, done));

    let archive;
    const whitelist = (smtp.pop3Whitelist || []).map(email => email.toLowerCase());
    let archiveError;
    let processingError;
    for (const uid of uids) {
      try {
        if (!pending[uid]) {
          if (connectionError) throw connectionError;
          const parsed = await readInboxMail(imap, uid);
          if (!parsed) continue;
          const sender = (parsed.from?.text || '').toLowerCase().trim();
          if (whitelist.length && !whitelist.some(email => sender.includes(email))) {
            await request(done => imap.addFlags(uid, ['\\Seen'], done));
            continue;
          }

          const post = await createMailPost(parsed, smtp);
          if (!post) continue;

          // Persist the post and its pending move in the same database write.
          const db = loadDb();
          db[post.collection].unshift(post.entry);
          db.pendingMailArchives ??= {};
          db.pendingMailArchives[mailboxKey] ??= {};
          db.pendingMailArchives[mailboxKey][uid] = true;
          saveDb(db);
        }
      } catch (err) {
        if (connectionError) throw connectionError;
        console.error(`[IMAP] Nachricht ${uid} konnte nicht verarbeitet werden:`, err.message);
        processingError = err;
        continue;
      }

      try {
        archive ??= await archiveMailbox(imap);
        await request(done => imap.move(uid, archive, done));
      } catch (err) {
        archiveError = err;
        continue;
      }

      const db = loadDb();
      delete db.pendingMailArchives[mailboxKey][uid];
      if (!Object.keys(db.pendingMailArchives[mailboxKey]).length) delete db.pendingMailArchives[mailboxKey];
      saveDb(db);
    }
    if (archiveError) throw new Error('Mail wurde veröffentlicht. Verschieben ins Archiv fehlgeschlagen: ' + imapErrorMessage(archiveError));
    if (processingError) throw processingError;
  } finally {
    imap.end();
  }
}

// Start polling interval
function startImapPolling() {
  const poll = () => processAutoPost().catch(err => {
    console.error('[IMAP] Verbindungsfehler:', imapErrorMessage(err));
  });
  if (imapInterval) clearInterval(imapInterval);
  imapInterval = setInterval(poll, 10 * 60 * 1000);
  setTimeout(poll, 5000);
  console.log('[IMAP] Auto-Post Polling gestartet (alle 10 Minuten)');
}

startImapPolling();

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

// Keep existing API paths for saved clients.
app.post('/api/admin/pop3-test', authMiddleware, async (req, res) => {
  try {
    const imap = createImapConnection(loadDb().smtp);
    try {
      await new Promise((resolve, reject) => {
        imap.once('ready', resolve);
        imap.on('error', reject);
        imap.once('end', () => reject(new Error('Die IMAP-Verbindung wurde vorzeitig beendet.')));
        imap.connect();
      });
    } finally {
      imap.end();
    }
    res.json({ ok: true, message: 'IMAP-Verbindung erfolgreich' });
  } catch (err) {
    res.status(500).json({ error: imapErrorMessage(err) });
  }
});

app.post('/api/admin/pop3-fetch-now', authMiddleware, async (req, res) => {
  try {
    await processAutoPost({ manual: true });
    res.json({ ok: true, message: 'IMAP-Abruf abgeschlossen' });
  } catch (err) {
    res.status(500).json({ error: imapErrorMessage(err) });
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


cleanUpEvents();
setInterval(cleanUpEvents, 60_000).unref();
app.listen(PORT, () => console.log(`MSC Backend running on http://localhost:${PORT}`));
