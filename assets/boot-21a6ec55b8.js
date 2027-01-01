/* THE MOON : filet de sécurité du démarrage (script classique, sans module, chargé avant le jeu).
 * Si le jeu n'a pas affiché son menu au bout de DELAI ms, ou si une erreur survient avant, ou si le contexte WebGL est
 * perdu sans revenir, il affiche #boot-erreur (index.html) : message, version, navigateur, capacités graphiques, et deux
 * choix (Réessayer, Compatibilité maximale), au clavier, à la souris et à la manette (A / B).
 * Volontairement en JavaScript ancien (ES5) : il doit marcher là où le jeu lui-même ne démarre pas. Aucun envoi réseau. */
(function () {
  'use strict';
  var DELAI = 25000;
  /** Après une erreur, délai laissé au jeu pour afficher quand même son menu (erreur sans gravité). */
  var DELAI_ERREUR = 6000;
  var force = /[?&]boot-erreur(&|$)/.test(location.search);
  var CLE_COMPAT = 'the-moon:rendu-compat';
  var CLE_ESSAIS = 'the-moon:boot-essais';
  var CLE_RAISON = 'the-moon:rendu-raison';
  var erreurs = [];
  var affiche = false;
  var racine = document.documentElement;

  function pret() {
    return racine.getAttribute('data-moon-pret') === '1';
  }
  function noter(msg) {
    msg = String(msg || 'Erreur inconnue').slice(0, 400);
    if (erreurs.length < 5 && erreurs.indexOf(msg) < 0) erreurs.push(msg);
  }

  window.addEventListener('error', function (e) {
    // Échec de chargement d'un script ou d'une feuille (pas d'objet erreur) : on note la ressource.
    var cible = e && e.target;
    if (cible && cible !== window && cible.tagName) {
      if (cible.tagName !== 'SCRIPT' && cible.tagName !== 'LINK') return;
      noter('Fichier introuvable : ' + (cible.src || cible.href));
    }
    else noter(e && (e.error && e.error.stack ? e.error.message + '\n' + String(e.error.stack).split('\n').slice(1, 3).join('\n') : e.message));
    if (!pret()) setTimeout(function () { if (!pret()) montrer('Le jeu a rencontré une erreur au démarrage.'); }, DELAI_ERREUR);
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    noter(r && r.message ? r.message : r);
    if (!pret()) setTimeout(function () { if (!pret()) montrer('Le jeu a rencontré une erreur au démarrage.'); }, DELAI_ERREUR);
  });
  // Contexte WebGL perdu (mémoire graphique saturée, délai de garde du GPU dépassé, pilote réinitialisé), canvas du monde
  // (data-rendu, renderer.ts). PLUS AUCUN RECHARGEMENT AUTOMATIQUE (données réelles, Edge pour Xbox : après une perte,
  // le processus graphique du navigateur refuse tout nouveau contexte jusqu'à son redémarrage ; recharger en cascade
  // l'enfonçait). Le niveau suivant de l'échelle (src/game/compat.ts, niveauApresPerte : 0/1 → 2, 2 → 3, 3 → 4, 4 → 4)
  // est mémorisé pour la prochaine ouverture, et l'écran d'erreur s'affiche tout de suite avec la marche à suivre et
  // la télémétrie. `?compat=0` (essais) : rien n'est mémorisé. Un canvas retiré de la page (rendu libéré exprès :
  // forceContextLoss) ne compte pas ; le fond 3D du menu non plus.
  // 0.9.38 : sur téléphone et tablette (écran tactile), ou page cachée, une perte est NORMALE (application passée en
  // arrière-plan, écran verrouillé) et le navigateur rend le contexte au retour : rien ne s'affiche tant que le
  // contexte peut revenir (DELAI_RESTAURATION après le retour au premier plan), et une perte rendue ne baisse pas le
  // niveau de rendu. Le texte « Edge pour Xbox » n'est montré que sur console.
  var CLE_PERTE = 'the-moon:derniere-perte';
  var TEXTE_COUPE_CONSOLE = 'Le navigateur a coupé l’affichage 3D. FERMEZ COMPLÈTEMENT Edge (quittez l’application depuis l’accueil de la console), rouvrez-le avec un seul onglet : la page repartira au niveau suivant.';
  var TEXTE_COUPE_TACTILE = 'L’appareil a repris la mémoire graphique du jeu (application passée en arrière-plan, écran verrouillé ou autre application gourmande) et ne l’a pas rendue. Rechargez la page avec « Réessayer » ; si cela se répète, fermez les autres applications.';
  var TEXTE_COUPE_PC = 'Le navigateur a coupé l’affichage 3D (mémoire graphique saturée ou pilote réinitialisé). Rechargez la page avec « Réessayer » ; si cela se répète, fermez les autres onglets.';
  /** 0.9.38 : sur téléphone et tablette, délai laissé au navigateur pour rendre le contexte, compté à partir du
   * moment où la page est (re)visible. Une perte en arrière-plan y est normale (iOS, Android) et presque toujours
   * suivie d'un webglcontextrestored au retour : l'écran d'erreur ne s'affiche qu'après ce délai. */
  var DELAI_RESTAURATION = 10000;
  /** Console et PC au premier plan : délai plus court, puis l'écran d'erreur. Avant, l'écran s'affichait tout de suite et
   * la partie (et le salon) était perdue même quand le navigateur rendait la 3D. */
  var DELAI_RESTAURATION_COURT = 6000;
  /** Au-delà de ce nombre de coupures rendues dans la même partie, on n'attend plus : quelque chose ne va pas. */
  var RETOURS_MAX = 3;
  var retours = 0;
  var resumeAttente = '';
  var perdu = false;
  var pertes = [];
  var perteAvant = null;
  var niveauMemorise = null;
  /** Perte mise en attente (téléphone, ou page cachée) : minuterie du délai, et page visible au moment de la perte. */
  var attentePerte = null;
  var perteVisible = false;
  try { perteAvant = localStorage.getItem(CLE_PERTE); } catch (e) { /* sans stockage */ }
  function niveauActuel() {
    var n = Number(racine.getAttribute('data-moon-compat') || lireCompat() || 0);
    return n >= 0 && n <= 4 ? Math.floor(n) : 0;
  }
  function niveauApresPerte(n) {
    return n <= 1 ? 2 : n === 2 ? 3 : n === 3 ? 4 : null;
  }
  function arrondi(x) { return Math.round(x * 10) / 10; }
  /** Télémétrie du monde (src/game/world.ts, window.__moonDiag) au moment de la perte. */
  function resumePerte() {
    var d = window.__moonDiag;
    var mem = '';
    try {
      var pm = performance.memory;
      if (pm) mem = ' · tas JS=' + Math.round(pm.usedJSHeapSize / 1048576) + '/' + Math.round(pm.jsHeapSizeLimit / 1048576) + ' Mo';
    } catch (e) { /* rien */ }
    if (!d) return 'perte avant la création du monde (aucun compteur)' + mem;
    var duree = d.debut ? arrondi((d.derniere - d.debut) / 1000) : 0;
    var type = d.images <= 1 ? 'PENDANT LA COMPILATION / 1re IMAGE (délai de garde du GPU probable)' : 'PENDANT LE RENDU DE L’IMAGE ' + (d.images + 1) + ', APRÈS ' + d.images + ' IMAGES (mémoire graphique ou blocage du GPU)';
    return 'Perte ' + moment(d) + type + ' · GPU=' + d.gpu + ' · image moyenne=' + arrondi(d.dureeMoy || 0) + ' ms, max=' + arrondi(d.dureeMax || 0) + ' ms' +
      ' · mémoire GPU : géométries=' + d.geometries + ' textures=' + d.textures + mem +
      ' · niveau ' + d.niveau + ' (' + (d.raison || 'aucune raison') + ') · phase ' + d.phase + ' · images=' + d.images + ' · durée de rendu=' + duree + ' s · programmes=' + d.programmes +
      ' · appels=' + d.appels + ' · triangles=' + d.triangles + ' · tampon=' + d.l + '×' + d.h + ' · MAX_TEXTURE_SIZE=' + d.texMax +
      (d.candidats ? ' · objets dessinés=' + d.gardes + '/' + d.candidats : '');
  }
  /** Ce qui venait de se passer (src/game/journal-gpu.ts) : du plus récent au plus ancien, avec le délai. */
  function moment(d) {
    try {
      var j = d.journal || [];
      if (!j.length) return '';
      var t = performance.now();
      var l = [];
      for (var i = j.length - 1; i >= 0 && l.length < 4; i--) l.push(j[i].texte + ' (' + arrondi((t - j[i].t) / 1000) + ' s avant)');
      return '[JUSTE AVANT : ' + l.join(' ; ') + ' ; dernière image dessinée ' + arrondi((t - d.derniere) / 1000) + ' s avant] ';
    } catch (e) { return ''; }
  }
  /** Mémorise le niveau suivant pour la prochaine ouverture (aucun rechargement). */
  function memoriserPlusBas() {
    if (/[?&]compat=0(&|$)/.test(location.search)) return null;
    var n = niveauActuel();
    var suivant = niveauApresPerte(n);
    if (suivant === null) suivant = 4;
    try {
      localStorage.setItem(CLE_COMPAT, String(suivant));
      localStorage.setItem(CLE_RAISON, 'perte-contexte');
    } catch (e) { /* stockage indisponible : l'écran propose l'adresse */ }
    return suivant;
  }
  /** Perte constatée (contexte non rendu) : télémétrie, niveau suivant mémorisé si la perte a eu lieu page visible
   * (mémoire graphique saturée en jeu), et écran d'erreur avec le texte adapté à l'appareil. */
  function perteDefinitive(differee) {
    attentePerte = null;
    var r = resumeAttente || resumePerte();
    if (differee) r += ' · contexte non rendu ' + Math.round(DELAI_RESTAURATION / 1000) + ' s après le retour au premier plan';
    pertes.push(r);
    try { localStorage.setItem(CLE_PERTE, r); } catch (err) { /* rien */ }
    // Une perte page cachée (appli en arrière-plan) ne dit rien du niveau de rendu : on ne le baisse pas.
    if (!differee || perteVisible) {
      try { niveauMemorise = memoriserPlusBas(); } catch (err) { /* rien */ }
    }
    var console_ = estConsole();
    noter(console_ ? TEXTE_COUPE_CONSOLE : differee || estTactile() ? TEXTE_COUPE_TACTILE : TEXTE_COUPE_PC);
    montrer(console_ || !differee ? 'Le navigateur a coupé l’affichage 3D.' : 'L’affichage 3D n’est pas revenu.');
  }
  /** Lance (ou relance) le délai de restauration si la page est visible ; page cachée : on attend son retour. */
  function armerAttente() {
    if (attentePerte !== null) { clearTimeout(attentePerte); attentePerte = null; }
    if (!perdu || pageCachee()) return;
    var court = perteVisible && (estConsole() || !estTactile());
    attentePerte = setTimeout(function () { if (perdu) perteDefinitive(!court); }, court ? DELAI_RESTAURATION_COURT : DELAI_RESTAURATION);
  }
  window.addEventListener('webglcontextlost', function (e) {
    var c = e.target;
    if (!c || !c.isConnected || !c.dataset || !c.dataset.rendu) return;
    if (perdu) return;
    perdu = true;
    // 0.9.38 : téléphone, tablette ou page cachée : rien tout de suite, on attend que le navigateur rende le contexte
    // (src/game/world.ts refait alors ce qui ne se recharge pas tout seul). Console et PC au premier plan : même chose,
    // avec un délai plus court. Les compteurs sont relevés tout de suite : ce sont ceux du moment de la perte.
    try { resumeAttente = resumePerte(); } catch (err) { resumeAttente = ''; }
    try { localStorage.setItem(CLE_PERTE, resumeAttente); } catch (err) { /* rien */ }
    perteVisible = !pageCachee();
    if (perteVisible && retours >= RETOURS_MAX && (estConsole() || !estTactile())) perteDefinitive(false);
    else armerAttente();
  }, true);
  window.addEventListener('webglcontextrestored', function () {
    if (perdu) {
      retours++;
      // Lu par ?perf et par l'écran d'erreur suivant : on sait alors que ce navigateur rend la 3D après une coupure.
      try { localStorage.setItem(CLE_PERTE, 'AFFICHAGE REVENU TOUT SEUL · ' + resumeAttente); } catch (err) { /* rien */ }
    }
    perdu = false;
    if (attentePerte !== null) { clearTimeout(attentePerte); attentePerte = null; }
  }, true);
  document.addEventListener('visibilitychange', function () {
    // Retour au premier plan : le délai repart de zéro (le navigateur ne rend le contexte qu'une fois la page visible).
    if (perdu && !affiche) armerAttente();
  });
  /** Console de salon (même règle que src/platform/console.ts, estConsole, plus la classe posée par console-tv.ts). */
  function estConsole() {
    var q = location.search;
    if (/[?&](console|xbox)=0(&|$)/.test(q)) return false;
    if (/[?&](console|xbox)(=1)?(&|$)/.test(q)) return true;
    if (racine.classList && racine.classList.contains('plat-console')) return true;
    // Edge pour Xbox se déclare souvent comme un PC : le nom du GPU (posé par src/game/world.ts) le trahit.
    return /\bXbox\b/i.test(navigator.userAgent || '') || /srakmd|xbox/i.test(racine.getAttribute('data-moon-gpu') || '');
  }
  /** Écran tactile dont le pointeur principal est le doigt (téléphone, tablette). */
  function estTactile() {
    try {
      return (navigator.maxTouchPoints || 0) > 0 && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    } catch (e) { return false; }
  }
  function pageCachee() {
    return document.visibilityState === 'hidden' || document.hidden === true;
  }

  setTimeout(function () {
    if (!pret()) montrer(erreurs.length ? 'Le jeu a rencontré une erreur au démarrage.' : 'Le jeu ne s’est pas affiché à temps.');
  }, DELAI);

  function capacites() {
    var l = [];
    try {
      var c = document.createElement('canvas');
      var gl2 = c.getContext('webgl2');
      var gl = gl2 || c.getContext('webgl') || c.getContext('experimental-webgl');
      l.push('WebGL 2 : ' + (gl2 ? 'oui' : 'non') + ' · WebGL 1 : ' + (gl ? 'oui' : 'non'));
      if (gl) {
        var ext = gl.getSupportedExtensions() || [];
        var cles = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'KHR_parallel_shader_compile', 'WEBGL_lose_context'];
        l.push('Extensions : ' + cles.map(function (k) { return k.replace(/^(EXT_|OES_|KHR_|WEBGL_)/, '') + (ext.indexOf(k) >= 0 ? ' oui' : ' non'); }).join(', '));
        l.push('Texture max : ' + gl.getParameter(gl.MAX_TEXTURE_SIZE) + ' px');
        var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
        l.push('Précision highp : ' + (hp && hp.precision > 0 ? 'oui' : 'non'));
        var dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) l.push('GPU : ' + gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
        var perte = gl.getExtension('WEBGL_lose_context');
        if (perte) perte.loseContext();
      }
    } catch (e) {
      l.push('WebGL : erreur (' + (e && e.message) + ')');
    }
    l.push('Mémoire : ' + (navigator.deviceMemory ? navigator.deviceMemory + ' Go' : 'inconnue') + ' (deviceMemory=' + navigator.deviceMemory + ', cœurs=' + navigator.hardwareConcurrency + ') · Écran : ' + screen.width + ' × ' + screen.height + ' (×' + (window.devicePixelRatio || 1) + ')');
    l.push('GPU du jeu (UNMASKED_RENDERER) : ' + (racine.getAttribute('data-moon-gpu') || 'inconnu'));
    l.push('Jeu : textures=' + (racine.getAttribute('data-moon-textures') || '?') + ' géométries=' + (racine.getAttribute('data-moon-geometries') || '?') + ' · niveau de rendu choisi=' + (racine.getAttribute('data-moon-compat') || lireCompat() || '0') + ' · raison=' + (racine.getAttribute('data-moon-raison') || raisonStockee() || 'aucune'));
    l.push('Mémoire GPU/onglets : fermez les autres onglets (la mémoire graphique est partagée entre eux).');
    if (niveauMemorise !== null) l.push('Prochaine ouverture : niveau ' + niveauMemorise + (niveauMemorise === 4 ? ' (survie, le plus bas)' + (estConsole() ? ' : fermez aussi les autres applications de la console.' : '.') : '.'));
    if (perteAvant) l.push('Perte précédente (ouverture d’avant) : ' + perteAvant);
    l.push('Manette : ' + (navigator.getGamepads ? 'API présente' : 'API absente'));
    return l;
  }

  var NOMS_NIVEAU = ['complet', 'compatibilité', 'compatibilité maximale', 'minimal', 'survie'];
  /** Niveau proposé par le bouton B : un cran plus bas que le niveau courant (2 au moins, 4 au plus). */
  var niveauB = 2;
  /** WebGL n'a jamais donné de contexte (renderer.ts) : seule proposition, le mode minimal (?compat=3). */
  var sansWebgl = false;
  function montrer(titre) {
    if (affiche) return;
    var bloc = document.getElementById('boot-erreur');
    if (!bloc) return;
    affiche = true;
    var n = niveauActuel();
    niveauB = sansWebgl ? 3 : Math.max(2, Math.min(4, n + 1));
    var essais = 0;
    try { essais = Number(sessionStorage.getItem(CLE_ESSAIS) || 0); } catch (e) { /* sans stockage */ }
    document.getElementById('boot-titre').textContent = titre;
    var version = racine.getAttribute('data-moon-version') || 'inconnue';
    var lignes = [
      'Erreur : ' + (erreurs.length ? erreurs.join(' | ') : 'aucune erreur signalée'),
      'Version : ' + version + ' · Essais : ' + (essais + 1) + ' · Rendu : ' + NOMS_NIVEAU[n] + ' (niveau ' + n + ')',
      'Navigateur : ' + navigator.userAgent,
    ].concat(pertes, capacites());
    document.getElementById('boot-details').textContent = lignes.join('\n');
    bloc.hidden = false;
    bloc.style.display = 'flex';
    var a = document.getElementById('boot-reessayer');
    var b = document.getElementById('boot-compat');
    // Libellé du bouton B (le texte après la pastille « B ») selon le niveau proposé.
    var texteB = sansWebgl ? 'Essayer le mode minimal (?compat=3)' : niveauB === 2 ? 'Jouer en compatibilité maximale' : niveauB === 3 ? 'Jouer en mode minimal' : 'Jouer en mode survie';
    if (b.lastChild && b.lastChild.nodeType === 3) b.lastChild.nodeValue = texteB;
    a.hidden = sansWebgl;
    a.onclick = function () { relancer(sansWebgl); };
    b.onclick = function () { relancer(true); };
    try { (sansWebgl ? b : a).focus(); } catch (e) { /* rien */ }
    ecouterManette();
  }

  function raisonStockee() {
    try { return localStorage.getItem(CLE_RAISON); } catch (e) { return null; }
  }
  function lireCompat() {
    try { return localStorage.getItem(CLE_COMPAT); } catch (e) { return null; }
  }
  function relancer(compat) {
    try { sessionStorage.setItem(CLE_ESSAIS, String(Number(sessionStorage.getItem(CLE_ESSAIS) || 0) + 1)); } catch (e) { /* rien */ }
    var q = location.search.replace(/^\?/, '').split('&').filter(function (x) { return x && !/^(compat|boot-erreur)(=|$)/.test(x); });
    if (compat) {
      // Raison « perte-contexte » : le jeu remonte d'un niveau après trois minutes sans coupure. Dans l'adresse, le niveau
      // serait imposé à chaque ouverture : seulement sans stockage.
      try {
        localStorage.setItem(CLE_COMPAT, String(niveauB));
        localStorage.setItem(CLE_RAISON, 'perte-contexte');
      } catch (e) { q.push('compat=' + niveauB); }
    }
    var cible = location.pathname + (q.length ? '?' + q.join('&') : '') + location.hash;
    // Même adresse avec un « # » : replace() ne rechargerait pas la page.
    if (location.hash && cible === location.pathname + location.search + location.hash) location.reload();
    else location.replace(cible);
  }

  // Manette : A (bouton 0) = Réessayer, B (bouton 1) = Compatibilité maximale. Front montant seulement.
  function ecouterManette() {
    if (!navigator.getGamepads) return;
    var avant = {};
    (function lire() {
      if (!affiche) return;
      var pads = [];
      try { pads = navigator.getGamepads() || []; } catch (e) { /* rien */ }
      for (var i = 0; i < pads.length; i++) {
        var p = pads[i];
        if (!p || !p.buttons) continue;
        for (var k = 0; k < 2; k++) {
          var bt = p.buttons[k];
          var app = !!(bt && (bt.pressed || bt.value > 0.5));
          var cle = i + ':' + k;
          if (app && !avant[cle]) { relancer(sansWebgl || k === 1); return; }
          avant[cle] = app;
        }
      }
      requestAnimationFrame(lire);
    })();
  }

  // Le jeu, une fois son menu (ou sa partie) affiché : `data-moon-pret="1"` sur <html> (src/main.ts). Le compteur
  // d'essais repart à zéro.
  window.__moonBootPret = function () {
    racine.setAttribute('data-moon-pret', '1');
    // Le jeu a fini par s'afficher (machine lente après une erreur sans gravité) : l'écran se retire.
    var bloc = document.getElementById('boot-erreur');
    if (affiche && !force && !perdu && bloc) {
      bloc.hidden = true;
      bloc.style.display = 'none';
      affiche = false;
    }
    try { sessionStorage.removeItem(CLE_ESSAIS); } catch (e) { /* rien */ }
  };
  // Le jeu n'obtient aucun contexte WebGL (src/game/renderer.ts : MESSAGE_SANS_CONTEXTE) : écran d'erreur tout de suite.
  window.__moonBootErreur = function (msg, mode) {
    noter(msg);
    if (mode === 'sans-webgl') {
      sansWebgl = true;
      noter('WebGL indisponible dès le départ : le navigateur refuse de créer un contexte graphique à cette page.');
      montrer('WebGL indisponible dès le départ.');
    } else montrer('Mémoire graphique épuisée.');
  };
  // Essais : `?boot-erreur` force l'écran (vérification de son affichage).
  if (force) {
    noter('Écran forcé par ?boot-erreur (essai)');
    window.addEventListener('DOMContentLoaded', function () { montrer('Écran d’erreur de démarrage (essai).'); });
  }
})();
