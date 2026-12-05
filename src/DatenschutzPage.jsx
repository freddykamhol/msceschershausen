import { motion } from 'framer-motion'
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

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.35, delay: i * 0.04, ease: [0.25, 0.1, 0.25, 1] }
  })
}

const stagger = {
  visible: { transition: { staggerChildren: 0.04 } }
}

export default function DatenschutzPage() {
  return (
    <>
      <PageHeader label="Rechtliches" title="Datenschutzerklärung" />
      <section className="py-24 px-6 bg-white">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="max-w-3xl mx-auto space-y-8 text-[15px] leading-[1.85] text-text-light"
        >
          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">1. Verantwortlicher</h2>
            <p>
              Verantwortlich für die Datenverarbeitung auf dieser Website ist:<br /><br />
              MSC Eschershausen e.&nbsp;V.<br />
              Vertreten durch: Harald Tietze (Schatzmeister)<br />
              Stadtbergstraße 34<br />
              37632 Eschershausen<br />
              E-Mail: <a href="mailto:info@msc-eschershausen.de" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">info@msc-eschershausen.de</a>
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">2. Technische Umsetzung</h2>
            <p>
              Die Website wird technisch betrieben von:<br /><br />
              KA Technologies<br />
              Freddy Karam Azmy<br />
              Neue Straße 3<br />
              37603 Holzminden
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">3. Erhebung und Verarbeitung personenbezogener Daten</h2>
            <p>
              Wir verarbeiten personenbezogene Daten nur, soweit dies zur Bereitstellung einer funktionsfähigen Website sowie unserer Inhalte und Leistungen erforderlich ist. Die Verarbeitung erfolgt regelmäßig nur nach Einwilligung der betroffenen Person oder auf Grundlage einer gesetzlichen Erlaubnis.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">4. Server-Logfiles</h2>
            <p>
              Bei jedem Aufruf der Website erfasst unser System automatisiert Daten vom aufrufenden Browser. Diese werden in Logfiles gespeichert:<br /><br />
              • IP-Adresse des aufrufenden Rechners<br />
              • Datum und Uhrzeit des Zugriffs<br />
              • Aufgerufene URL und Referrer-URL<br />
              • Browsertyp und Betriebssystem<br /><br />
              Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO. Die Speicherung dient der Sicherheit und Funktionsfähigkeit der Website. Die Daten werden nach spätestens 30 Tagen gelöscht.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">5. Kontaktformular</h2>
            <p>
              Wenn Sie das Kontaktformular nutzen, werden folgende Daten verarbeitet:<br /><br />
              • Name<br />
              • E-Mail-Adresse<br />
              • Nachrichtentext<br /><br />
              Die Daten werden ausschließlich zur Bearbeitung Ihrer Anfrage verwendet und per E-Mail an den Verein übermittelt. Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;b DSGVO (Vertragserfüllung bzw. vorvertragliche Maßnahmen). Die Daten werden nach abschließender Bearbeitung gelöscht, sofern keine gesetzlichen Aufbewahrungspflichten bestehen.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">6. Lokale Speicherung im Browser (LocalStorage)</h2>
            <p>
              Diese Website nutzt den LocalStorage Ihres Browsers, um bestimmte Einstellungen und Sitzungsdaten lokal auf Ihrem Endgerät zu speichern. Dabei werden folgende Daten gespeichert:<br /><br />
              • Admin-Sitzungstoken (nach Anmeldung im Verwaltungsbereich)<br />
              • Redaktionelle Entwürfe (Nachrichten, Veranstaltungen, Galerie-Einträge)<br /><br />
              Diese Daten verbleiben ausschließlich auf Ihrem Endgerät und werden nicht an unseren Server übertragen. Sie können den LocalStorage jederzeit über Ihre Browsereinstellungen löschen. Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO (berechtigtes Interesse an einer funktionierenden Website-Verwaltung).
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">7. Authentifizierung und Verwaltungsbereich</h2>
            <p>
              Der Verwaltungsbereich der Website ist passwortgeschützt. Nach erfolgreicher Anmeldung wird ein JWT-Token (JSON Web Token) erzeugt, der für die Dauer der Sitzung im LocalStorage Ihres Browsers gespeichert wird. Das Token enthält keine personenbezogenen Daten und dient ausschließlich der Autorisierung gegenüber dem Server.<br /><br />
              Der Login-Bereich ist durch Rate-Limiting geschützt: maximal 10 Anmeldeversuche pro 15 Minuten. Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO (Sicherheit der Website).
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">8. Bildergalerie und Dateiuploads</h2>
            <p>
              Im Verwaltungsbereich können Bilder hochgeladen werden. Diese werden auf unserem Server gespeichert und bei der Anzeige optimiert (Größenanpassung, Konvertierung in das WebP-Format). Die hochgeladenen Dateien sind über die Website öffentlich zugänglich.<br /><br />
              Beim Upload werden folgende Daten verarbeitet:<br /><br />
              • Dateiname und Dateityp<br />
              • Zeitpunkt des Uploads<br />
              • Benutzername des hochladenden Administrators<br /><br />
              Rechtsgrundlage ist Art.&nbsp;6 Abs.&nbsp;1 lit.&nbsp;f DSGVO (berechtigtes Interesse an der Darstellung des Vereinslebens).
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">9. Sicherheitsmaßnahmen</h2>
            <p>
              Wir treffen technische und organisatorische Maßnahmen, um Ihre Daten gegen Verlust, Zerstörung, Zugriff und Manipulation zu schützen:<br /><br />
              • HTTPS-Verschlüsselung der Datenübertragung<br />
              • Security-Headers (Helmet-Middleware)<br />
              • Rate-Limiting für API-Anfragen und Login-Versuche<br />
              • Input-Sanitization zur Verhinderung von XSS-Angriffen<br />
              • Passwort-Hashing mit bcrypt<br />
              • JWT-Token-basierte Authentifizierung
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">10. Keine Cookies</h2>
            <p>
              Diese Website verwendet keine Tracking-Cookies, Analyse-Cookies oder Marketing-Cookies. Es werden ausschließlich technische Session-Daten im LocalStorage gespeichert (siehe Abschnitt 6). Eine Cookie-Banner-Einwilligung ist daher nicht erforderlich.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">11. Keine Drittanbieter-Dienste</h2>
            <p>
              Diese Website bindet keine externen Dienste wie Google Analytics, Google Fonts, Social-Media-Plugins, YouTube-Videos oder CDN-Dienste ein. Alle Ressourcen (Bilder, Schriften, Skripte) werden ausschließlich vom eigenen Server ausgeliefert. Es findet keine Datenübermittlung an Drittanbieter statt.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">12. Speicherdauer</h2>
            <p>
              Personenbezogene Daten werden gelöscht, sobald der Zweck der Speicherung entfällt. Eine Speicherung kann darüber hinaus erfolgen, wenn dies durch gesetzliche Vorschriften vorgesehen ist. Kontaktformulardaten werden nach Abschluss der Bearbeitung gelöscht. Server-Logfiles werden nach 30 Tagen gelöscht.
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">13. Ihre Rechte</h2>
            <p>
              Sie haben gegenüber dem Verantwortlichen folgende Rechte:<br /><br />
              • <strong>Auskunftsrecht</strong> (Art.&nbsp;15 DSGVO): Sie können Auskunft über die bei uns gespeicherten personenbezogenen Daten verlangen.<br />
              • <strong>Berichtigungsrecht</strong> (Art.&nbsp;16 DSGVO): Sie können die Berichtigung unrichtiger oder unvollständiger Daten verlangen.<br />
              • <strong>Löschungsrecht</strong> (Art.&nbsp;17 DSGVO): Sie können die Löschung Ihrer Daten verlangen, sofern keine gesetzlichen Aufbewahrungspflichten entgegenstehen.<br />
              • <strong>Einschränkung der Verarbeitung</strong> (Art.&nbsp;18 DSGVO): Sie können unter bestimmten Voraussetzungen die Einschränkung der Verarbeitung verlangen.<br />
              • <strong>Datenübertragbarkeit</strong> (Art.&nbsp;20 DSGVO): Sie können die Herausgabe Ihrer Daten in einem strukturierten, maschinenlesbaren Format verlangen.<br />
              • <strong>Widerspruchsrecht</strong> (Art.&nbsp;21 DSGVO): Sie können der Verarbeitung widersprechen, wenn diese auf berechtigtem Interesse beruht.<br />
              • <strong>Widerrufsrecht</strong>: Erteilte Einwilligungen können Sie jederzeit mit Wirkung für die Zukunft widerrufen.<br /><br />
              Zur Ausübung Ihrer Rechte wenden Sie sich bitte an: <a href="mailto:info@msc-eschershausen.de" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">info@msc-eschershausen.de</a>
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">14. Beschwerderecht bei der Aufsichtsbehörde</h2>
            <p>
              Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren, wenn Sie der Ansicht sind, dass die Verarbeitung Ihrer Daten gegen datenschutzrechtliche Vorschriften verstößt. Die zuständige Aufsichtsbehörde ist:<br /><br />
              Landesbeauftragte für den Datenschutz Niedersachsen (LfD)<br />
              Prinzenstraße 5<br />
              30159 Hannover<br />
              <a href="https://lfd.niedersachsen.de" target="_blank" rel="noopener noreferrer" className="text-warm font-semibold underline underline-offset-4 decoration-warm/30 hover:decoration-warm transition-all">lfd.niedersachsen.de</a>
            </p>
          </motion.div>

          <motion.div variants={fadeUp}>
            <h2 className="font-heading text-xl text-primary mt-8 mb-3">15. Stand und Aktualisierung</h2>
            <p>
              Diese Datenschutzerklärung hat den Stand vom 5. Dezember 2026. Wir behalten uns vor, diese Erklärung anzupassen, damit sie stets den aktuellen rechtlichen Anforderungen entspricht oder um Änderungen unserer Leistungen umzusetzen.
            </p>
          </motion.div>
        </motion.div>
      </section>
    </>
  )
}
