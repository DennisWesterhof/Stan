// Stan, stap 3: hij kijkt mee met wat je typt en reageert met vaste zinnen.
// Nog geen AI. Alles wat hij zegt staat hieronder in gewone tekst.
(function () {
  "use strict";

  // ---------- Instellingen ----------
  var RUST_TUSSEN_OPMERKINGEN = 30 * 1000;      // hooguit een opmerking per halve minuut
  var RUST_PER_SOORT = 3 * 60 * 1000;           // dezelfde soort niet kort na elkaar
  var STIL_NA = 5 * 60 * 1000;                  // "Ik sta hier nog." na vijf minuten niets
  var LANGE_ZIN = 40;                           // woorden
  var GROTE_SELECTIE = 150;                     // woorden
  var MIJLPAAL = 500;                           // woorden
  if (window.STAN_TEST) {                       // alleen voor de automatische test
    RUST_TUSSEN_OPMERKINGEN = window.STAN_TEST.rust;
    RUST_PER_SOORT = window.STAN_TEST.rust;
    STIL_NA = window.STAN_TEST.stilNa;
  }

  // ---------- Zinnen ----------
  var OPENING = "Een leeg vel. Het kan nog alle kanten op.";
  var OPENING_BESTAAND = "Er staat al wat. Ik lees mee.";
  var KLIKZINNEN = [
    "Goed. Geef maar hier.",
    "Kan ermee door.",
    "Ik ben gestanst, niet geboren. Dat scheelt een hoop gedoe.",
    "Je klikt op me. Dat helpt je tekst niet.",
    "Ik hou dingen bij elkaar. Jij schrijft. Zo is het verdeeld.",
    "Nog geen mening. Schrijf eerst iets."
  ];
  var ZINNEN = {
    begin: function () { return "Het begin is er."; },
    langeZin: function (n) { return "Deze zin is " + n + " woorden. Ik heb er drie keer adem voor gehaald."; },
    herhaling: function (w) { return "Drie keer '" + w + "' in één alinea. Het valt op."; },
    aanhef: function () { return "Een aanhef. Netjes."; },
    afsluiting: function () { return "Je sluit af. Ik had niet durven hopen."; },
    uitroep: function () { return "Eén uitroepteken is genoeg. Meestal al te veel."; },
    selectie: function () { return "Dat is veel tegelijk. Wat ben je van plan."; },
    leeg: function () { return "Weer een leeg vel. Zo blijven we bezig."; },
    mijlpaal: function () { return "Vijfhonderd woorden. Kan ermee door."; },
    stilte: function () { return "Ik sta hier nog."; }
  };

  // Woorden die vaak terugkomen zonder dat het opvalt; die telt hij niet mee.
  var GEWONE_WOORDEN = ("omdat zodat terwijl hebben hebt heeft hadden wordt worden werden zullen zouden kunnen " +
    "moeten willen maken gemaakt daarom daarna verder tussen tegen onder boven zonder binnen buiten " +
    "welke welk deze dezen onze jullie hunne zijne waren waarin waarop waarmee daarin daarop daarmee " +
    "there their which would could should about because through").split(" ");

  // ---------- Tekst bekijken (losse functies, zodat ze te testen zijn) ----------
  function woorden(tekst) {
    var m = tekst.match(/[A-Za-zÀ-ɏ0-9'’-]+/g);
    return m || [];
  }

  function langsteZin(alinea) {
    var zinnen = alinea.split(/[.!?]+(?:\s+|$)/);
    var max = 0;
    for (var i = 0; i < zinnen.length; i += 1) {
      var n = woorden(zinnen[i]).length;
      if (n > max) { max = n; }
    }
    return max;
  }

  function herhaaldWoord(alinea) {
    var telling = {}, lijst = woorden(alinea.toLowerCase());
    for (var i = 0; i < lijst.length; i += 1) {
      var w = lijst[i];
      if (w.length < 5 || GEWONE_WOORDEN.indexOf(w) !== -1) { continue; }
      telling[w] = (telling[w] || 0) + 1;
      if (telling[w] === 3) { return w; }
    }
    return null;
  }

  var AANHEF = /^\s*(beste|geachte|hallo|hoi|dag|lieve|dear)\b/i;
  var AFSLUITING = /^\s*(met vriendelijke groet|met hartelijke groet|vriendelijke groet|hartelijke groet|groeten|groetjes|hoogachtend|kind regards|best regards)/i;

  // Vergelijkt de tekst van nu met wat Stan al gezien heeft en geeft opmerkingen terug.
  // 'gezien' onthoudt wat al is opgemerkt, zodat hij niet in herhaling valt.
  function bekijk(alineas, gezien) {
    var uit = [], totaal = 0, i;
    for (i = 0; i < alineas.length; i += 1) { totaal += woorden(alineas[i]).length; }

    if (gezien.totaal === 0 && totaal > 0) { uit.push({ soort: "begin", tekst: ZINNEN.begin() }); }
    if (gezien.totaal >= 20 && totaal === 0) { uit.push({ soort: "leeg", tekst: ZINNEN.leeg() }); }
    if (gezien.totaal < MIJLPAAL && totaal >= MIJLPAAL && !gezien.mijlpaal) {
      gezien.mijlpaal = true;
      uit.push({ soort: "mijlpaal", tekst: ZINNEN.mijlpaal() });
    }

    var nu = { lang: {}, herhaling: {}, uitroep: 0, aanhef: false, afsluiting: false };
    for (i = 0; i < alineas.length; i += 1) {
      var a = alineas[i];
      var n = langsteZin(a);
      if (n > LANGE_ZIN) {
        var sleutel = a.slice(0, 40);
        nu.lang[sleutel] = true;
        if (!gezien.lang[sleutel]) { uit.push({ soort: "langeZin", tekst: ZINNEN.langeZin(n) }); }
      }
      var w = herhaaldWoord(a);
      if (w) {
        nu.herhaling[w] = true;
        if (!gezien.herhaling[w]) { uit.push({ soort: "herhaling", tekst: ZINNEN.herhaling(w) }); }
      }
      var u = a.match(/!{2,}/g);
      if (u) { nu.uitroep += u.length; }
      if (AANHEF.test(a) && woorden(a).length <= 8) { nu.aanhef = true; }
      if (AFSLUITING.test(a)) { nu.afsluiting = true; }
    }
    if (nu.uitroep > gezien.uitroep) { uit.push({ soort: "uitroep", tekst: ZINNEN.uitroep() }); }
    if (nu.aanhef && !gezien.aanhef) { uit.push({ soort: "aanhef", tekst: ZINNEN.aanhef() }); }
    if (nu.afsluiting && !gezien.afsluiting) { uit.push({ soort: "afsluiting", tekst: ZINNEN.afsluiting() }); }

    gezien.totaal = totaal;
    gezien.lang = nu.lang;
    gezien.herhaling = nu.herhaling;
    gezien.uitroep = nu.uitroep;
    gezien.aanhef = nu.aanhef;
    gezien.afsluiting = nu.afsluiting;
    return uit;
  }

  function nieuwGeheugen() {
    return { totaal: 0, lang: {}, herhaling: {}, uitroep: 0, aanhef: false, afsluiting: false, mijlpaal: false };
  }

  // Voor de automatische test.
  window.StanKijkt = { bekijk: bekijk, nieuwGeheugen: nieuwGeheugen, woorden: woorden };

  // ---------- Voorkeuren onthouden ----------
  function lees(naam, standaard) {
    try { var v = window.localStorage.getItem("stan." + naam); return v === null ? standaard : v === "1"; }
    catch (e) { return standaard; }
  }
  function bewaar(naam, waarde) {
    try { window.localStorage.setItem("stan." + naam, waarde ? "1" : "0"); } catch (e) { /* niet erg */ }
  }

  // ---------- Geluid: een "hmm" of een zucht, ter plekke opgewekt (geen geluidsbestanden) ----------
  var audio = null, geluidAan = lees("geluid", true);
  var ZUCHT_BIJ = { langeZin: true, herhaling: true, uitroep: true, leeg: true, stilte: true };
  function maakAudio() {
    if (audio) { return; }
    var A = window.AudioContext || window.webkitAudioContext;
    if (A) { try { audio = new A(); } catch (e) { audio = null; } }
  }
  // Een korte, lage brom met gesloten mond die iets in toon zakt.
  function hmm(ctx, t) {
    var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(122, t);
    o.frequency.linearRampToValueAtTime(128, t + 0.12);
    o.frequency.linearRampToValueAtTime(104, t + 0.5);
    f.type = "lowpass"; f.frequency.setValueAtTime(430, t); f.Q.setValueAtTime(1.2, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.07);
    g.gain.setValueAtTime(0.3, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    o.connect(f); f.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.6);
  }
  // Een uitademing: ruis die zachter en doffer wordt.
  function zucht(ctx, t) {
    var duur = 1.0, n = Math.floor(ctx.sampleRate * duur);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i += 1) { d[i] = Math.random() * 2 - 1; }
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    f.type = "bandpass"; f.Q.setValueAtTime(0.9, t);
    f.frequency.setValueAtTime(1500, t);
    f.frequency.exponentialRampToValueAtTime(480, t + duur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.7, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t); src.stop(t + duur);
  }
  window.StanGeluid = { hmm: hmm, zucht: zucht };   // voor de automatische test
  function geluid(soort) {
    if (!geluidAan || stil || !audio) { return; }
    try {
      if (audio.state === "suspended") { audio.resume(); }
      if (ZUCHT_BIJ[soort]) { zucht(audio, audio.currentTime); } else { hmm(audio, audio.currentTime); }
    } catch (e) { /* geen geluid is geen ramp */ }
  }

  // ---------- Stan zelf ----------
  var stan, bubble, knopStil, knopGeluid;
  var stil = lees("stil", false);
  var volgendeKlik = 0, typeTimer = null;
  var laatsteOpmerking = 0, laatstePerSoort = {}, wachtend = null, wachtTimer = null, stilteTimer = null;

  function zeg(tekst, soort) {
    if (typeTimer) { clearInterval(typeTimer); }
    stan.classList.add("talking");
    geluid(soort);
    var rustig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rustig) {
      bubble.textContent = tekst;
      setTimeout(function () { stan.classList.remove("talking"); }, 600);
      return;
    }
    var i = 0;
    bubble.textContent = "";
    typeTimer = setInterval(function () {
      i += 1;
      bubble.textContent = tekst.slice(0, i);
      if (i >= tekst.length) {
        clearInterval(typeTimer);
        typeTimer = null;
        setTimeout(function () { stan.classList.remove("talking"); }, 500);
      }
    }, 28);
  }

  // Een opmerking uit zichzelf: houdt rekening met Stil en met de rusttijden.
  function merkOp(opmerking) {
    if (stil) { return; }
    var nu = Date.now();
    if (laatstePerSoort[opmerking.soort] && nu - laatstePerSoort[opmerking.soort] < RUST_PER_SOORT) { return; }
    var wacht = laatsteOpmerking + RUST_TUSSEN_OPMERKINGEN - nu;
    if (wacht > 0) {
      wachtend = opmerking;                      // de nieuwste wint
      if (!wachtTimer) {
        wachtTimer = setTimeout(function () {
          wachtTimer = null;
          var o = wachtend; wachtend = null;
          if (o) { merkOp(o); }
        }, wacht + 50);
      }
      return;
    }
    laatsteOpmerking = nu;
    laatstePerSoort[opmerking.soort] = nu;
    zeg(opmerking.tekst, opmerking.soort);
  }

  function activiteit() {
    if (stilteTimer) { clearTimeout(stilteTimer); }
    stilteTimer = setTimeout(function () {
      merkOp({ soort: "stilte", tekst: ZINNEN.stilte() });
    }, STIL_NA);
  }

  function knipper() {
    stan.classList.add("blinking");
    setTimeout(function () { stan.classList.remove("blinking"); }, 140);
    setTimeout(knipper, 2500 + Math.random() * 4000);
  }

  function kijk() {
    var richtingen = [[0, 0], [-5, 0], [0, 0], [-4, -1], [1, 0], [-6, 1]];
    var r = richtingen[Math.floor(Math.random() * richtingen.length)];
    var pupillen = stan.querySelectorAll(".pupil");
    for (var i = 0; i < pupillen.length; i += 1) {
      pupillen[i].style.transform = "translate(" + r[0] + "px," + r[1] + "px)";
    }
    setTimeout(kijk, 1800 + Math.random() * 3200);
  }

  function toonKnoppen() {
    knopStil.textContent = stil ? "Praat maar" : "Stil";
    knopStil.setAttribute("aria-pressed", stil ? "true" : "false");
    knopGeluid.textContent = geluidAan ? "Geluid uit" : "Geluid aan";
    knopGeluid.setAttribute("aria-pressed", geluidAan ? "false" : "true");
    document.body.classList.toggle("is-stil", stil);
  }

  // ---------- Meekijken in Word ----------
  var geheugen = nieuwGeheugen(), leesTimer = null, bezig = false;

  function leesDocument() {
    if (bezig) { planLezen(); return; }
    bezig = true;
    Word.run(function (context) {
      var ps = context.document.body.paragraphs;
      ps.load("items/text");
      return context.sync().then(function () {
        var teksten = [];
        for (var i = 0; i < ps.items.length; i += 1) { teksten.push(ps.items[i].text || ""); }
        return teksten;
      });
    }).then(function (teksten) {
      bezig = false;
      var opmerkingen = bekijk(teksten, geheugen);
      if (opmerkingen.length) { merkOp(opmerkingen[opmerkingen.length - 1]); }
    }, function () { bezig = false; });
  }

  function planLezen() {
    activiteit();
    if (leesTimer) { clearTimeout(leesTimer); }
    leesTimer = setTimeout(leesDocument, 1500);
  }

  function startMeekijken() {
    // Eerst kijken wat er al staat, zonder er iets van te zeggen.
    Word.run(function (context) {
      var ps = context.document.body.paragraphs;
      ps.load("items/text");
      return context.sync().then(function () {
        var teksten = [];
        for (var i = 0; i < ps.items.length; i += 1) { teksten.push(ps.items[i].text || ""); }
        return teksten;
      });
    }).then(function (teksten) {
      bekijk(teksten, geheugen);
      geheugen.mijlpaal = geheugen.totaal >= MIJLPAAL;
      laatsteOpmerking = Date.now() - RUST_TUSSEN_OPMERKINGEN;   // de opening telt niet als opmerking
      if (!stil) { zeg(geheugen.totaal > 0 ? OPENING_BESTAAND : OPENING); }
    }, function () { if (!stil) { zeg(OPENING); } });

    // Seintjes van Word als een alinea verandert.
    var seintjes = false;
    try {
      if (Office.context.requirements.isSetSupported("WordApi", "1.6")) {
        Word.run(function (context) {
          context.document.onParagraphChanged.add(function () { planLezen(); return Promise.resolve(); });
          context.document.onParagraphAdded.add(function () { planLezen(); return Promise.resolve(); });
          context.document.onParagraphDeleted.add(function () { planLezen(); return Promise.resolve(); });
          return context.sync();
        }).then(function () { seintjes = true; }, function () { seintjes = false; });
      }
    } catch (e) { seintjes = false; }

    // Vangnet: werkt het seintje niet, dan kijkt hij zelf om de paar seconden.
    setInterval(function () { if (!seintjes) { leesDocument(); } }, 5000);

    // Selectie.
    try {
      Office.context.document.addHandlerAsync(Office.EventType.DocumentSelectionChanged, function () {
        activiteit();
        Word.run(function (context) {
          var sel = context.document.getSelection();
          sel.load("text");
          return context.sync().then(function () { return sel.text || ""; });
        }).then(function (tekst) {
          if (woorden(tekst).length >= GROTE_SELECTIE) {
            merkOp({ soort: "selectie", tekst: ZINNEN.selectie() });
          }
        }, function () { /* niets */ });
      });
    } catch (e) { /* selectie wordt hier niet ondersteund */ }
  }

  // ---------- Start ----------
  function start(inWord) {
    stan = document.getElementById("stan");
    bubble = document.getElementById("bubble");
    knopStil = document.getElementById("knop-stil");
    knopGeluid = document.getElementById("knop-geluid");

    document.addEventListener("pointerdown", maakAudio, { once: true });
    document.addEventListener("keydown", maakAudio, { once: true });

    document.getElementById("stan-button").addEventListener("click", function () {
      maakAudio();
      zeg(KLIKZINNEN[volgendeKlik % KLIKZINNEN.length]);
      volgendeKlik += 1;
      activiteit();
    });
    knopStil.addEventListener("click", function () {
      stil = !stil; bewaar("stil", stil); toonKnoppen();
      if (stil) { if (typeTimer) { clearInterval(typeTimer); typeTimer = null; } bubble.textContent = "…"; }
      else { maakAudio(); zeg("Goed. Ik zeg weer wat."); }
    });
    knopGeluid.addEventListener("click", function () {
      geluidAan = !geluidAan; bewaar("geluid", geluidAan); toonKnoppen();
      if (geluidAan) { maakAudio(); geluid("hmm"); }
    });

    toonKnoppen();
    setTimeout(knipper, 1500);
    setTimeout(kijk, 2500);
    activiteit();

    if (stil) { bubble.textContent = "…"; }
    if (inWord) { startMeekijken(); }
    else if (!stil) { zeg(OPENING); }
  }

  // Werkt in Word (via Office.js) en ook los in een browser, om te kunnen testen.
  if (window.Office && typeof Office.onReady === "function") {
    Office.onReady(function (info) {
      var inWord = !!(info && info.host && window.Word && info.host === Office.HostType.Word);
      start(inWord);
    });
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { start(false); });
  } else {
    start(false);
  }
})();
