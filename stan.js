// Stan, stap 2: hij staat in het zijpaneel, knippert en zegt af en toe iets.
// Nog geen AI en hij leest het document nog niet.
(function () {
  "use strict";

  var OPENING = "Een leeg vel. Het kan nog alle kanten op.";

  // Zinnen als je op Stan klikt. De eerste vijf komen van de karakterkaart.
  var ZINNEN = [
    "Goed. Geef maar hier.",
    "Kan ermee door.",
    "Ik sta hier nog.",
    "Deze zin is 58 woorden. Ik heb er drie keer adem voor gehaald.",
    "Ik ben gestanst, niet geboren. Dat scheelt een hoop gedoe.",
    "Je klikt op me. Dat helpt je tekst niet.",
    "Ik hou dingen bij elkaar. Jij schrijft. Zo is het verdeeld.",
    "Nog geen mening. Schrijf eerst iets."
  ];

  var stan, bubble, volgende = 0, typeTimer = null;

  function zeg(tekst) {
    if (typeTimer) { clearInterval(typeTimer); }
    stan.classList.add("talking");
    var minderBeweging = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (minderBeweging) {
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

  function start() {
    stan = document.getElementById("stan");
    bubble = document.getElementById("bubble");
    document.getElementById("stan-button").addEventListener("click", function () {
      zeg(ZINNEN[volgende % ZINNEN.length]);
      volgende += 1;
    });
    zeg(OPENING);
    setTimeout(knipper, 1500);
    setTimeout(kijk, 2500);
  }

  // Werkt in Word (via Office.js) en ook los in een browser, om te kunnen testen.
  if (window.Office && typeof Office.onReady === "function") {
    Office.onReady(function () { start(); });
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
