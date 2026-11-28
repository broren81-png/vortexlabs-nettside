/* Vortex Labs Norway – felles skript. Ingen avhengigheter. Statistikk (bare etter samtykke) ligger i samtykke.js. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var params = new URLSearchParams(location.search);

  /* Språk: tekster i nettleseren følger <html lang>. Norsk er standard. Nytt språk: legg til en oppføring i TXT. */
  var LANG = (document.documentElement && document.documentElement.lang) || 'nb';
  var TXT = {
    nb: {
      kr: function (n) { return Math.round(n).toLocaleString('nb-NO') + ' kr'; },
      tid: [['dag', 'dager'], ['time', 'timer'], ['minutt', 'minutter'], 'og'],
      inngarI: 'Inngår i ', inngar: 'Inngår', kreves: ' (kreves av valgt funksjon)',
      inkl: function (eks, inkl) { return 'eks. mva. · ca. ' + inkl + ' inkl. mva.'; },
      varselNettside: 'Nettside med innlogging, administrasjon eller betaling nærmer seg en webapp. Vi vurderer hva som passer best.',
      varselIndividuell: 'Denne kombinasjonen bør vurderes individuelt. Estimatet er et utgangspunkt, og endelig pris kan bli både høyere og lavere.',
      est: ['Valgt utgangspunkt: ', '. Antall timer: ', '. Funksjoner: ', '. Veiledende estimat: ', ' eks. mva.', 'Interesse for app: '],
      feil: { navn: 'Skriv inn navnet ditt.', bedrift: 'Skriv inn bedriftsnavnet. Skriv «Privat» hvis du ikke har bedrift.', epost: 'Skriv inn en gyldig e-postadresse.', telefon: 'Telefonnummeret ser ikke riktig ut.', nettside: 'Skriv adressen med https:// foran.', tjeneste: 'Velg hva henvendelsen gjelder.', beskrivelse: 'Fortell oss litt om prosjektet (minst 10 tegn).' },
      sikkerhetFeil: 'Sikkerhetskontrollen kunne ikke fullføres. Last siden på nytt og prøv igjen.', sikkerhetLast: 'Sikkerhetskontrollen kunne ikke lastes. Last siden på nytt og prøv igjen.', sikkerhetFullfor: 'Fullfør sikkerhetskontrollen og prøv igjen.',
      sender: 'Sender …', send: 'Send henvendelse', takk: 'Takk, henvendelsen er sendt. Vi svarer deg på e-post så raskt vi kan.',
      ikkeBekreftet: 'Vi kunne ikke bekrefte innsendingen. Prøv igjen.', nett: 'Vi kunne ikke bekrefte innsendingen. Sjekk nettet og prøv igjen.', serverTekst: true,
      valuta: 'ca.', forslag: 'Denne siden finnes også på norsk.', bytt: 'Bytt til norsk', lukk: 'Lukk',
    },
    en: {
      kr: function (n) { return 'NOK\u00a0' + Math.round(n).toLocaleString('en-GB'); },
      tid: [['day', 'days'], ['hour', 'hours'], ['minute', 'minutes'], 'and'],
      inngarI: 'Included in ', inngar: 'Included', kreves: ' (required by a selected feature)',
      inkl: function (eks, inkl) { return 'excl. VAT · approx. ' + inkl + ' incl. 25% Norwegian VAT (customers in Norway)'; },
      varselNettside: 'A website with login, administration or payment is close to a web app. We will assess what suits you best.',
      varselIndividuell: 'This combination should be assessed individually. The estimate is a starting point, and the final price may be higher or lower.',
      est: ['Selected starting point: ', '. Number of hours: ', '. Features: ', '. Indicative estimate: ', ' excl. VAT', 'Interested in app: '],
      feil: { navn: 'Please enter your name.', bedrift: 'Please enter your company name. Write “Private” if you do not have a company.', epost: 'Please enter a valid email address.', telefon: 'The phone number does not look right. Include the country code, e.g. +44.', nettside: 'Please write the address with https:// in front.', tjeneste: 'Please choose what your enquiry is about.', beskrivelse: 'Please tell us a little about the project (at least 10 characters).' },
      sikkerhetFeil: 'The security check could not be completed. Please reload the page and try again.', sikkerhetLast: 'The security check could not be loaded. Please reload the page and try again.', sikkerhetFullfor: 'Please complete the security check and try again.',
      sender: 'Sending …', send: 'Send enquiry', takk: 'Thank you, your enquiry has been sent. We will reply by email as soon as we can.',
      ikkeBekreftet: 'We could not confirm the submission. Please try again.', nett: 'We could not confirm the submission. Please check your connection and try again.', serverTekst: false,
      valuta: 'approx.', forslag: 'This page is also available in English.', bytt: 'Switch to English', lukk: 'Close',
    },
    de: {
      kr: function (n) { return Math.round(n).toLocaleString('de-DE') + '\u00a0NOK'; },
      tid: [['Tag', 'Tage'], ['Stunde', 'Stunden'], ['Minute', 'Minuten'], 'und'],
      inngarI: 'Enthalten in ', inngar: 'Enthalten', kreves: ' (für eine gewählte Funktion erforderlich)',
      inkl: function (eks, inkl) { return 'zzgl. MwSt. · ca. ' + inkl + ' inkl. 25 % norwegischer MwSt. (Kunden in Norwegen)'; },
      varselNettside: 'Eine Webseite mit Login, Verwaltung oder Bezahlung ist schon nah an einer Web-App. Wir prüfen, was am besten passt.',
      varselIndividuell: 'Diese Kombination sollte individuell geprüft werden. Die Schätzung ist ein Ausgangspunkt, der endgültige Preis kann höher oder niedriger ausfallen.',
      est: ['Gewählter Ausgangspunkt: ', '. Anzahl Stunden: ', '. Funktionen: ', '. Unverbindliche Schätzung: ', ' zzgl. MwSt.', 'Interesse an App: '],
      feil: { navn: 'Bitte geben Sie Ihren Namen ein.', bedrift: 'Bitte geben Sie Ihr Unternehmen an. Schreiben Sie „Privat“, wenn Sie kein Unternehmen haben.', epost: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.', telefon: 'Die Telefonnummer scheint nicht korrekt zu sein. Bitte mit Ländervorwahl, z. B. +49.', nettside: 'Bitte geben Sie die Adresse mit https:// ein.', tjeneste: 'Bitte wählen Sie, worum es geht.', beskrivelse: 'Bitte beschreiben Sie Ihr Projekt kurz (mindestens 10 Zeichen).' },
      sikkerhetFeil: 'Die Sicherheitsprüfung konnte nicht abgeschlossen werden. Bitte laden Sie die Seite neu und versuchen Sie es erneut.', sikkerhetLast: 'Die Sicherheitsprüfung konnte nicht geladen werden. Bitte laden Sie die Seite neu und versuchen Sie es erneut.', sikkerhetFullfor: 'Bitte schließen Sie die Sicherheitsprüfung ab und versuchen Sie es erneut.',
      sender: 'Wird gesendet …', send: 'Anfrage senden', takk: 'Vielen Dank, Ihre Anfrage wurde gesendet. Wir antworten Ihnen so schnell wie möglich per E-Mail.',
      ikkeBekreftet: 'Wir konnten den Versand nicht bestätigen. Bitte versuchen Sie es erneut.', nett: 'Wir konnten den Versand nicht bestätigen. Bitte prüfen Sie Ihre Verbindung und versuchen Sie es erneut.', serverTekst: false,
      valuta: 'ca.', forslag: 'Diese Seite gibt es auch auf Deutsch.', bytt: 'Auf Deutsch wechseln', lukk: 'Schließen',
    },
  };
  var T = TXT[LANG] || TXT.nb;
  var kr = T.kr;
  var lagre = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* privat modus o.l. */ } };
  var hent = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var maal = function (navn, p) { if (typeof window.vlStatistikk === 'function') window.vlStatistikk(navn, p || {}); };

  /* Kampanjepriser: etter sluttdato vises ordinær prisantydning (dato i norsk tid) */
  var idag = (function () { try { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Oslo' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } })();
  $$('[data-kampanje-slutt]').forEach(function (el) { if (idag > el.getAttribute('data-kampanje-slutt')) el.hidden = true; });
  $$('[data-kampanje-etter]').forEach(function (el) { if (idag > el.getAttribute('data-kampanje-etter')) el.hidden = false; });

  /* Nedtelling til kampanjen utløper (dager, timer, minutter). Ved utløp fjernes kampanjemerkingen. */
  var nedtellinger = $$('[data-nedtelling]');
  if (nedtellinger.length) {
    var flertall = function (n, en, fler) { return n + ' ' + (n === 1 ? en : fler); };
    var avslutt = function () {
      $$('[data-kampanje-slutt]').forEach(function (el) { el.hidden = true; });
      $$('[data-kampanje-etter]').forEach(function (el) { el.hidden = false; });
    };
    var oppdater = function () {
      var igjen = false;
      nedtellinger.forEach(function (el) {
        var ms = Date.parse(el.getAttribute('data-nedtelling')) - Date.now();
        if (!(ms > 0)) return;
        igjen = true;
        var min = Math.ceil(ms / 60000), d = Math.floor(min / 1440), t = Math.floor((min % 1440) / 60), m = min % 60;
        el.querySelector('span').textContent = flertall(d, T.tid[0][0], T.tid[0][1]) + ', ' + flertall(t, T.tid[1][0], T.tid[1][1]) + ' ' + T.tid[3] + ' ' + flertall(m, T.tid[2][0], T.tid[2][1]);
        el.hidden = false;
      });
      if (!igjen) { avslutt(); clearInterval(tidtaker); }
    };
    var tidtaker = setInterval(oppdater, 30000);
    oppdater();
  }

  /* Meny på mobil */
  var knapp = $('.menyknapp'), meny = $('#meny');
  if (knapp && meny) {
    knapp.addEventListener('click', function () {
      var apen = meny.classList.toggle('apen');
      knapp.setAttribute('aria-expanded', apen ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && meny.classList.contains('apen')) { meny.classList.remove('apen'); knapp.setAttribute('aria-expanded', 'false'); knapp.focus(); }
    });
  }

  /* Språkvelger: husk valget lokalt. Språkforslag ut fra nettleserens språk, uten automatisk videresending. */
  $$('.sprakvelger a[data-sprak]').forEach(function (a) { a.addEventListener('click', function () { lagre('vl-sprak', a.getAttribute('data-sprak')); }); });
  (function () {
    if (hent('vl-sprak') || hent('vl-sprakforslag') || typeof navigator === 'undefined') return;
    var onsket = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase().slice(0, 2);
    if (onsket === 'no' || onsket === 'nn') onsket = 'nb';
    if (!onsket || onsket === LANG || !TXT[onsket]) return;
    var lenke = $('.sprakvelger a[data-sprak="' + onsket + '"]');
    var alt = $('link[rel="alternate"][hreflang="' + onsket + '"]');
    if (!lenke || !alt) return; // bare når akkurat denne siden finnes på brukerens språk
    var boks = document.createElement('div');
    boks.className = 'sprakforslag'; boks.setAttribute('role', 'region'); boks.setAttribute('lang', onsket);
    boks.setAttribute('aria-label', TXT[onsket].forslag);
    boks.innerHTML = '<div class="ramme"><span></span><a></a><button type="button"></button></div>';
    $('span', boks).textContent = TXT[onsket].forslag;
    var a = $('a', boks); a.href = lenke.getAttribute('href'); a.textContent = TXT[onsket].bytt; a.setAttribute('hreflang', onsket);
    a.addEventListener('click', function () { lagre('vl-sprak', onsket); });
    var x = $('button', boks); x.textContent = '×'; x.setAttribute('aria-label', TXT[onsket].lukk);
    x.addEventListener('click', function () { lagre('vl-sprakforslag', '1'); boks.remove(); });
    var topp = $('.topp'); if (topp && topp.parentNode) topp.parentNode.insertBefore(boks, topp.nextSibling);
  })();

  /* Veiledende priser i EUR, USD og GBP (bare på sider med valutadata). NOK er alltid den bindende prisen. */
  var valutaEl = $('#valutadata'), V = null;
  try { V = valutaEl ? JSON.parse(valutaEl.textContent) : null; } catch (e) { V = null; }
  var oppdaterKalkValuta = null;
  var FORMAT = { EUR: '€', USD: 'US$', GBP: '£' };
  var omregn = function (nokBelop, kode) {
    var x = nokBelop / V.kurser[kode];
    var avrundet = x >= 1000 ? Math.round(x / 10) * 10 : Math.round(x);
    return T.valuta + ' ' + FORMAT[kode] + avrundet.toLocaleString(LANG === 'de' ? 'de-DE' : 'en-GB');
  };
  var valgtValuta = function () { var v = hent('vl-valuta'); return V && V.kurser && V.kurser[v] ? v : 'NOK'; };
  var visValuta = function () {
    if (!V) return;
    var kode = valgtValuta();
    $$('[data-nok]').forEach(function (el) {
      var neste = el.nextElementSibling, finnes = neste && neste.classList && neste.classList.contains('veiledende');
      if (kode === 'NOK') { if (finnes) neste.remove(); return; }
      var tekst = '(' + omregn(Number(el.getAttribute('data-nok')), kode) + ')';
      if (finnes) neste.textContent = tekst;
      else { var s = document.createElement('span'); s.className = 'veiledende'; s.textContent = tekst; el.insertAdjacentElement('afterend', s); }
    });
    $$('[data-valutavelger] button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-valuta') === kode ? 'true' : 'false'); });
    if (typeof oppdaterKalkValuta === 'function') oppdaterKalkValuta();
  };
  $$('[data-valutavelger] button').forEach(function (b) {
    b.addEventListener('click', function () { lagre('vl-valuta', b.getAttribute('data-valuta')); visValuta(); maal('velg_valuta', { valuta: b.getAttribute('data-valuta') }); });
  });

  /* Fram-animasjon */
  var deler = $$('.fram');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (oppf) {
      oppf.forEach(function (o) { if (o.isIntersecting) { o.target.classList.add('synlig'); obs.unobserve(o.target); } });
    }, { threshold: 0.08 });
    deler.forEach(function (d) { obs.observe(d); });
  } else { deler.forEach(function (d) { d.classList.add('synlig'); }); }

  /* Lysboks */
  var boks = $('#lysboks');
  if (boks && typeof boks.showModal === 'function') {
    var bilde = document.createElement('img'); boks.appendChild(bilde);
    $$('button.zoom').forEach(function (b) {
      b.addEventListener('click', function () {
        bilde.src = b.getAttribute('data-stort');
        var img = $('img', b); bilde.alt = img ? img.alt : '';
        boks.showModal();
      });
    });
    $('button', boks).addEventListener('click', function () { boks.close(); });
    boks.addEventListener('click', function (e) { if (e.target === boks) boks.close(); });
  } else { $$('button.zoom').forEach(function (b) { b.style.cursor = 'default'; }); }

  /* Filter på prosjekter */
  var filterknapper = $$('.filter button');
  if (filterknapper.length) {
    var velg = function (f) {
      filterknapper.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === f ? 'true' : 'false'); });
      $$('#prosjektliste .prosjekt').forEach(function (p) {
        var k = (p.getAttribute('data-kategorier') || '').split(' ');
        p.hidden = !(f === 'alle' || k.indexOf(f) !== -1);
        if (!p.hidden) p.classList.add('synlig');
      });
    };
    filterknapper.forEach(function (b) { b.addEventListener('click', function () { velg(b.getAttribute('data-filter')); }); });
    var fra = params.get('filter');
    if (fra && $('.filter button[data-filter="' + fra + '"]')) velg(fra);
  }

  /* Priskalkulator */
  var kalk = $('#kalk'), dataEl = $('#prisdata');
  if (kalk && dataEl) {
    var P = JSON.parse(dataEl.textContent);
    var pakker = {}; P.pakker.forEach(function (p) { pakker[p.id] = p; });
    var tillegg = {}; P.tillegg.forEach(function (t) { tillegg[t.id] = t; });

    var regn = function () {
      var pakke = pakker[(kalk.querySelector('input[name="pakke"]:checked') || {}).value];
      if (!pakke) return;
      var inkl = pakke.inkluderer || [];
      var valgt = [], auto = [];
      // Fjern tidligere automatiske valg; de legges til på nytt hvis de fortsatt kreves
      $$('input[name="tillegg"][data-auto="1"]', kalk).forEach(function (cb) { cb.checked = false; cb.removeAttribute('data-auto'); });
      $$('input[name="tillegg"]', kalk).forEach(function (cb) {
        var id = cb.value, tekst = $('[data-tilleggstekst="' + id + '"]', kalk);
        if (inkl.indexOf(id) !== -1) {
          cb.checked = true; cb.disabled = true; tekst.textContent = T.inngarI + pakke.navn;
        } else {
          if (cb.disabled) { cb.disabled = false; cb.checked = false; }
          tekst.textContent = '+ ' + kr(tillegg[id].pris);
          if (cb.checked) valgt.push(id);
        }
      });
      // Avhengigheter: et tillegg som krever et annet, legger det til automatisk
      valgt.slice().forEach(function (id) {
        (tillegg[id].krever || []).forEach(function (k) {
          if (inkl.indexOf(k) === -1 && valgt.indexOf(k) === -1) { valgt.push(k); auto.push(k); }
        });
      });
      $$('input[name="tillegg"]', kalk).forEach(function (cb) {
        if (auto.indexOf(cb.value) !== -1) { cb.checked = true; cb.setAttribute('data-auto', '1'); $('[data-tilleggstekst="' + cb.value + '"]', kalk).textContent = '+ ' + kr(tillegg[cb.value].pris) + T.kreves; }
      });
      var sum = pakke.pris, linjer = ['<li><span>' + pakke.navn + '</span><span>' + kr(pakke.pris) + '</span></li>'];
      inkl.forEach(function (id) { linjer.push('<li><span>' + tillegg[id].navn + '</span><span>' + T.inngar + '</span></li>'); });
      valgt.forEach(function (id) { sum += tillegg[id].pris; linjer.push('<li><span>' + tillegg[id].navn + '</span><span>+ ' + kr(tillegg[id].pris) + '</span></li>'); });
      $('#kalk-sum').textContent = kr(sum);
      $('#kalk-inkl').textContent = T.inkl(kr(sum), kr(sum * (1 + P.mva)));
      sisteSum = sum; if (oppdaterKalkValuta) oppdaterKalkValuta();
      $('#kalk-linjer').innerHTML = linjer.join('');

      var iv = P.individuellVurdering, varsler = [];
      var komb = iv.kombinasjoner.some(function (k) { return k.every(function (id) { return valgt.indexOf(id) !== -1 || inkl.indexOf(id) !== -1; }); });
      if (pakke.type === 'nettside' && (valgt.indexOf('admin') !== -1 || valgt.indexOf('betaling') !== -1 || valgt.indexOf('konto') !== -1)) varsler.push(T.varselNettside);
      if (valgt.length >= iv.maksTillegg || komb) varsler.push(T.varselIndividuell);
      $('#kalk-varsel').innerHTML = varsler.map(function (v) { return '<p class="varsel">' + v + '</p>'; }).join('');

      var alle = inkl.concat(valgt);
      var q = new URLSearchParams({ tjeneste: pakke.type === 'nettside' ? 'tilbud-nettside' : pakke.type === 'webapp' ? 'tilbud-webapp' : 'tilbud-app', pakke: pakke.id, tillegg: valgt.join(','), estimat: String(sum) });
      $('#kalk-tilbud').href = (kalk.getAttribute('data-kontakt') || '/kontakt/') + '?' + q.toString();
      $('#kalk-tilbud').setAttribute('data-oppsummering', pakke.navn + (alle.length ? ' + ' + alle.map(function (id) { return tillegg[id].navn; }).join(', ') : ''));
    };
    var sisteSum = 0, brukt = false;
    var kalkValuta = $('#kalk-valuta');
    oppdaterKalkValuta = function () {
      if (!kalkValuta || !V) return;
      var kode = valgtValuta();
      kalkValuta.textContent = kode === 'NOK' ? '' : omregn(sisteSum, kode);
    };
    kalk.addEventListener('change', function () {
      regn();
      if (!brukt) { brukt = true; maal('bruk_priskalkulator', { sprak: LANG }); }
    });
    $('#kalk-tilbud').addEventListener('click', function () {
      var pk = (kalk.querySelector('input[name="pakke"]:checked') || {}).value || '';
      maal('klikk_tilbud_kalkulator', { pakke: /^[a-z0-9-]{1,40}$/.test(pk) ? pk : '', estimat_nok: sisteSum, sprak: LANG });
    });
    regn();
  }

  visValuta();

  /* Tilbudsskjema */
  var skjema = $('#tilbudsskjema');
  if (skjema) {
    var tj = $('#tjeneste'), modellFelt = $('#kjopsmodell-felt');
    var visModell = function () {
      modellFelt.hidden = tj.value !== 'kjop-app' && tj.value !== 'interesseliste';
      skjema.elements.kjopsmodell.disabled = modellFelt.hidden;
    };
    if (Array.from(tj.options).some(function (o) { return o.value === params.get('tjeneste'); })) tj.value = params.get('tjeneste');
    tj.addEventListener('change', visModell); visModell();

    // Estimat fra kalkulatoren
    var pakke = params.get('pakke'), est = params.get('estimat'), till = params.get('tillegg'), produkt = params.get('produkt');
    var estTekst = '', timerValgt = params.get('timer');
    if (pakke) {
      estTekst = T.est[0] + pakke.replace(/[^a-z0-9-]/g, '').slice(0, 60);
      if (timerValgt && /^\d{1,3}$/.test(timerValgt)) estTekst += T.est[1] + timerValgt;
      if (till) estTekst += T.est[2] + till.replace(/[^a-z0-9,-]/g, '').slice(0, 120).split(',').filter(Boolean).join(', ');
      if (est && /^\d{1,9}$/.test(est)) estTekst += T.est[3] + kr(+est) + T.est[4];
    }
    if (produkt && produkt !== 'northcast') estTekst = T.est[5] + produkt.replace(/[^a-z0-9-]/g, '').slice(0, 60);
    if (estTekst) { var eb = $('#estimat'); eb.textContent = estTekst; eb.hidden = false; $('#estimat-felt').value = estTekst; }

    // Hvilken side kunden kom fra (bare adressen på vår egen nettside, ingen sporing)
    var kilde = params.get('kilde') || '';
    var lokalSti = function (s) { return s.length <= 120 && /^\/(?:[a-z0-9-]+\/)*$/.test(s); };
    if (!lokalSti(kilde) && document.referrer) {
      var forrigeSide = new URL(document.referrer);
      kilde = forrigeSide.origin === location.origin ? forrigeSide.pathname : '';
    }
    kilde = lokalSti(kilde) && kilde !== '/kontakt/' && kilde !== location.pathname ? kilde : '';
    $('#kilde-felt').value = kilde;

    var regler = {
      navn: function (v) { return v.trim().length < 2 ? T.feil.navn : ''; },
      bedrift: function (v) { return v.trim().length < 2 ? T.feil.bedrift : ''; },
      epost: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : T.feil.epost; },
      telefon: function (v) { return v.trim() && !/^[+\d\s()-]{5,30}$/.test(v.trim()) ? T.feil.telefon : ''; },
      nettside: function (v) { return v.trim() && !/^https?:\/\/\S+\.\S+/.test(v.trim()) ? T.feil.nettside : ''; },
      tjeneste: function (v) { return v ? '' : T.feil.tjeneste; },
      beskrivelse: function (v) { return v.trim().length < 10 ? T.feil.beskrivelse : ''; },
    };
    var sjekk = function (navn) {
      var el = skjema.elements[navn], f = regler[navn](el.value), feilEl = $('#' + navn + '-feil');
      el.setAttribute('aria-invalid', f ? 'true' : 'false');
      if (f) el.setAttribute('aria-describedby', navn + '-feil'); else el.removeAttribute('aria-describedby');
      feilEl.textContent = f; return !f;
    };
    Object.keys(regler).forEach(function (n) { skjema.elements[n].addEventListener('blur', function () { sjekk(n); }); });

    var status = $('#skjemastatus'), send = $('#send-knapp');
    var visStatus = function (type, melding) {
      status.className = 'skjemastatus vis ' + type;
      status.textContent = melding;
      status.focus();
    };
    var endepunkt = ($('meta[name="skjema-endepunkt"]') || {}).content;
    var sikkerhetsfelt = $('#skjema-sikkerhet');
    if (!endepunkt || !sikkerhetsfelt || !sikkerhetsfelt.dataset.sitekey) return;

    var widget, sikkerhetstoken = '', forrigeData, referanse;
    var script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = function () {
      widget = window.turnstile.render(sikkerhetsfelt, {
        sitekey: sikkerhetsfelt.dataset.sitekey,
        action: 'kontakt',
        size: 'flexible',
        language: LANG === 'nb' ? 'nb' : LANG,
        callback: function (token) { sikkerhetstoken = token; send.disabled = false; },
        'expired-callback': function () { sikkerhetstoken = ''; },
        'error-callback': function () {
          sikkerhetstoken = '';
          visStatus('feil', T.sikkerhetFeil);
        }
      });
    };
    script.onerror = function () { visStatus('feil', T.sikkerhetLast); };
    document.head.appendChild(script);

    skjema.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (send.disabled) return;
      var ok = Object.keys(regler).map(sjekk).every(Boolean);
      if (!ok) { var forste = $('[aria-invalid="true"]', skjema); if (forste) forste.focus(); return; }
      if (!sikkerhetstoken) {
        visStatus('feil', T.sikkerhetFullfor);
        return;
      }
      var data = Object.fromEntries(new FormData(skjema));
      var utkast = JSON.stringify(data);
      if (utkast !== forrigeData) {
        referanse = crypto.randomUUID();
        forrigeData = utkast;
      }
      data.referanse = referanse;
      data.sikkerhetstoken = sikkerhetstoken;
      send.disabled = true;
      send.textContent = T.sender;
      try {
        var respons = await fetch(endepunkt, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data), signal: AbortSignal.timeout(16000)
        });
        var svar = await respons.json().catch(function () { return {}; });
        if (respons.ok && svar.ok === true) {
          // Bare tjenestekategorien sendes, aldri skjemainnhold. Ingenting sendes uten samtykke.
          if (typeof window.vlStatistikk === 'function') window.vlStatistikk('generate_lead', LANG === 'nb' ? { tjeneste: /^[a-z0-9-]{1,40}$/.test(data.tjeneste || '') ? data.tjeneste : 'annet' } : { tjeneste: /^[a-z0-9-]{1,40}$/.test(data.tjeneste || '') ? data.tjeneste : 'annet', sprak: LANG });
          skjema.reset();
          $('#kilde-felt').value = kilde;
          $('#estimat').hidden = true;
          estTekst = '';
          forrigeData = undefined;
          visModell();
          visStatus('ok', T.takk);
        } else {
          // Serveren svarer på norsk. På andre språk vises feltfeil og en generell melding på sidens språk.
          var feltFeil = svar.felt && typeof svar.felt === 'object' ? Object.keys(svar.felt).filter(function (k) { return T.feil[k]; })[0] : null;
          visStatus('feil', T.serverTekst && typeof svar.feil === 'string' ? svar.feil : feltFeil ? T.feil[feltFeil] : T.ikkeBekreftet);
        }
      } catch {
        visStatus('feil', T.nett);
      } finally {
        sikkerhetstoken = '';
        send.textContent = T.send;
        window.turnstile.reset(widget);
      }
    });
  }
})();
