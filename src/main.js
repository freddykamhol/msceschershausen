import './style.css';

const pages = {
 home: () => `
 <section class="hero">
 <div class="hero-inner">
 <h1>Motorsportclub Eschershausen e.V. im ADAC</h1>
 <p>Seit 1969 verbinden wir motorsportliche Tradition mit gelebter Gemeinschaft. Touristische Fahrten, Geselligkeit und ein starkes Miteinander stehen heute im Mittelpunkt unseres Vereinslebens.</p>
 <div class="hero-buttons">
 <a href="#" class="btn btn-primary" data-nav="termine">Termine &amp; Veranstaltungen</a>
 <a href="#" class="btn btn-outline" data-nav="kontakt">Kontakt aufnehmen</a>
 </div>
 </div>
 </section>
 <div class="stats">
 <div class="stats-inner">
 <div class="stat"><div class="stat-num">55+</div><div class="stat-label">Jahre Vereinsgeschichte</div></div>
 <div class="stat"><div class="stat-num">1969</div><div class="stat-label">Gegr&uuml;ndet im ADAC</div></div>
 <div class="stat"><div class="stat-num">20 &euro;</div><div class="stat-label">Jahresbeitrag</div></div>
 </div>
 </div>
 <section class="section">
 <div class="section-inner">
 <div class="section-header">
 <span class="section-label">Nachrichten</span>
 <h2>Aktuelles aus dem Verein</h2>
 <p>Neuigkeiten, Berichte und Ank&uuml;ndigungen rund um den MSC Eschershausen.</p>
 </div>
 <div class="news-grid">
 <article class="news-card">
 <div class="news-date">2025</div>
 <h3>Gr&uuml;nkohlwanderung 2025</h3>
 <p>Unsere traditionelle Gr&uuml;nkohlwanderung steht an. Alle Mitglieder und Freunde des Vereins sind herzlich eingeladen.</p>
 </article>
 <article class="news-card">
 <div class="news-date">2025</div>
 <h3>Spargelfahrt 2025</h3>
 <p>Gemeinsame Ausfahrt in die Spargelsaison &ndash; ein geselliger Tag f&uuml;r die ganze Familie.</p>
 </article>
 <article class="news-card">
 <div class="news-date">2024</div>
 <h3>Jahreshauptversammlung 2024</h3>
 <p>R&uuml;ckblick auf ein erfolgreiches Vereinsjahr mit positiven Entwicklungen und neuen Mitgliedern.</p>
 </article>
 </div>
 </div>
 </section>
 `,

 vorstand: () => `
 <div class="page-header"><div class="page-header-inner"><span class="section-label">Der Verein</span><h1>Vorstand</h1></div></div>
 <section class="section section-alt">
 <div class="section-inner">
 <div class="board-grid">
 ${[
 {name:'Bernd Henke', role:'1. Vorsitzender', img:'/images/bernd.jpg'},
 {name:'Ralf K&auml;se', role:'2. Vorsitzender', img:null},
 {name:'Harald Tietze', role:'Schatzmeister', img:'/images/harald.jpg'},
 {name:'J&uuml;rgen Meinert', role:'Schriftf&uuml;hrer und Pressewart', img:'/images/juergen.jpg'},
 {name:'Kevin Drie&szlig;lein', role:'Touristikwart', img:null},
 {name:'Kerstin Weise', role:'Sport- und Verkehrswartin', img:'/images/kerstin.jpg'}
 ].map(m => `
 <div class="board-card">
 ${m.img
 ? `<img class="board-photo" src="${m.img}" alt="${m.name.replace(/&[a-z]+;/g,'')}" loading="lazy" />`
 : `<div class="board-placeholder">${m.name.charAt(0)}</div>`
 }
 <h3>${m.name}</h3>
 <p>${m.role}</p>
 </div>
 `).join('')}
 </div>
 </div>
 </section>
 `,

 geschichte: () => `
 <div class="page-header"><div class="page-header-inner"><span class="section-label">Chronik</span><h1>Vereinsgeschichte</h1><p class="page-header-sub">Verfasser: Schriftf&uuml;hrer J&uuml;rgen Meinert, zuletzt aktualisiert Februar 2024</p></div></div>
 <section class="section">
 <div class="section-inner prose">
 <div class="timeline-item"><span class="timeline-year">1969</span><div><h3>Gr&uuml;ndung des Vereins</h3><p>Am 20.06.1969 wurde der MSC-Eschershausen e.V. im ADAC gegr&uuml;ndet. 27 Personen waren bei der Gr&uuml;ndungsversammlung im Gasthaus &bdquo;Zum Brauhaus&ldquo; anwesend. Der Gr&uuml;ndungsvorstand: 1. Vorsitzender Dr. med. Albert Lieben, 2. Vorsitzender Hans Vogel, Schriftf&uuml;hrer Claus Kohlweihe, Sportleiter August K&auml;se, Kassenwart J&uuml;rgen Boy, Tourenwart Wolfgang Bauer, Verkehrswart Christian Grupe.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">1970</span><div><h3>Das Vereinsleben entwickelt sich</h3><p>Die erste Jahreshauptversammlung fand am 06.03.1970 statt. Harry Pardey &uuml;bernahm den Vorsitz. Die erste Orientierungsfahrt hatte 81 teilnehmende Fahrzeuge, die erste &bdquo;Ith-Hils-Rallye&ldquo; am 27.09.1970 verzeichnete 134 gestartete Fahrzeuge.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">1971</span><div><h3>20.000 Veranstaltungskilometer</h3><p>Die 2. Ith-Hils-Rallye mit 137 Fahrzeugen. Fast 20.000 km legten die Clubmitglieder zur&uuml;ck. Erste Leistungsabzeichen wurden errungen.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">1972</span><div><h3>Mitgliederzahl angestiegen</h3><p>58 Mitglieder, ansehnliches Vereinsverm&ouml;gen. &Uuml;ber 100 Fahrzeuge bei der Ith-Hils-Rallye. August K&auml;se erhielt das ADAC Gau-Leistungsabzeichen in Gold.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">1974</span><div><h3>Noch mehr motorsportliche Erfolge</h3><p>Gr&ouml;&szlig;te Teilnehmerzahl aller Motorsportclubs im Landkreis Holzminden. 104 Fahrzeuge, 15 Top-TEN-Platzierungen inkl. 2&times; Platz 1 und 6&times; Platz 2.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">1989</span><div><h3>20 Jahre MSC Eschershausen</h3><p>71 Teilnehmer beim Jubil&auml;um. 17 Mitglieder f&uuml;r 20-j&auml;hrige Mitgliedschaft geehrt. Erste Ith-Hils-Rallye in Veranstaltergemeinschaft mit MSC Burgberg Bevern.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">1992</span><div><h3>Wandel zu touristischen Veranstaltungen</h3><p>H&ouml;hepunkt war eine Harz-Heide-Fahrt nach Gifhorn und zur Innerstetalsperre. Touristische Veranstaltungen &uuml;berdurchschnittlich gut besucht.</p></div></div>
 <div class="timeline-item"><span class="timeline-year">Heute</span><div><h3>Tourismus &amp; Gemeinschaft</h3><p>Touristische Aktivit&auml;ten stehen heute im Vordergrund. Geselligkeit, Spa&szlig; und das Wohlf&uuml;hlen in einer Gemeinschaft pr&auml;gen das Vereinsleben. Der Jahresbeitrag betr&auml;gt aktuell 20 Euro.</p></div></div>
 </div>
 </section>
 `,

 termine: () => `
 <div class="page-header"><div class="page-header-inner"><span class="section-label">Kalender</span><h1>Termine &amp; Veranstaltungen</h1></div></div>
 <section class="section section-alt">
 <div class="section-inner">
 <div class="events-list">
 ${[
 {year:'2025', title:'Spargelfahrt 2025', desc:'Gemeinsame Ausfahrt in die Spargelsaison'},
 {year:'2025', title:'Gr&uuml;nkohlwanderung 2025', desc:'Traditionelle Wanderung mit anschlie&szlig;endem Gr&uuml;nkohlessen'},
 {year:'2024', title:'Kartoffelbraten 2024', desc:'Geselliger Abend mit Kartoffelbraten und Musik'},
 {year:'2024', title:'Gr&uuml;nkohlwanderung 2024', desc:'Wanderung durch die herbstliche Landschaft'},
 {year:'2024', title:'Jahreshauptversammlung 2024', desc:'R&uuml;ckblick und Ausblick auf das Vereinsjahr'}
 ].map(e => `
 <div class="event-row">
 <span class="event-year">${e.year}</span>
 <span class="event-title">${e.title}</span>
 <span class="event-desc">&mdash; ${e.desc}</span>
 </div>
 `).join('')}
 </div>
 </div>
 </section>
 `,

 selbstverstaendnis: () => `
 <div class="page-header"><div class="page-header-inner"><span class="section-label">&Uuml;ber uns</span><h1>Selbstverst&auml;ndnis</h1></div></div>
 <section class="section">
 <div class="section-inner prose">
 <p>Die Gr&uuml;ndung des Motorsportclubs Eschershausen e.V. ist in erster Linie auf motorsportliche Aktivit&auml;ten der Vereinsgr&uuml;nder zur&uuml;ckzuf&uuml;hren. Nach nunmehr 55 Jahren hat sich die damalige &bdquo;Interessengemeinschaft Motorsportler&ldquo; in eine gesellschaftliche Interessengemeinschaft gewandelt.</p>
 <p>Touristische Aktivit&auml;ten stehen heute im Vordergrund des Vereinslebens. Hierunter verstehen die Vereinsmitglieder Geselligkeit, Spa&szlig; oder ganz einfach gesagt das Wohlf&uuml;hlen in einer Gemeinschaft, in der das gegenseitige Wissen um die menschlichen St&auml;rken und Schw&auml;chen des Einzelnen und vor allen Dingen die gegenseitige Akzeptanz den Ausschlag zur Vereinszugeh&ouml;rigkeit geben.</p>
 <p>Der j&auml;hrliche Vereinsbeitrag betr&auml;gt aktuell 20,- Euro. Auf eine fr&uuml;here einmalige Aufnahmegeb&uuml;hr wird inzwischen verzichtet. Touristische Veranstaltungen sind Fahrten, Ein- oder Mehrtagesfahrten, Wanderungen oder auch Kartoffelbraten und sonstige Festivitäten.</p>
 <p>Motorsportliche Veranstaltungen finden schon l&auml;nger nicht mehr statt. Die hierf&uuml;r erforderlichen Genehmigungen sind nicht mehr zu erlangen und auch der Kreis potentieller Interessenten hat sich st&auml;ndig verkleinert.</p>
 <p class="prose-author">Verfasser: Schriftf&uuml;hrer J&uuml;rgen Meinert, aktualisiert im Februar 2024<br>F&uuml;r den Vorstand: 1. Vorsitzender Bernd Henke, 2. Vorsitzender Sebastian Binder</p>
 </div>
 </section>
 `,

 kontakt: () => `
 <div class="page-header"><div class="page-header-inner"><span class="section-label">Schreib uns</span><h1>Kontakt</h1></div></div>
 <section class="section section-alt">
 <div class="section-inner">
 <div class="contact-grid">
 <div class="contact-info">
 <h3>MSC Eschershausen e.V. im ADAC</h3>
 <p>Stadtbergstra&szlig;e 34<br>37632 Eschershausen</p>
 <p><strong>E-Mail:</strong> <a href="mailto:info@msc-eschershausen.de">info@msc-eschershausen.de</a></p>
 <div class="contact-note">
 <h4>Mitglied werden?</h4>
 <p>Der Jahresbeitrag betr&auml;gt 20 Euro. Eine Aufnahmegeb&uuml;hr wird nicht erhoben. Schreib uns einfach eine E-Mail.</p>
 </div>
 </div>
 <form class="contact-form" onsubmit="event.preventDefault(); alert('Vielen Dank f&uuml;r Ihre Nachricht.')">
 <label>Name<input type="text" required /></label>
 <label>E-Mail<input type="email" required /></label>
 <label>Nachricht<textarea rows="5" required></textarea></label>
 <button type="submit" class="btn btn-primary">Absenden</button>
 </form>
 </div>
 </div>
 </section>
 `,

 impressum: () => `
 <div class="page-header"><div class="page-header-inner"><span class="section-label">Rechtliches</span><h1>Impressum &amp; Datenschutz</h1></div></div>
 <section class="section">
 <div class="section-inner prose">
 <h2>Inhalte gem&auml;&szlig; &sect;5 DDG</h2>
 <p>MSC Eschershausen<br>Harald Tietze<br>Stadtbergstra&szlig;e 34<br>37632 Eschershausen</p>
 <h2>Kontaktdaten</h2>
 <p>E-Mail: <a href="mailto:info@msc-eschershausen.de">info@msc-eschershausen.de</a></p>
 <h2>Redaktionell verantwortlich</h2>
 <p>Karam Azmy Media<br>Freddy Karam Azmy<br>Neue Stra&szlig;e 3<br>37603 Holzminden</p>
 <h2>EU-Streitschlichtung</h2>
 <p>Die Europ&auml;ische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit: <a href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener">ec.europa.eu/consumers/odr/</a></p>
 </div>
 </section>
 `
};

const navItems = [
 {id:'home', label:'Startseite'},
 {id:'vorstand', label:'Vorstand'},
 {id:'geschichte', label:'Geschichte'},
 {id:'selbstverstaendnis', label:'Selbstverst&auml;ndnis'},
 {id:'termine', label:'Termine'},
 {id:'kontakt', label:'Kontakt'},
];

function render(pageId) {
 const pageFn = pages[pageId] || pages.home;
 const main = document.getElementById('main-content');
 main.style.opacity = '0';
 setTimeout(() => {
 main.innerHTML = pageFn();
 requestAnimationFrame(() => {
 main.style.transition = 'opacity 0.3s ease';
 main.style.opacity = '1';
 });
 }, 100);
 document.querySelectorAll('.nav-links a').forEach(a => {
 a.classList.toggle('active', a.dataset.nav === pageId);
 });
 window.scrollTo({top: 0, behavior: 'instant'});
 history.pushState({page: pageId}, '', pageId === 'home' ? '/' : '#' + pageId);
}

document.querySelector('#app').innerHTML = `
 <nav class="nav" id="nav">
 <div class="nav-inner">
 <a href="#" class="nav-logo" data-nav="home">
 <img src="/logo-desktop.png" alt="MSC Eschershausen" />
 </a>
 <ul class="nav-links" id="navLinks">
 ${navItems.map(n => '<li><a href="#" data-nav="' + n.id + '">' + n.label + '</a></li>').join('')}
 </ul>
 <button class="mobile-toggle" id="mobileToggle" aria-label="Men&uuml;">
 <span></span><span></span><span></span>
 </button>
 </div>
 </nav>
 <main id="main-content"></main>
 <footer class="footer">
 <div class="footer-inner">
 <div class="footer-brand">
 <a href="#" class="nav-logo" data-nav="home">
 <img src="/logo-desktop.png" alt="MSC" style="height:36px;width:auto" />
 </a>
 <p>Motorsportclub Eschershausen e.V. im ADAC. Seit 1969 Gemeinschaft, Tradition und Freude an touristischen Fahrten.</p>
 </div>
 <div>
 <h4>Verein</h4>
 <ul>
 <li><a href="#" data-nav="vorstand">Vorstand</a></li>
 <li><a href="#" data-nav="geschichte">Geschichte</a></li>
 <li><a href="#" data-nav="selbstverstaendnis">Selbstverst&auml;ndnis</a></li>
 <li><a href="#" data-nav="termine">Termine</a></li>
 </ul>
 </div>
 <div>
 <h4>Kontakt</h4>
 <ul>
 <li><a href="mailto:info@msc-eschershausen.de">info@msc-eschershausen.de</a></li>
 <li><a href="#" data-nav="kontakt">Kontaktformular</a></li>
 <li><a href="#" data-nav="impressum">Impressum</a></li>
 </ul>
 </div>
 </div>
 <div class="footer-bottom">
 <span>&copy; 2026 MSC Eschershausen e.V. im ADAC</span>
 </div>
 </footer>
`;

document.addEventListener('click', function(e) {
 var link = e.target.closest('[data-nav]');
 if (link) {
 e.preventDefault();
 render(link.dataset.nav);
 document.getElementById('navLinks').classList.remove('open');
 }
});

window.addEventListener('popstate', function(e) {
 render(e.state && e.state.page ? e.state.page : 'home');
});

var initPage = location.hash.replace('#','') || 'home';
render(pages[initPage] ? initPage : 'home');

document.getElementById('mobileToggle').addEventListener('click', function() {
 document.getElementById('navLinks').classList.toggle('open');
});
