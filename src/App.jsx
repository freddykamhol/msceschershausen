import { BrowserRouter, Routes, Route, useNavigate, useLocation, Link } from 'react-router-dom';
import React from 'react'
import AdminPanel from './AdminPanel.jsx'
import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import DatenschutzPage from './DatenschutzPage.jsx'


class ErrorBoundary extends React.Component {
 constructor(props) { super(props); this.state = { hasError: false }; }
 static getDerivedStateFromError() { return { hasError: true }; }
 render() {
 if (this.state.hasError) return <div style={{padding:'4rem',textAlign:'center'}}><h1>Etwas ist schiefgelaufen</h1><p>Bitte laden Sie die Seite neu.</p></div>;
 return this.props.children;
 }
}

const boardMembers = [
  { name: 'Bernd Henke', role: '1. Vorsitzender', img: '/images/bernd.jpg' },
  { name: 'Ralf Käse', role: '2. Vorsitzender', img: null },
  { name: 'Harald Tietze', role: 'Schatzmeister', img: '/images/harald.jpg' },
  { name: 'Jürgen Meinert', role: 'Schriftführer und Pressewart', img: '/images/juergen.jpg' },
  { name: 'Kevin Drießlein', role: 'Touristikwart', img: null },
  { name: 'Kerstin Weise', role: 'Sport- und Verkehrswartin', img: '/images/kerstin.jpg' },
]

import timelineEntries from './history.json';
import galleryCategories from './gallery.json';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, delay: i * 0.04, ease: [0.25, 0.1, 0.25, 1] }
  })
};

const stagger = {
  visible: { transition: { staggerChildren: 0.04 } }
};

function formatDateDE(dateStr) {
 if (!dateStr) return '';
 const d = new Date(dateStr);
 if (isNaN(d.getTime())) return dateStr;
 return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}


const navItems = [
  { path: '/', label: 'Aktuelles' },
  { path: '/ueber-uns', label: 'Über uns' },
  { path: '/vorstand', label: 'Vorstand' },
  { path: '/geschichte', label: 'Geschichte' },
  { path: '/galerie', label: 'Bildergalerie' },
  { path: '/kontakt', label: 'Kontakt' },
];



const ADMIN_PASSWORD = 'msc2025'
const NEWS_STORAGE_KEY = 'msc-news'
const GALLERY_STORAGE_KEY = 'msc-gallery'
const USERS_STORAGE_KEY = 'msc-users'
const SMTP_STORAGE_KEY = 'msc-smtp'
const EVENTS_STORAGE_KEY = 'msc-events'
const MESSAGES_STORAGE_KEY = 'msc-messages'
const SESSION_KEY = 'msc-session'

const defaultEvents = [
  { date: '2026-01-10', title: 'Grünkohlwanderung 2026', desc: 'Traditionelle Wanderung mit anschließendem Grünkohlessen' },
  { date: '2026-05-16', title: 'Spargelfahrt 2026', desc: 'Gemeinsame Ausfahrt in die Spargelsaison' },
]
const defaultSmtp = { host: '', port: 587, user: '', pass: '', secure: false, from: 'info@msc-eschershausen.de' }

function loadLS(key, fallback) {
  try {
    const stored = JSON.parse(localStorage.getItem(key))
    return stored === null || stored === undefined ? fallback : stored
  } catch {
    return fallback
  }
}

function saveLS(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

const defaultNews = [
  { date: '2025', title: 'Grünkohlwanderung 2025', text: 'Unsere traditionelle Grünkohlwanderung steht an. Alle Mitglieder und Freunde des Vereins sind herzlich eingeladen.' },
  { date: '2025', title: 'Spargelfahrt 2025', text: 'Gemeinsame Ausfahrt in die Spargelsaison – ein geselliger Tag für die ganze Familie.' },
  { date: '2024', title: 'Jahreshauptversammlung 2024', text: 'Rückblick auf ein erfolgreiches Vereinsjahr mit positiven Entwicklungen und neuen Mitgliedern.' },
];

const API_BASE = import.meta.env.VITE_API_URL || '';

function HomePage() {
 const [eventLightbox, setEventLightbox] = useState(null);
 const navigate = useNavigate();
  const [newsData, setNewsData] = useState(defaultNews);
  const [eventsData, setEventsData] = useState(defaultEvents);

  useEffect(() => {
    fetch(API_BASE + '/api/news').then(r => r.ok ? r.json() : Promise.reject()).then(d => Array.isArray(d) && d.length ? setNewsData(d) : null).catch(() => {});
    fetch(API_BASE + '/api/events').then(r => r.ok ? r.json() : Promise.reject()).then(d => Array.isArray(d) && d.length ? setEventsData(d) : null).catch(() => {});
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden bg-primary">
        <div className="absolute inset-0 opacity-20">
          <img src="/images/hero.jpg" alt="" className="w-full h-full object-cover" onError={(e) => e.target.style.display='none'} />
        </div>
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="font-heading text-4xl md:text-6xl lg:text-7xl text-white mb-6 leading-tight">
            Motorsportclub<br/>Eschershausen e.V.
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }} className="text-white/70 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Im ADAC · Seit 1969 · Gemeinschaft, Tradition und Freude an touristischen Fahrten
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }} className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/galerie')} className="px-8 py-3 bg-warm text-white rounded-sm font-medium hover:bg-warm/90 transition-colors">Bildergalerie</button>
            <button onClick={() => navigate('/kontakt')} className="px-8 py-3 border border-white/30 text-white rounded-sm font-medium hover:bg-white/10 transition-colors">Kontakt</button>
          </motion.div>
        </div>
      </section>

      {/* Aktuelles */}
      <section className="py-20 px-6 bg-bg">
        <div className="max-w-5xl mx-auto">
          <div className="mb-12 text-center">
            <span className="text-[10px] font-bold uppercase tracking-[4px] text-warm">Aktuelles</span>
            <h2 className="font-heading text-3xl md:text-4xl text-primary mt-3">Neuigkeiten & Termine</h2>
          </div>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-50px' }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {newsData.map((news) => (
              <motion.article key={news.title} variants={fadeUp} whileHover={{ y: -4 }} className="group bg-white border border-border p-8 hover:border-warm/30 hover:shadow-[0_8px_30px_rgba(196,154,108,0.08)] transition-all duration-300 rounded-sm">
                {news.image && <img src={news.image.startsWith('http') ? news.image : (import.meta.env.VITE_API_URL || '') + news.image} alt={news.title} className="w-full h-40 object-cover rounded-sm mb-4" loading="lazy" />}
                <div className="text-[11px] font-bold uppercase tracking-[3px] text-warm mb-4">{formatDateDE(news.date)}</div>
                <h3 className="font-heading text-xl text-primary mb-3 leading-snug group-hover:text-warm transition-colors">{news.title}</h3>
                <p className="text-text-light text-[14px] leading-relaxed">{news.text}</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Nächste Termine */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="mb-12 text-center">
            <span className="text-[10px] font-bold uppercase tracking-[4px] text-warm">Kalender</span>
            <h2 className="font-heading text-3xl md:text-4xl text-primary mt-3">Nächste Termine</h2>
          </div>
          <div className="space-y-4">
            {eventsData.map((evt) => (
              <div key={evt.id || evt.title} className="group bg-white border border-border rounded-sm overflow-hidden hover:border-warm/30 hover:shadow-[0_8px_30px_rgba(196,154,108,0.08)] transition-all duration-300">
                {evt.image && (() => {
                  const apiBase = import.meta.env.VITE_API_URL || '';
                  const imgSrc = evt.image.startsWith('http') ? evt.image : apiBase + evt.image;
                  return (
                    <div className="relative overflow-hidden cursor-zoom-in" onClick={() => setEventLightbox(imgSrc)}>
                      <img src={imgSrc} alt={evt.title} className="w-full h-48 sm:h-56 object-cover group-hover:scale-[1.02] transition-transform duration-500" loading="lazy" />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4 pt-12">
                        <span className="inline-block bg-white/95 text-primary text-[10px] font-bold uppercase tracking-[2px] px-3 py-1.5 rounded-sm">Einladung</span>
                      </div>
                    </div>
                  );
                })()}
                <div className="p-6 flex items-start gap-4">
                  <div className="bg-primary/10 text-primary font-bold px-3 py-2 rounded-lg text-xs whitespace-nowrap text-center min-w-[80px] shrink-0 leading-tight">
                    {formatDateDE(evt.date)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg text-primary leading-snug">{evt.title}</h3>
                    {evt.desc && <p className="text-text-light text-sm mt-1.5 leading-relaxed">{evt.desc}</p>}
                  </div>
                </div>
              </div>
            ))}
            {eventsData.length === 0 && <p className="text-center text-text-light py-8">Keine upcoming Termine.</p>}
          </div>
        </div>
      </section>
      {eventLightbox && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setEventLightbox(null)}
        >
          <motion.img
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            src={eventLightbox}
            alt="Einladung"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            onClick={() => setEventLightbox(null)}
            className="absolute top-4 right-4 text-white/70 hover:text-white text-2xl font-light"
            aria-label="Schließen"
          >
            ✕
          </button>
        </motion.div>
      )}
    </>
  );
}




function PageHeader({ label, title, subtitle }) {
  return (
    <section className="bg-primary py-20 px-6 text-center">
      <div className="max-w-3xl mx-auto">
        {label && <span className="text-[10px] font-bold uppercase tracking-[4px] text-warm block mb-4">{label}</span>}
        <h1 className="font-heading text-3xl md:text-5xl text-white mb-4 leading-tight">{title}</h1>
        {subtitle && <p className="text-white/60 text-lg max-w-xl mx-auto leading-relaxed">{subtitle}</p>}
      </div>
    </section>
  );
}

function VorstandPage() {
  return (
    <>
      <PageHeader label="Der Verein" title="Vorstand" />
      <section className="py-24 px-6 bg-cream-dark">
        <div className="max-w-6xl mx-auto">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {boardMembers.map((member) => (
              <motion.div
                key={member.name}
                variants={fadeUp}
                whileHover={{ y: -6 }}
                className="text-center group bg-white border border-border p-6 hover:border-warm/20 hover:shadow-[0_12px_40px_rgba(45,74,62,0.06)] transition-all duration-300 rounded-sm"
              >
                {member.img ? (
                  <div className="overflow-hidden mb-5 border border-border rounded-sm">
                    <img
                      src={member.img}
                      alt={member.name}
                      loading="lazy"
                      className="w-full aspect-square object-cover grayscale-[30%] group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="w-full aspect-square bg-cream border border-border flex items-center justify-center font-heading text-4xl text-border mb-5 rounded-sm">
                    {member.name.charAt(0)}
                  </div>
                )}
                <h3 className="font-heading text-lg text-primary mb-1">{member.name}</h3>
                <p className="text-[11px] font-bold uppercase tracking-[2px] text-warm">{member.role}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </>
  )
}

function GeschichtePage() {
  const [activeYear, setActiveYear] = useState(null)
  const [progress, setProgress] = useState(0)
  const [timelineVisible, setTimelineVisible] = useState(true)
  const sectionRefs = useRef({})
  const containerRef = useRef(null)

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return
      const entries = Object.entries(sectionRefs.current)
      if (entries.length === 0) return

      const viewportMiddle = window.innerHeight * 0.4
      let closestYear = null
      let closestDist = Infinity

      entries.forEach(([year, el]) => {
        if (!el) return
        const rect = el.getBoundingClientRect()
        const dist = Math.abs(rect.top - viewportMiddle)
        if (dist < closestDist) {
          closestDist = dist
          closestYear = year
        }
      })

      if (closestYear) {
        setActiveYear(closestYear)
        const idx = timelineEntries.findIndex(e => e.year === closestYear)
        if (idx >= 0) {
          const total = timelineEntries.length
          setProgress(total > 0 ? (idx + 0.5) / total : 0)
        }
      }
    }

    const footer = document.querySelector('footer')
    const checkFooter = () => {
      if (!footer) return
      setTimelineVisible(footer.getBoundingClientRect().top > window.innerHeight)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('scroll', checkFooter, { passive: true })
    handleScroll()
    checkFooter()
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('scroll', checkFooter)
    }
  }, [])

  const scrollToYear = (year) => {
    const el = sectionRefs.current[year]
    if (el) {
      const offset = window.innerHeight * 0.15
      const top = el.getBoundingClientRect().top + window.scrollY - offset
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <>
      <PageHeader label="Chronik" title="Vereinsgeschichte" subtitle="Verfasser: Schriftführer Jürgen Meinert, zuletzt aktualisiert Februar 2024" />
      <section ref={containerRef} className="py-24 px-6 bg-white relative">
        <div className="max-w-3xl mx-auto">
          {timelineEntries.map((entry, i) => (
            <motion.div
              key={i}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-40px' }}
              ref={(el) => { sectionRefs.current[entry.year] = el }}
              id={`year-${entry.year}`}
              className={`grid grid-cols-[80px_1fr] md:grid-cols-[100px_1fr] gap-8 py-10 ${i < timelineEntries.length - 1 ? 'border-b border-border' : ''}`}
            >
              <span className="font-heading text-3xl text-warm">{entry.year}</span>
              <div>
                <h3 className="font-heading text-xl text-primary mb-3">{entry.title}</h3>
                <p className="text-text-light text-[15px] leading-[1.85] whitespace-pre-line">{entry.text}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Timeline Navigation Bar */}
      <div className={`fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-border shadow-[0_-4px_20px_rgba(0,0,0,0.04)] transition-all duration-300 ${timelineVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'}`}>
        {/* Desktop: horizontal year markers */}
        <div className="hidden md:block max-w-3xl mx-auto px-4 py-2">
          <div className="flex items-end justify-between h-[32px]">
            {timelineEntries.map((entry) => {
              const isActive = activeYear === entry.year
              const decade = Math.floor(parseInt(entry.year) / 10) * 10
              const isDecadeStart = entry.year === String(decade) || entry.year === '1969'
              return (
                <button
                  key={entry.year}
                  onClick={() => scrollToYear(entry.year)}
                  title={entry.year}
                  className={`relative flex-1 min-w-0 flex flex-col items-center justify-end h-full transition-all duration-200 group ${
                    isActive ? 'z-10' : 'z-0'
                  }`}
                >
                  <div className={`w-[2px] rounded-full transition-all duration-300 ${
                    isActive ? 'h-5 bg-warm' : isDecadeStart ? 'h-3 bg-primary/30' : 'h-1.5 bg-border group-hover:h-2 group-hover:bg-primary/20'
                  }`} />
                  {(isActive || isDecadeStart) && (
                    <span className={`absolute bottom-full mb-5 px-2.5 py-1 bg-white shadow-lg border border-gray-200 rounded-md text-[9px] font-bold tracking-wide whitespace-nowrap transition-all duration-200 ${
                      !timelineVisible ? 'opacity-0 translate-y-1 group-hover:opacity-0 group-hover:translate-y-1 pointer-events-none' : isActive ? 'text-warm opacity-100 translate-y-0' : 'text-primary/50 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                    }`}>
                      {entry.year}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {/* Progress bar directly below year markers */}
          <div className="mt-1 h-[3px] bg-border rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-warm rounded-full"
              style={{ width: `${progress * 100}%` }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Mobile: compact year selector + progress */}
        <div className="md:hidden flex items-center justify-between px-5 h-[48px]">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[2px] text-primary/50">Jahr</span>
            <select
              value={activeYear || ''}
              onChange={(e) => scrollToYear(e.target.value)}
              className="bg-transparent text-sm font-bold text-primary border-none focus:ring-0 p-0 cursor-pointer appearance-none"
            >
              {timelineEntries.map((entry) => (
                <option key={entry.year} value={entry.year}>{entry.year}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium text-text-light tabular-nums">
              {activeYear || '–'}
            </span>
          </div>
        </div>
        {/* Mobile progress bar below selector */}
        <div className="md:hidden px-5 pb-2">
          <div className="h-[3px] bg-border rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-warm rounded-full"
              style={{ width: `${progress * 100}%` }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>
    </>
  )
}

function SelbstverstaendnisPage() {
  return (
    <>
      <PageHeader label="Über uns" title="Über uns" />
      <section className="py-24 px-6 bg-cream">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="max-w-3xl mx-auto space-y-6 text-[15px] leading-[1.9] text-text-light"
        >
          {[
            'Die Gründung des Motorsportclubs Eschershausen e.V. ist in erster Linie auf motorsportliche Aktivitäten der Vereinsgründer zurückzuführen. Nach nunmehr 55 Jahren hat sich die damalige „Interessengemeinschaft Motorsportler" in eine gesellschaftliche Interessengemeinschaft gewandelt.',
            'Touristische Aktivitäten stehen heute im Vordergrund des Vereinslebens. Hierunter verstehen die Vereinsmitglieder Geselligkeit, Spaß oder ganz einfach gesagt das Wohlfühlen in einer Gemeinschaft, in der das gegenseitige Wissen um die menschlichen Stärken und Schwächen des Einzelnen und vor allen Dingen die gegenseitige Akzeptanz den Ausschlag zur Vereinszugehörigkeit geben.',
            'Der jährliche Vereinsbeitrag beträgt aktuell 20,- Euro. Auf eine frühere einmalige Aufnahmegebühr wird inzwischen verzichtet. Touristische Veranstaltungen sind Fahrten, Ein- oder Mehrtagesfahrten, Wanderungen oder auch Kartoffelbraten und sonstige Festivitäten.',
            'Motorsportliche Veranstaltungen finden schon länger nicht mehr statt. Die hierfür erforderlichen Genehmigungen sind nicht mehr zu erlangen und auch der Kreis potentieller Interessenten hat sich ständig verkleinert.'
          ].map((text, i) => (
            <motion.p key={i} variants={fadeUp}>{text}</motion.p>
          ))}
          <motion.div variants={fadeUp} className="mt-12 pt-8 border-t border-border text-sm text-text-light italic">
            Verfasser: Schriftführer Jürgen Meinert, aktualisiert im Februar 2024<br />
            Für den Vorstand: 1. Vorsitzender Bernd Henke, 2. Vorsitzender Sebastian Binder
          </motion.div>
        </motion.div>
      </section>
    </>
  )
}

function KontaktPage() {
  const [consent, setConsent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!consent) { setError('Bitte stimmen Sie der Datenschutzerklärung zu.'); return; }
    setSubmitting(true); setError('')
    const form = e.target
    try {
      const res = await fetch((import.meta.env.VITE_API_URL || '') + '/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name.value, email: form.email.value, message: form.message.value, consent: true })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Fehler beim Senden.'); setSubmitting(false); return; }
      setSubmitted(true); form.reset(); setConsent(false)
    } catch (err) {
      setError('Verbindungsfehler. Bitte versuchen Sie es später erneut.')
    }
    setSubmitting(false)
  }
  return (
    <>
      <PageHeader label="Schreib uns" title="Kontakt" />
      <section className="py-24 px-6 bg-cream-dark">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <motion.h3 variants={fadeUp} className="font-heading text-2xl text-primary mb-5">MSC Eschershausen e.V. im ADAC</motion.h3>
            <motion.p variants={fadeUp} className="leading-relaxed mb-2 text-text-light">Stadtbergstraße 34<br />37632 Eschershausen</motion.p>
            <motion.p variants={fadeUp} className="leading-relaxed text-text-light"><strong className="text-primary">E-Mail:</strong> <a href="mailto:info@msc-eschershausen.de" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">info@msc-eschershausen.de</a></motion.p>
            <motion.div variants={fadeUp} className="mt-10 p-7 bg-white border-l-[3px] border-warm shadow-sm rounded-sm">
              <h4 className="text-xs font-bold uppercase tracking-[2px] text-primary mb-2">Mitglied werden?</h4>
              <p className="text-text-light text-sm m-0 leading-relaxed">Der Jahresbeitrag beträgt 20 Euro. Eine Aufnahmegebühr wird nicht erhoben. Schreib uns einfach eine E-Mail.</p>
            </motion.div>
          </motion.div>
          <motion.form
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            onSubmit={handleSubmit}
            className="flex flex-col gap-6 bg-white p-8 border border-border shadow-sm rounded-sm"
          >
            {[
              { label: 'Name', type: 'text', name: 'name' },
              { label: 'E-Mail', type: 'email', name: 'email' },
            ].map((field) => (
              <motion.label key={field.label} variants={fadeUp} className="flex flex-col gap-2 text-[11px] font-bold uppercase tracking-[2px] text-primary">
                {field.label}
                <input type={field.type} name={field.name} required className="p-3.5 border border-border text-base focus:outline-none focus:border-warm focus:ring-1 focus:ring-warm/20 transition-all bg-cream rounded-sm" />
              </motion.label>
            ))}
            <motion.label variants={fadeUp} className="flex flex-col gap-2 text-[11px] font-bold uppercase tracking-[2px] text-primary">
              Nachricht
              <textarea name="message" rows={5} required className="p-3.5 border border-border text-base focus:outline-none focus:border-warm focus:ring-1 focus:ring-warm/20 transition-all bg-cream rounded-sm resize-vertical" />
            </motion.label>
            <motion.label variants={fadeUp} className="flex items-start gap-3 text-[13px] text-text-light leading-relaxed cursor-pointer select-none">
              <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setError(''); }} required className="mt-1 w-4 h-4 accent-warm border-border rounded-sm flex-shrink-0" />
              <span>Ich habe die <Link to="/datenschutz" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">Datenschutzerklärung</Link> gelesen und stimme der Verarbeitung meiner Daten zur Bearbeitung meiner Anfrage zu.</span>
            </motion.label>
            {error && <motion.p variants={fadeUp} className="text-red-600 text-sm font-medium">{error}</motion.p>}
            {submitted && <motion.p variants={fadeUp} className="text-primary text-sm font-medium">Vielen Dank! Ihre Nachricht wurde gesendet und eine Bestätigung an Ihre E-Mail-Adresse geschickt.</motion.p>}
            <motion.button variants={fadeUp} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={submitting} className="self-start mt-2 bg-primary text-white px-10 py-4 text-sm font-bold uppercase tracking-widest hover:bg-primary-light transition-colors rounded-sm disabled:opacity-50 disabled:cursor-not-allowed">
              {submitting ? 'Wird gesendet…' : 'Absenden'}
            </motion.button>
          </motion.form>
        </div>
      </section>
    </>
  )
}

function GaleriePage() {
  const [galleryData, setGalleryData] = useState(galleryCategories);
  const [activeCategory, setActiveCategory] = useState(galleryCategories[0]?.id);

  useEffect(() => {
    fetch((import.meta.env.VITE_API_URL || '') + '/api/gallery')
      .then(r => r.json())
      .then(data => { if (Array.isArray(data) && data.length) { setGalleryData(data); setActiveCategory(data[0]?.id); } else { /* keep galleryCategories fallback */ } })
      .catch(() => {});
  }, []);
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const category = galleryData.find((c) => c.id === activeCategory) || galleryData[0]

  useEffect(() => {
    if (lightboxIndex === null) return
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % category.images.length)
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + category.images.length) % category.images.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIndex, category.images.length])

  return (
    <>
      <PageHeader label="Vereinsleben" title="Bildergalerie" subtitle="Eindrücke aus Fahrten, Wanderungen und Festen des MSC Eschershausen." />
      <section className="py-24 px-6 bg-cream-dark">
        <div className="max-w-6xl mx-auto">
          <div className="flex gap-3 flex-wrap justify-center mb-12">
            {galleryData.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-6 py-3 text-[12px] font-bold uppercase tracking-[2px] rounded-sm border transition-colors ${
                  cat.id === activeCategory
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-text-light border-border hover:border-warm hover:text-primary'
                }`}
              >
                {cat.title}
                <span className={`ml-2 font-medium ${cat.id === activeCategory ? 'text-white/70' : 'text-warm'}`}>
                  {(cat.images || []).length}
                </span>
              </button>
            ))}
          </div>

          <motion.div
            key={category.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          >
            {(category.images || []).map((img, i) => {
                const rawSrc = typeof img === 'string' ? img : (img?.url || '');
                if (!rawSrc) return null;
                const apiBase = import.meta.env.VITE_API_URL || '';
                const fullSrc = rawSrc.startsWith('http') || rawSrc.startsWith('/') ? rawSrc : apiBase + rawSrc;
                return (
              <motion.figure
                key={fullSrc || src}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-40px' }}
                whileHover={{ y: -4 }}
                onClick={() => setLightboxIndex(i)}
                className="m-0 overflow-hidden border border-border bg-white rounded-sm cursor-zoom-in"
              >
                <img
                  src={fullSrc}
                  alt={category.title}
                  loading="lazy"
                  className="w-full aspect-square object-cover hover:scale-105 transition-transform duration-500" />
              </motion.figure>
            );})}
          </motion.div>

          {lightboxIndex !== null && (
            <div
              className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center cursor-zoom-out"
              onClick={() => setLightboxIndex(null)}
            >
              <button
                onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex - 1 + category.images.length) % category.images.length) }}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-white text-3xl px-4 py-2 hover:text-warm-light transition-colors"
                aria-label="Vorheriges Bild"
              >‹</button>
              <img src={(() => { const img = (category.images || [])[lightboxIndex]; const raw = typeof img === 'string' ? img : (img?.url || ''); const apiBase = import.meta.env.VITE_API_URL || ''; return raw.startsWith('http') || raw.startsWith('/') ? raw : apiBase + raw; })()}
                alt={category.title}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[85vh] max-w-[90vw] object-contain shadow-2xl"
              />
              <button
                onClick={(e) => { e.stopPropagation(); setLightboxIndex((lightboxIndex + 1) % category.images.length) }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white text-3xl px-4 py-2 hover:text-warm-light transition-colors"
                aria-label="Nächstes Bild"
              >›</button>
              <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 text-sm tabular-nums">
                {lightboxIndex + 1} / {category.images.length}
              </span>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function ImpressumPage() {
  return (
    <>
      <PageHeader label="Rechtliches" title="Impressum & Datenschutz" />
      <section className="py-24 px-6 bg-white">
        <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="max-w-3xl mx-auto space-y-6 text-[15px] leading-[1.85] text-text-light">
          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">Inhalte gemäß §5 DDG</h2>
            <p>MSC Eschershausen<br />Harald Tietze<br />Stadtbergstraße 34<br />37632 Eschershausen</p>
          </motion.div>
          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">Kontaktdaten</h2>
            <p>E-Mail: <a href="mailto:info@msc-eschershausen.de" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">info@msc-eschershausen.de</a></p>
          </motion.div>
          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">Redaktionell verantwortlich</h2>
            <p>KA Technologies<br />Freddy Karam Azmy<br />Neue Straße 3<br />37603 Holzminden</p>
          </motion.div>
          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">Datenschutz</h2>
            <p>Unsere vollständige Datenschutzerklärung finden Sie auf einer separaten Seite: <Link to="/datenschutz" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">Datenschutzerklärung</Link></p>
          </motion.div>
          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">EU-Streitschlichtung</h2>
            <p>Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit: <a href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">ec.europa.eu/consumers/odr/</a></p>
          </motion.div>
        </motion.div>
      </section>
    </>
  )
}

export default function App() {
 return (
 <BrowserRouter>
 <ErrorBoundary>
 <AppContent />
 </ErrorBoundary>
 </BrowserRouter>
 );
}

function AppContent() {
 const location = useLocation();
 const navigate = useNavigate();
 const [mobileOpen, setMobileOpen] = useState(false);
 const [scrolled, setScrolled] = useState(false);

 useEffect(() => {
 const onScroll = () => setScrolled(window.scrollY > 20);
 window.addEventListener('scroll', onScroll);
 return () => window.removeEventListener('scroll', onScroll);
 }, []);

 // Close mobile menu on route change
 useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  // Local NavLink to ensure Router context access
  const NavLink = ({ to, children }) => {
    const isActive = location.pathname === to;
    return (
      <Link
        to={to}
        className={`relative px-4 py-2 text-[13px] font-medium tracking-wide uppercase transition-colors ${
          isActive ? 'text-primary' : 'text-text-light hover:text-primary'
        }`}
      >
        {children}
        {isActive && (
          <motion.div
            layoutId="nav-indicator"
            className="absolute bottom-0 left-4 right-4 h-[2px] bg-warm rounded-full"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
      </Link>
    );
  };


 return (
 <div className="min-h-screen flex flex-col bg-cream">
 <nav className={`fixed top-0 left-0 right-0 z-50 pointer-events-auto transition-all duration-300 ${scrolled ? 'bg-white shadow-sm py-0 border-b border-border' : 'bg-cream py-1'}`}>
 <div className="max-w-7xl mx-auto flex items-center justify-between h-[64px] px-6">
 <Link to="/" className="flex items-center gap-3 group">
 <img src="/logo-desktop.png" alt="MSC Eschershausen" className="h-9 w-auto opacity-90 group-hover:opacity-100 transition-opacity" />
 </Link>

 {/* Desktop Nav */}
 <div className="hidden md:flex items-center gap-1">
 {navItems.map((item) => (
 <NavLink key={item.path} to={item.path}>
 {item.label}
 </NavLink>
 ))}
 </div>

 {/* Mobile Menu Button */}
 <button
 className="md:hidden relative z-50 w-10 h-10 flex items-center justify-center rounded-full hover:bg-primary/5 transition-colors"
 onClick={() => setMobileOpen(!mobileOpen)}
 aria-label="Menü"
 >
 <div className="flex flex-col gap-[5px] w-5">
 <span className={`block h-[2px] bg-primary transition-all duration-300 origin-center ${mobileOpen ? 'rotate-45 translate-y-[7px]' : ''}`} />
 <span className={`block h-[2px] bg-primary transition-all duration-300 ${mobileOpen ? 'opacity-0 scale-x-0' : ''}`} />
 <span className={`block h-[2px] bg-primary transition-all duration-300 origin-center ${mobileOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
 </div>
 </button>

 {/* Mobile Fullscreen Overlay */}
 <AnimatePresence>
 {mobileOpen && (
 <>
 <motion.div
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.3 }}
 className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm md:hidden"
 onClick={() => setMobileOpen(false)}
 />
 <motion.div
 initial={{ x: '100%' }}
 animate={{ x: 0 }}
 exit={{ x: '100%' }}
 transition={{ type: 'spring', damping: 25, stiffness: 200 }}
 className="fixed top-0 right-0 bottom-0 z-40 w-[80vw] max-w-[320px] bg-white shadow-2xl md:hidden flex flex-col"
 >
 <div className="flex items-center p-6 border-b border-gray-100">
 <img src="/logo-desktop.png" alt="MSC" className="h-8 w-auto" />
 </div>
 <nav className="flex-1 flex flex-col justify-center px-8 gap-2">
 {navItems.map((item, i) => (
 <motion.div
 key={item.path}
 initial={{ opacity: 0, x: 20 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{ delay: 0.1 + i * 0.05 }}
 >
 <Link
 to={item.path}
 onClick={() => setMobileOpen(false)}
 className={`block py-4 text-2xl font-heading font-medium tracking-tight transition-colors ${
 location.pathname === item.path ? 'text-primary' : 'text-gray-800 hover:text-primary'
 }`}
 >
 {item.label}
 </Link>
 </motion.div>
 ))}
 </nav>
 <div className="p-6 border-t border-gray-100">
 <p className="text-xs text-gray-400 uppercase tracking-widest mb-3">Kontakt</p>
 <a href="mailto:info@msc-eschershausen.de" className="block text-sm text-gray-600 hover:text-primary transition-colors mb-1">info@msc-eschershausen.de</a>
 <Link to="/kontakt" onClick={() => setMobileOpen(false)} className="block text-sm text-primary font-medium mt-2">Kontaktformular →</Link>
 </div>
 </motion.div>
 </>
 )}
 </AnimatePresence>
 </div>
 </nav>

 <main className="flex-1 pt-[64px]">
 <AnimatePresence mode="wait">
 <motion.div
 key={location.pathname}
 initial={{ opacity: 0 }}
 animate={{ opacity: 1 }}
 exit={{ opacity: 0 }}
 transition={{ duration: 0.25 }}
 >
 <Routes>
 <Route path="/" element={<HomePage />} />
 <Route path="/ueber-uns" element={<SelbstverstaendnisPage />} />
 <Route path="/vorstand" element={<VorstandPage />} />
 <Route path="/geschichte" element={<GeschichtePage />} />
 <Route path="/galerie" element={<GaleriePage />} />
 <Route path="/kontakt" element={<KontaktPage />} />
 <Route path="/impressum" element={<ImpressumPage />} />
                <Route path="/datenschutz" element={<DatenschutzPage />} />
 <Route path="/admin" element={<AdminPanel onClose={() => navigate('/')} />} />
 <Route path="*" element={<HomePage />} />
 </Routes>
 </motion.div>
 </AnimatePresence>
 </main>

 <footer className="bg-primary text-white/60 text-sm pt-16 px-6 pb-8">
 <div className="max-w-7xl mx-auto">
 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1.5fr] gap-x-12 gap-y-10 pb-12">
 <div>
 <button onClick={() => navigate('/admin')} className="cursor-pointer"><img src="/LogoWhite.png" alt="MSC" className="h-8 w-auto opacity-80 mb-5 hover:opacity-80 transition-opacity" /></button>
 <p className="leading-relaxed max-w-xs text-white/40 text-[13px]">Motorsportclub Eschershausen e.V. im ADAC. Seit 1969 Gemeinschaft, Tradition und Freude an touristischen Fahrten.</p>
 </div>
 <div>
 <h4 className="text-white text-[10px] font-bold uppercase tracking-[3px] mb-5">Verein</h4>
 <ul className="space-y-2.5">
 {navItems.map((n) => (
 <li key={n.path}><Link to={n.path} className="text-white/50 hover:text-warm-light transition-colors text-[13px]">{n.label}</Link></li>
 ))}
 </ul>
 </div>
 <div>
 <h4 className="text-white text-[10px] font-bold uppercase tracking-[3px] mb-5">Kontakt</h4>
 <ul className="space-y-2.5">
 <li><a href="mailto:info@msc-eschershausen.de" className="text-white/50 hover:text-warm-light transition-colors text-[13px]">info@msc-eschershausen.de</a></li>
 <li><Link to="/kontakt" className="text-white/50 hover:text-warm-light transition-colors text-[13px]">Kontaktformular</Link></li>
 <li><Link to="/impressum" className="text-white/50 hover:text-warm-light transition-colors text-[13px]">Impressum</Link></li>
                    <li><Link to="/datenschutz" className="text-white/50 hover:text-warm-light transition-colors text-[13px]">Datenschutzerklärung</Link></li>
 </ul>
 </div>
 <div>
 <h4 className="text-white text-[10px] font-bold uppercase tracking-[3px] mb-5">Links</h4>
 <ul className="space-y-2.5">
 {[
 { label: 'ADAC Niedersachsen-Sachsen-Anhalt', url: 'https://www.adac-niedersachsen-sachsen-anhalt.de' },
 { label: 'Stadt Eschershausen', url: 'http://www.eschershausen.digital' },
 { label: 'Johanniter OV Holzminden', url: 'https://www.johanniter.de/juh/lv-ndsbr/rv-suedniedersachsen/unsere-standorte-einrichtungen-in-suedniedersachsen/einrichtungen-detailseite/ortsverband-holzminden-475/' },
 { label: 'KA Technologies', url: 'https://katechnologies.de' },
 ].map((link) => (
 <li key={link.url}><a href={link.url} target="_blank" rel="noopener" className="text-white/50 hover:text-warm-light transition-colors text-[13px] leading-snug">{link.label}</a></li>
 ))}
 </ul>
 </div>
 </div>

 <div className="border-t border-white/10 pt-6 pb-2 text-[11px] flex flex-col sm:flex-row justify-between items-center gap-2 text-white/30">
 <span>&copy; 2026 MSC Eschershausen e.V. im ADAC</span>
 <span>Realisiert von <a href="https://katechnologies.de" target="_blank" rel="noopener" className="hover:text-warm-light transition-colors">KA Technologies</a></span>
 </div>
 </div>
 </footer>
 </div>
 );
}
