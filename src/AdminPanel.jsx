import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const API = import.meta.env.VITE_API_URL || '';

function api(path, opts = {}) {
 const token = localStorage.getItem('msc-token');
 return fetch(`${API}${path}`, {
 headers: {
 'Content-Type': 'application/json',
 ...(token ? { Authorization: `Bearer ${token}` } : {}),
 ...opts.headers,
 },
 ...opts,
 }).then(async (r) => {
 if (r.status === 401) {
 localStorage.removeItem('msc-token');
 throw new Error('Session abgelaufen');
 }
 if (!r.ok) {
 const body = await r.json().catch(() => ({}));
 throw new Error(body.error || 'Fehler beim Speichern');
 }
 return r.json();
 });
}

function formatDateDE(dateStr) {
 if (!dateStr) return '';
 const d = new Date(dateStr);
 if (isNaN(d.getTime())) return dateStr;
 return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateTimeDE(dateStr) {
 if (!dateStr) return '';
 const d = new Date(dateStr);
 if (isNaN(d.getTime())) return dateStr;
 return d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}



function ImageUpload({ folder, currentUrl, onUrlChange, label }) {
 const [uploading, setUploading] = useState(false);
 const [preview, setPreview] = useState(currentUrl || '');

 async function handleFileSelect(e) {
 const file = e.target.files?.[0];
 if (!file) return;
 setUploading(true);
 try {
 const formData = new FormData();
 formData.append('image', file);
 const token = localStorage.getItem('msc-token');
 const res = await fetch(`${API}/api/admin/upload/${folder}`, {
 method: 'POST',
 headers: { Authorization: `Bearer ${token}` },
 body: formData,
 });
 if (!res.ok) throw new Error('Upload fehlgeschlagen');
 const data = await res.json();
 setPreview(data.url);
 onUrlChange(data.url);
 } catch (err) {
 setToast(err.message);
 }
 setUploading(false);
 }

 async function handleRemove() {
 if (!preview) return;
 try {
 const token = localStorage.getItem('msc-token');
 await fetch(`${API}/api/admin/upload`, {
 method: 'DELETE',
 headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
 body: JSON.stringify({ url: preview }),
 });
 } catch {}
 setPreview('');
 onUrlChange('');
 }

 return (
 <div className="space-y-2">
 <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">{label || 'Bild'}</label>
 {preview ? (
 <div className="relative group inline-block">
 <img src={`${API}${preview}`} alt="" className="h-32 w-auto rounded-xl border border-gray-200 object-cover" />
 <button
 type="button"
 onClick={handleRemove}
 className="absolute -top-2 -right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
 >
 X
 </button>
 </div>
 ) : (
 <label className="flex flex-col items-center justify-center h-32 w-full border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/[0.02] transition-all">
 {uploading ? (
 <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
 ) : (
 <>
 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-300 mb-2">
 <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
 <polyline points="17 8 12 3 7 8" />
 <line x1="12" y1="3" x2="12" y2="15" />
 </svg>
 <span className="text-xs text-gray-400 font-medium">Bild hochladen</span>
 </>
 )}
 <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect} disabled={uploading} />
 </label>
 )}
 </div>
 );
}

function GalleryImageManager({ categoryId }) {
 const [images, setImages] = useState([]);
 const [bulkUploading, setBulkUploading] = useState(false);
 const [progress, setProgress] = useState({ current: 0, total: 0, failed: 0 });
 const [lightboxImg, setLightboxImg] = useState(null);

 useEffect(() => {
 if (categoryId) loadImages();
 }, [categoryId]);

 async function loadImages() {
 try {
 const data = await api(`/api/admin/gallery/${categoryId}/images`);
 setImages(data);
 } catch {}
 }

 async function handleBulkUpload(e) {
 const files = Array.from(e.target.files || []);
 if (files.length === 0) return;
 setBulkUploading(true);
 setProgress({ current: 0, total: files.length, failed: 0 });
 let failed = 0;
 for (let i = 0; i < files.length; i++) {
 try {
 const formData = new FormData();
 formData.append('image', files[i]);
 const token = localStorage.getItem('msc-token');
 const res = await fetch(`${API}/api/admin/gallery/${categoryId}/images`, {
 method: 'POST',
 headers: { Authorization: `Bearer ${token}` },
 body: formData,
 });
 if (!res.ok) failed++;
 } catch {
 failed++;
 }
 setProgress(p => ({ ...p, current: i + 1, failed }));
 }
 await loadImages();
 setBulkUploading(false);
 setToast(failed > 0 ? `${files.length - failed} von ${files.length} Bildern hochgeladen (${failed} fehlgeschlagen)` : `Alle ${files.length} Bilder erfolgreich hochgeladen`);
 e.target.value = '';
 }

 async function handleDeleteImage(imgId) {
 if (!confirm('Bild wirklich löschen?')) return;
 try {
 await api(`/api/admin/gallery/${categoryId}/images/${imgId}`, { method: 'DELETE' });
 await loadImages();
 } catch (err) {
 setToast(err.message);
 }
 }

 return (
 <div className="mt-6 pt-6 border-t border-gray-100">
 <div className="flex items-center justify-between mb-4">
 <h4 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Bilder in dieser Kategorie</h4>
 <label className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-white hover:bg-primary/90 cursor-pointer transition-all active:scale-[0.98]">
 {bulkUploading ? `Hochladen ${progress.current}/${progress.total}` : '+ Bilder hochladen (Bulk)'}
 <input type="file" accept="image/*" multiple className="hidden" onChange={handleBulkUpload} disabled={bulkUploading} />
 </label>
 </div>
 {bulkUploading && (
 <div className="mb-4">
 <div className="flex justify-between text-xs text-gray-500 mb-1">
 <span>Fortschritt</span>
 <span>{progress.current} / {progress.total}{progress.failed > 0 ? ` (${progress.failed} Fehler)` : ''}</span>
 </div>
 <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
 <motion.div
 className="h-full bg-primary rounded-full"
 initial={{ width: 0 }}
 animate={{ width: `${(progress.current / progress.total) * 100}%` }}
 transition={{ duration: 0.3 }}
 />
 </div>
 </div>
 )}
 {images.length === 0 ? (
 <p className="text-gray-400 text-sm py-4">Noch keine Bilder vorhanden</p>
 ) : (
 <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
 {images.map((img) => (
 <div key={img.id} className="relative group aspect-square rounded-xl overflow-hidden border border-gray-100 bg-gray-50">
 <img
 src={`${API}${img.url}`}
 alt={img.title || ''}
 className="w-full h-full object-cover cursor-zoom-in"
 onClick={() => setLightboxImg(img.url.startsWith('http') ? img.url : API + img.url)}
 />
 <button
 onClick={() => handleDeleteImage(img.id)}
 className="absolute top-1 right-1 bg-red-500/90 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
 >
 X
 </button>
 </div>
 ))}
 </div>
 )}

 {/* Lightbox */}
 <AnimatePresence>
 {lightboxImg && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="fixed inset-0 z-[70] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out"
 onClick={() => setLightboxImg(null)}
 >
 <motion.img
 initial={{ scale: 0.9, opacity: 0 }}
 animate={{ scale: 1, opacity: 1 }}
 exit={{ scale: 0.9, opacity: 0 }}
 src={lightboxImg}
 alt=""
 className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
 onClick={(e) => e.stopPropagation()}
 />
 <button
 onClick={() => setLightboxImg(null)}
 className="absolute top-4 right-4 text-white/70 hover:text-white text-2xl font-light"
 >
 X
 </button>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 );
}


const tabs = [
 { id: 'news', label: 'News' },
 { id: 'events', label: 'Termine' },
 { id: 'gallery', label: 'Galerie' },
 { id: 'messages', label: 'Nachrichten' },
 { id: 'smtp', label: 'E-Mail' },
];

export default function AdminPanel({ onClose }) {
 const [token, setToken] = useState(localStorage.getItem('msc-token'));
 const [user, setUser] = useState(null);
 const [loginForm, setLoginForm] = useState({ username: '', password: '' });
 const [loginError, setLoginError] = useState('');
 const [activeTab, setActiveTab] = useState('news');
 const [loading, setLoading] = useState(false);

 const [news, setNews] = useState([]);
 const [events, setEvents] = useState([]);
 const [gallery, setGallery] = useState([]);
 const [messages, setMessages] = useState([]);
 const [smtp, setSmtp] = useState({});
 const [editId, setEditId] = useState(null);
 const [formData, setFormData] = useState({});
 const [toast, setToast] = useState('');
 const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [whitelistEmails, setWhitelistEmails] = useState('');
  const [whitelistList, setWhitelistList] = useState([]);

  useEffect(() => {
    if (activeTab === 'smtp') {
      api('/api/admin/pop3-whitelist').then(setWhitelistList).catch(() => {});
    }
  }, [activeTab]);


 useEffect(() => {
 if (token) validateSession();
 }, []);

 useEffect(() => {
 if (token && activeTab) loadData(activeTab);
 }, [token, activeTab]);

 useEffect(() => {
 if (toast) {
 const t = setTimeout(() => setToast(''), 2500);
 return () => clearTimeout(t);
 }
 }, [toast]);

 async function validateSession() {
 try {
 await api('/api/admin/users');
 setUser({ username: 'admin' });
 } catch {
 setToken(null);
 localStorage.removeItem('msc-token');
 }
 }

 async function handleLogin(e) {
 e.preventDefault();
 setLoginError('');
 try {
 const res = await api('/api/login', {
 method: 'POST',
 body: JSON.stringify(loginForm),
 });
 localStorage.setItem('msc-token', res.token);
 setToken(res.token);
 setUser(res);
 } catch {
 setLoginError('Falsche Zugangsdaten');
 }
 }

 async function loadData(tab) {
 setLoading(true);
 try {
 if (tab === 'news') setNews(await api('/api/news'));
 if (tab === 'events') setEvents(await api('/api/events'));
 if (tab === 'gallery') setGallery(await api('/api/gallery'));
 if (tab === 'messages') setMessages(await api('/api/admin/messages'));
 if (tab === 'smtp') setSmtp(await api('/api/admin/smtp'));
 } catch (err) {
 setToast(err.message);
 }
 setLoading(false);
 }

  function addWhitelistEmail() {
    const email = whitelistEmails.trim().toLowerCase();
    if (!email || whitelistList.includes(email)) return;
    setWhitelistList([...whitelistList, email]);
    setWhitelistEmails('');
  }

  function removeWhitelistEmail(email) {
    setWhitelistList(whitelistList.filter(e => e !== email));
  }

 async function testSmtp() {
 try {
 await api('/api/admin/smtp-test', { method: 'POST' });
 setToast('SMTP-Test erfolgreich – E-Mail gesendet');
 } catch (err) {
 setToast(err.message || 'SMTP-Test fehlgeschlagen');
 }
 }

 async function testPop3() {
 try {
 await api('/api/admin/pop3-test', { method: 'POST' });
 setToast('IMAP-Verbindung erfolgreich');
 } catch (err) {
 setToast(err.message || 'IMAP-Test fehlgeschlagen');
 }
 }

 async function fetchNow() {
 try {
 await api('/api/admin/pop3-fetch-now', { method: 'POST' });
 setToast('IMAP-Abruf abgeschlossen');
 loadData(activeTab);
 } catch (err) {
 setToast(err.message || 'Fehler beim Abruf');
 }
 }

 async function handleSave() {
 try {
 const method = editId && editId !== 'new' ? 'PUT' : 'POST';
 const base =
 activeTab === 'smtp'
 ? '/api/admin/smtp'
 : `/api/admin/${activeTab}${editId && editId !== 'new' ? '/' + editId : ''}`;
 const payload = activeTab === 'smtp' ? { ...formData, pop3Whitelist: whitelistList } : formData;
	 await api(base, { method, body: JSON.stringify(payload) });
 setToast(editId ? 'Gespeichert' : 'Erstellt');
 setEditId(null);
 setFormData({});
 loadData(activeTab);
 } catch (err) {
 setToast(err.message);
 }
 }

 async function handleDelete(id) {
 if (!confirm('Wirklich löschen?')) return;
 try {
 await api(`/api/admin/${activeTab}/${id}`, { method: 'DELETE' });
 setToast('Gelöscht');
 loadData(activeTab);
 } catch (err) {
 setToast(err.message);
 }
 }

 async function markRead(id) {
 try {
 await api(`/api/admin/messages/${id}/read`, { method: 'PUT' });
 loadData('messages');
 } catch {}
 }

 async function sendReply(id) {
   const text = replyText.trim();
   if (!text || sendingReply) return;

   setSendingReply(true);
   try {
     await api(`/api/admin/messages/${id}/reply`, {
       method: 'POST',
       body: JSON.stringify({ replyText: text }),
     });
     setReplyingId(null);
     setReplyText('');
     setToast('Antwort gesendet');
     await loadData('messages');
   } catch (err) {
     setToast(err.message);
   } finally {
     setSendingReply(false);
   }
 }

 function startEdit(item) {
 setEditId(item.id);
 setFormData({ ...item });
 }

 function startNew() {
 setEditId('new');
 setFormData(activeTab === 'smtp' ? smtp : {});
 }

 const inputClass =
 'w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-w-0';
 const btnPrimary =
 'px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all active:scale-[0.98]';
 const btnSecondary =
 'px-5 py-2.5 rounded-xl text-sm font-semibold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all active:scale-[0.98]';

 // LOGIN SCREEN
 if (!token) {
 return (
 <div className="fixed inset-0 z-50 bg-gradient-to-br from-primary via-primary-light to-primary flex items-center justify-center p-4">
 <motion.div
 initial={{ opacity: 0, y: 20 }}
 animate={{ opacity: 1, y: 0 }}
 className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 sm:p-10 w-full max-w-md border border-white/20"
 >
 <div className="text-center mb-8">
 <img src="/logo-desktop.png" alt="MSC" className="h-12 w-auto mx-auto mb-4 brightness-0 invert opacity-80" />
 <h2 className="text-2xl font-bold text-primary">Admin Login</h2>
 <p className="text-text-light text-sm mt-2">MSC Eschershausen Verwaltung</p>
 </div>
 <form onSubmit={handleLogin} className="space-y-5">
 <div>
 <label className="block text-xs font-bold uppercase tracking-wider text-text-light mb-2">Benutzername</label>
 <input
 className={inputClass}
 placeholder="admin"
 value={loginForm.username}
 onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
 />
 </div>
 <div>
 <label className="block text-xs font-bold uppercase tracking-wider text-text-light mb-2">Passwort</label>
 <input
 type="password"
 className={inputClass}
 placeholder="********"
 value={loginForm.password}
 onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
 />
 </div>
 {loginError && (
 <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-sm text-center bg-red-50 py-2 rounded-lg">
 {loginError}
 </motion.p>
 )}
 <button type="submit" className={`${btnPrimary} w-full py-3.5 text-base`}>
 Anmelden
 </button>
 </form>
 <button onClick={onClose} className="w-full mt-4 text-text-light text-sm hover:text-primary transition-colors">
 Zurück zur Website
 </button>
 </motion.div>
 </div>
 );
 }

 // DASHBOARD
 return (
 <div className="fixed inset-0 z-50 bg-[#f8fafc] flex overflow-hidden font-sans">
 {/* Toast */}
 <AnimatePresence>
 {toast && (
 <motion.div
 initial={{ opacity: 0, y: -20, x: '-50%' }}
 animate={{ opacity: 1, y: 0, x: '-50%' }}
 exit={{ opacity: 0, y: -20, x: '-50%' }}
 className="absolute top-6 left-1/2 z-[60] bg-gray-900 text-white px-6 py-3 rounded-2xl shadow-2xl text-sm font-medium"
 >
 {toast}
 </motion.div>
 )}
 </AnimatePresence>

 {/* SIDEBAR - Desktop */}
 <aside className="w-64 bg-white border-r border-gray-100 flex-col shrink-0 hidden md:flex overflow-hidden">
 <div className="p-6 border-b border-gray-50 shrink-0">
 <div className="flex items-center gap-3 min-w-0">
 <img src="/logo-desktop.png" alt="MSC" className="h-8 w-auto shrink-0" />
 <span className="font-bold text-primary text-lg tracking-tight truncate">Admin</span>
 </div>
 </div>
 <nav className="flex-1 p-4 space-y-1 overflow-y-auto min-h-0">
 {tabs.map((t) => {
 const isActive = activeTab === t.id;
 const unread = t.id === 'messages' ? messages.filter((m) => !m.read).length : 0;
 return (
 <button
 key={t.id}
 onClick={() => setActiveTab(t.id)}
 className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all truncate ${
 isActive
 ? 'bg-primary text-white shadow-lg shadow-primary/20'
 : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
 }`}
 >
 <span className="truncate">{t.label}</span>
 {unread > 0 && (
 <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center shrink-0 ml-2">
 {unread}
 </span>
 )}
 </button>
 );
 })}
 </nav>
 <div className="p-4 border-t border-gray-50 shrink-0">
 <div className="flex items-center gap-3 mb-4 px-2 min-w-0">
 <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
 {user?.username?.[0]?.toUpperCase()}
 </div>
 <div className="flex-1 min-w-0">
 <p className="text-sm font-semibold text-gray-900 truncate">{user?.username}</p>
 <p className="text-[10px] text-gray-400 uppercase tracking-wider truncate">Administrator</p>
 </div>
 </div>
 <div className="grid grid-cols-2 gap-2">
 <button
 onClick={() => {
 localStorage.removeItem('msc-token');
 setToken(null);
 }}
 className="px-3 py-2 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors truncate"
 >
 Abmelden
 </button>
 <button onClick={onClose} className="px-3 py-2 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors truncate">
 Schließen
 </button>
 </div>
 </div>
 </aside>

 {/* MOBILE HEADER */}
 <div className="md:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-100 z-20 px-4 py-3 flex items-center justify-between">
 <div className="flex items-center gap-2 min-w-0">
 <img src="/logo-desktop.png" alt="MSC" className="h-6 w-auto shrink-0" />
 <span className="font-bold text-primary text-sm truncate">Admin</span>
 </div>
 <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-gray-600 shrink-0" aria-label="Menue">
 <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
 {mobileMenuOpen ? (
 <path d="M4 4l12 12M16 4L4 16" />
 ) : (
 <>
 <path d="M2 5h16" />
 <path d="M2 10h16" />
 <path d="M2 15h16" />
 </>
 )}
 </svg>
 </button>
 </div>

 {/* MOBILE MENU OVERLAY */}
 <AnimatePresence>
 {mobileMenuOpen && (
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 className="md:hidden fixed inset-0 z-30 bg-black/30"
 onClick={() => setMobileMenuOpen(false)}
 >
 <motion.div
 initial={{ x: '-100%' }}
 animate={{ x: 0 }}
 exit={{ x: '-100%' }}
 transition={{ type: 'spring', damping: 25, stiffness: 200 }}
 className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-2xl p-4 pt-16 overflow-y-auto"
 onClick={(e) => e.stopPropagation()}
 >
 <nav className="space-y-1">
 {tabs.map((t) => {
 const isActive = activeTab === t.id;
 const unread = t.id === 'messages' ? messages.filter((m) => !m.read).length : 0;
 return (
 <button
 key={t.id}
 onClick={() => {
 setActiveTab(t.id);
 setMobileMenuOpen(false);
 }}
 className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all ${
 isActive
 ? 'bg-primary text-white shadow-lg shadow-primary/20'
 : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
 }`}
 >
 <span className="truncate">{t.label}</span>
 {unread > 0 && (
 <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center shrink-0 ml-2">
 {unread}
 </span>
 )}
 </button>
 );
 })}
 </nav>
 <div className="mt-6 pt-6 border-t border-gray-100 space-y-2">
 <button
 onClick={() => {
 localStorage.removeItem('msc-token');
 setToken(null);
 setMobileMenuOpen(false);
 }}
 className="w-full px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
 >
 Abmelden
 </button>
 <button
 onClick={() => {
 onClose();
 setMobileMenuOpen(false);
 }}
 className="w-full px-4 py-3 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors text-left"
 >
 Schließen
 </button>
 </div>
 </motion.div>
 </motion.div>
 )}
 </AnimatePresence>

 {/* MAIN CONTENT */}
 <main className="flex-1 overflow-y-auto pt-14 md:pt-0 min-w-0">
 <div className="max-w-5xl mx-auto p-4 sm:p-6 md:p-10 pb-24 md:pb-10">
 {/* Header */}
 <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
 <div className="min-w-0">
 <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight truncate">
 {tabs.find((t) => t.id === activeTab)?.label}
 </h1>
 <p className="text-gray-400 text-sm mt-1">Verwalten Sie Ihre Inhalte</p>
 </div>
 {activeTab !== 'smtp' && activeTab !== 'messages' && (
 <button onClick={startNew} className={`${btnPrimary} whitespace-nowrap self-start sm:self-auto shrink-0`}>
 + Neu erstellen
 </button>
 )}
 </div>

 {loading ? (
 <div className="flex items-center justify-center py-20">
 <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
 </div>
 ) : (
 <>
 {/* NEWS & EVENTS FORM */}
 {(activeTab === 'news' || activeTab === 'events') && editId != null && (
 <motion.div
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/50 p-6 sm:p-8 mb-8"
 >
 <h3 className="text-lg font-bold text-gray-900 mb-6">{editId === 'new' ? 'Neuer Eintrag' : 'Bearbeiten'}</h3>
 <div className="space-y-4">
 <div>
 <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Titel</label>
 <input
 className={inputClass}
 placeholder="z.B. Gruenkohlwanderung 2026"
 value={formData.title || ''}
 onChange={(e) => setFormData({ ...formData, title: e.target.value })}
 />
 </div>
 <div>
 <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
 {activeTab === 'news' ? 'Jahr' : 'Datum'}
 </label>
 <input
 className={inputClass}
 type={activeTab === 'events' ? 'date' : 'text'}
 placeholder={activeTab === 'news' ? '2026' : ''}
 value={formData.date || ''}
 onChange={(e) => setFormData({ ...formData, date: e.target.value })}
 />
 </div>
 <div>
 <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Inhalt</label>
 <textarea
 className={inputClass}
 rows={4}
 placeholder="Beschreibung..."
 value={formData.text || formData.desc || ''}
 onChange={(e) =>
 setFormData({ ...formData, [activeTab === 'news' ? 'text' : 'desc']: e.target.value })
 }
 />
 </div>
 <ImageUpload folder={activeTab} currentUrl={formData.image || ''} onUrlChange={(url) => setFormData({ ...formData, image: url })} label={activeTab === 'news' ? 'Titelbild' : 'Veranstaltungsbild'} />
 <div className="flex gap-3 pt-2">
 <button onClick={handleSave} className={btnPrimary}>
 Speichern
 </button>
 <button
 onClick={() => {
 setEditId(null);
 setFormData({});
 }}
 className={btnSecondary}
 >
 Abbrechen
 </button>
 </div>
 </div>
 </motion.div>
 )}

 {/* NEWS LIST */}
 {activeTab === 'news' && news.length === 0 && (
 <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
 <p className="text-gray-400">Keine News vorhanden</p>
 </div>
 )}
 {activeTab === 'news' &&
 news.map((n) => (
 <motion.div
 key={n.id}
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 mb-3 hover:shadow-lg hover:shadow-gray-100/50 transition-all group"
 >
 <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-4">
 <div className="flex-1 min-w-0">
 <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/5 px-2 py-1 rounded-md mb-3">
 {formatDateDE(n.date)}
 </span>
 <h3 className="font-bold text-lg text-gray-900 mb-1 truncate">{n.title}</h3>
 <p className="text-gray-500 text-sm line-clamp-2">{n.text}</p>
 </div>
 <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
 <button onClick={() => startEdit(n)} className="p-2 text-primary hover:bg-primary/5 rounded-lg transition-colors text-sm font-medium">
 Bearbeiten
 </button>
 <button onClick={() => handleDelete(n.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium">
 Löschen
 </button>
 </div>
 </div>
 </motion.div>
 ))}

 {/* EVENTS LIST */}
 {activeTab === 'events' && events.length === 0 && (
 <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
 <p className="text-gray-400">Keine Termine vorhanden</p>
 </div>
 )}
 {activeTab === 'events' &&
 events.map((ev) => (
 <motion.div
 key={ev.id}
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 mb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:shadow-lg hover:shadow-gray-100/50 transition-all group"
 >
 <div className="flex items-center gap-4 sm:gap-5 min-w-0">
 <div className="bg-primary text-white w-14 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 shadow-lg shadow-primary/20">
 <span className="text-[10px] font-bold uppercase opacity-70">
 {new Date(ev.date).toLocaleDateString('de-DE', { month: 'short' })}
 </span>
 <span className="text-lg font-bold leading-none">
 {new Date(ev.date).getDate()}
 </span>
 </div>
 <div className="min-w-0">
 <h3 className="font-bold text-gray-900 truncate">{ev.title}</h3>
 {ev.desc && <p className="text-gray-500 text-sm mt-0.5 truncate">{ev.desc}</p>}
 </div>
 </div>
 <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
 <button onClick={() => startEdit(ev)} className="p-2 text-primary hover:bg-primary/5 rounded-lg transition-colors text-sm font-medium">
 Bearbeiten
 </button>
 <button onClick={() => handleDelete(ev.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium">
 Löschen
 </button>
 </div>
 </motion.div>
 ))}

 {/* GALLERY FORM */}
 {activeTab === 'gallery' && editId != null && (
 <motion.div
 initial={{ opacity: 0, y: 10 }}
 animate={{ opacity: 1, y: 0 }}
 className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/50 p-6 sm:p-8 mb-8"
 >
 <h3 className="text-lg font-bold text-gray-900 mb-6">{editId === 'new' ? 'Neue Kategorie' : 'Kategorie bearbeiten'}</h3>
 <div className="space-y-4">
 <div>
 <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Name</label>
 <input
 className={inputClass}
 placeholder="z.B. Sommerfest 2025"
 value={formData.title || formData.name || ''}
 onChange={(e) => setFormData({ ...formData, title: e.target.value, name: e.target.value })}
 />
 </div>
 <div>
 <ImageUpload folder="gallery" currentUrl={formData.cover || ''} onUrlChange={(url) => setFormData({ ...formData, cover: url })} label="Cover-Bild" />
 </div>
 {editId !== 'new' && <GalleryImageManager categoryId={editId} />}
 <div className="flex gap-3 pt-2">
 <button onClick={handleSave} className={btnPrimary}>Speichern</button>
 <button onClick={() => { setEditId(null); setFormData({}); }} className={btnSecondary}>Abbrechen</button>
 </div>
 </div>
 </motion.div>
 )}

 {/* GALLERY LIST */}
 {activeTab === 'gallery' && gallery.length === 0 && (
 <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
 <p className="text-gray-400">Keine Galerie-Kategorien vorhanden</p>
 </div>
 )}
 {activeTab === 'gallery' &&
 gallery.map((g) => (
 <motion.div
 key={g.id}
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 className="bg-white rounded-2xl border border-gray-100 p-4 mb-3 flex items-center justify-between hover:shadow-lg hover:shadow-gray-100/50 transition-all group"
 >
 <div className="flex items-center gap-4 min-w-0">
 {g.cover ? (
 <img src={g.cover ? (g.cover.startsWith('http') ? g.cover : API + g.cover) : ''} alt="" className="w-16 h-12 object-cover rounded-lg bg-gray-100 shrink-0" />
 ) : (
 <div className="w-16 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-300 text-xs shrink-0">Bild</div>
 )}
 <span className="font-semibold text-gray-900 truncate">{g.title || g.name}</span>
 </div>
 <div className="flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
 <button onClick={() => startEdit(g)} className="p-2 text-primary hover:bg-primary/5 rounded-lg transition-colors text-sm font-medium">
 Bearbeiten
 </button>
 <button onClick={() => handleDelete(g.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors text-sm font-medium">
 Löschen
 </button>
 </div>
 </motion.div>
 ))}

 {/* MESSAGES */}
 {activeTab === 'messages' && messages.length === 0 && (
 <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
 <p className="text-gray-400">Keine Nachrichten vorhanden</p>
 </div>
 )}
 {activeTab === 'messages' &&
      messages.map((m) => (
        <motion.div
          key={m.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className={`rounded-2xl border p-5 sm:p-6 mb-3 transition-all ${
            !m.read ? 'bg-primary/[0.02] border-primary/20 shadow-lg shadow-primary/5' : 'bg-white border-gray-100'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-0 mb-3">
            <div className="min-w-0 flex items-center gap-2 flex-wrap">
              <span className="font-bold text-gray-900">{m.name || 'Anonym'}</span>
              <span className="text-gray-400 text-sm truncate inline-block max-w-[200px] sm:max-w-none">({m.email || 'keine E-Mail'})</span>
              {m.replied && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-green-100 text-green-700">Beantwortet</span>
              )}
              {m.consent && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-blue-50 text-blue-600">DSGVO-OK</span>
              )}
            </div>
            <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">{formatDateTimeDE(m.createdAt)}</span>
          </div>
          <p className="text-gray-600 text-sm mb-4 leading-relaxed break-words">{m.message || m.text}</p>
          
          {m.replied && m.replyText && (
            <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-green-600 mb-1">Ihre Antwort vom {formatDateTimeDE(m.repliedAt)}</p>
              <p className="text-green-800 text-sm leading-relaxed">{m.replyText}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3 items-center">
            {!m.read && (
              <button onClick={() => markRead(m.id)} className="text-primary text-xs font-bold hover:underline">
                Als gelesen markieren
              </button>
            )}
            {!m.replied && replyingId !== m.id && (
              <button onClick={() => { setReplyingId(m.id); setReplyText(''); }} disabled={sendingReply} className="text-primary text-xs font-bold hover:underline">
                Antworten
              </button>
            )}
            <button onClick={() => handleDelete(m.id)} className="text-red-500 text-xs font-bold hover:underline">
              Löschen
            </button>
          </div>

          {replyingId === m.id && !m.replied && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Antwort an {m.email}</label>
              <textarea
                className={`${inputClass} min-h-[100px] resize-y mb-3`}
                value={replyText}
                disabled={sendingReply}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Ihre Antwort an den Kunden..."
              />
              <div className="flex gap-2">
                <button
                  onClick={() => sendReply(m.id)}
                  disabled={!replyText.trim() || sendingReply}
                  className={`${btnPrimary} text-sm px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {sendingReply ? 'Wird gesendet...' : 'Antwort senden'}
                </button>
                <button
                  onClick={() => { setReplyingId(null); setReplyText(''); }}
                  disabled={sendingReply}
                  className="text-sm px-4 py-2 text-gray-500 font-medium hover:text-gray-700"
                >
                  Abbrechen
                </button>
              </div>
            </div>
          )}
        </motion.div>
      ))}

 {/* SMTP + IMAP SETTINGS */}
      {activeTab === 'smtp' && (
        <div className="space-y-6">
          {/* SMTP Section */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/50 p-6 sm:p-8">
            <h3 className="text-lg font-bold text-gray-900 mb-6">SMTP Einstellungen (Versand)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Host</label>
                <input className={inputClass} value={formData.host ?? smtp.host ?? ''} onChange={(e) => setFormData({ ...formData, host: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Port</label>
                <input className={inputClass} type="number" value={formData.port ?? smtp.port ?? 587} onChange={(e) => setFormData({ ...formData, port: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Benutzer</label>
                <input className={inputClass} value={formData.user ?? smtp.user ?? ''} onChange={(e) => setFormData({ ...formData, user: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Passwort</label>
                <input className={inputClass} type="password" value={formData.pass ?? ''} onChange={(e) => setFormData({ ...formData, pass: e.target.value })} placeholder="********" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Absender</label>
                <input className={inputClass} value={formData.from ?? smtp.from ?? ''} onChange={(e) => setFormData({ ...formData, from: e.target.value })} />
              </div>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.secure ?? smtp.secure ?? false}
                    onChange={(e) => setFormData({ ...formData, secure: e.target.checked })}
                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/20"
                  />
                  <span className="text-sm font-medium text-gray-700">TLS/SSL verwenden</span>
                </label>
              </div>
            </div>
          </div>

          {/* IMAP Section */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/50 p-6 sm:p-8">
            <h3 className="text-lg font-bold text-gray-900 mb-2">IMAP Einstellungen (Empfang)</h3>
            <p className="text-gray-400 text-sm mb-6">Konfigurieren Sie den E-Mail-Empfang für automatisches Posten von News und Terminen.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">IMAP Host</label>
                <input className={inputClass} value={formData.pop3Host ?? smtp.pop3Host ?? ''} onChange={(e) => setFormData({ ...formData, pop3Host: e.target.value })} placeholder="imap.beispiel.de" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">IMAP Port</label>
                <input className={inputClass} type="number" value={formData.pop3Port ?? smtp.pop3Port ?? ((formData.pop3Secure ?? smtp.pop3Secure ?? true) ? 993 : 143)} onChange={(e) => setFormData({ ...formData, pop3Port: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Benutzer</label>
                <input className={inputClass} value={formData.pop3User ?? smtp.pop3User ?? ''} onChange={(e) => setFormData({ ...formData, pop3User: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Passwort</label>
                <input className={inputClass} type="password" value={formData.pop3Pass ?? ''} onChange={(e) => setFormData({ ...formData, pop3Pass: e.target.value })} placeholder="********" />
              </div>
            </div>

            {/* Auto-Post Toggle */}
            <div className="mb-6 p-4 rounded-xl bg-primary/5 border border-primary/10">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.pop3AutoPost ?? smtp.pop3AutoPost ?? false}
                  onChange={(e) => setFormData({ ...formData, pop3AutoPost: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/20"
                />
                <div>
                  <span className="text-sm font-bold text-gray-900">Auto-Posting aktivieren</span>
                  <p className="text-xs text-gray-500 mt-0.5">E-Mails alle 10 Minuten abrufen und automatisch als News/Termine veröffentlichen</p>
                </div>
              </label>
            </div>

            {/* Push-Bereiche */}
            <div className="border-t border-gray-100 pt-6 mb-6">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">IMAP Push-Bereiche</label>
              <div className="space-y-3">
                {[
                  { key: 'pop3NotifyNews', label: 'News' },
                  { key: 'pop3NotifyEvents', label: 'Termine' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                    <input
                      type="checkbox"
                      checked={formData[item.key] ?? smtp[item.key] ?? false}
                      onChange={(e) => setFormData({ ...formData, [item.key]: e.target.checked })}
                      className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/20"
                    />
                    <span className="text-sm font-medium text-gray-700">{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* TLS */}
            <div className="flex items-end pb-3 mb-6">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.pop3Secure ?? smtp.pop3Secure ?? true}
                  onChange={(e) => setFormData({ ...formData, pop3Secure: e.target.checked })}
                  className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary/20"
                />
                <span className="text-sm font-medium text-gray-700">Direktes TLS verwenden (Standardport 993)</span>
              </label>
            </div>

            {/* Whitelist Section */}
            <div className="mt-6 pt-6 border-t border-gray-100">
              <h4 className="text-sm font-bold text-gray-900 mb-2">Absender-Whitelist</h4>
              <p className="text-xs text-gray-400 mb-4">Nur E-Mails von diesen Adressen werden verarbeitet. Alle anderen werden ignoriert. Leer lassen = alle erlauben.</p>
              <div className="flex gap-2 mb-4">
                <input
                  className={`${inputClass} flex-1`}
                  value={whitelistEmails}
                  onChange={(e) => setWhitelistEmails(e.target.value)}
                  placeholder="email@beispiel.de"
                  onKeyDown={(e) => e.key === 'Enter' && addWhitelistEmail()}
                />
                <button onClick={addWhitelistEmail} className={`${btnPrimary} px-4 py-2 text-sm whitespace-nowrap`}>
                  Hinzufügen
                </button>
              </div>
              {whitelistList.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {whitelistList.map((email) => (
                    <span key={email} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-sm text-gray-700 font-medium">
                      {email}
                      <button onClick={() => removeWhitelistEmail(email)} className="text-red-400 hover:text-red-600 font-bold ml-1">&times;</button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 italic">Keine Einträge – alle Absender erlaubt</p>
              )}
            </div>
          </div>

          {/* Save Button */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl shadow-gray-100/50 p-6 sm:p-8">
            <div className="flex gap-3 flex-wrap"><button onClick={handleSave} className={btnPrimary}>Alle Einstellungen speichern</button>{activeTab === 'smtp' && <><button onClick={fetchNow} className={btnSecondary}>Jetzt abrufen</button><button onClick={testSmtp} className={btnSecondary}>SMTP testen</button><button onClick={testPop3} className={btnSecondary}>IMAP testen</button></>}</div>
          </div>
        </div>
      )}
 </>
 )}
 </div>
 </main>
 </div>
);
}
