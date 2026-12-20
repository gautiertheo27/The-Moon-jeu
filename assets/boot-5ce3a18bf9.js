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
  /** sessionStorage : un rechargement automatique après une perte de contexte a déjà eu lieu dans cet onglet. */
  var CLE_RECHARGE_PERTE = 'the-moon:recharge-perte';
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
  // Contexte WebGL perdu (mémoire graphique saturée, délai de garde du GPU dépassé, pilote réinitialisé). Canvas du
  // monde (data-rendu, renderer.ts) : ÉCHELLE DE REPLI (src/game/compat.ts, niveauApresPerte) : niveau 0 ou 1 → 2,
  // 2 → 3 (minimal), 3 → 4 (survie), mémorisé (raison « perte-contexte ») puis rechargement automatique, UNE fois par
  // marche (garde-fou sessionStorage par niveau ; sans stockage, l'adresse ?compat=N). Niveau 4 perdu : écran d'erreur.
  // `?compat=0` (rendu complet imposé, essais) : jamais de rechargement. Un canvas retiré de la page (rendu libéré
  // exprès : forceContextLoss) ne compte pas ; le fond 3D du menu non plus.
  var CLE_PERTE = 'the-moon:derniere-perte';
  var perdu = false;
  var recharge = false;
  var pertes = [];
  var perteAvant = null;
  try { perteAvant = localStorage.getItem(CLE_PERTE); } catch (e) { /* sans stockage */ }
  function niveauActuel() {
    var n = Number(racine.getAttribute('data-moon-compat') || lireCompat() || 0);
    return n >= 0 && n <= 4 ? Math.floor(n) : 0;
  }
  function niveauApresPerte(n) {
    return n <= 1 ? 2 : n === 2 ? 3 : n === 3 ? 4 : null;
  }
  /** Compteurs du monde (src/game/world.ts, window.__moonDiag) au moment de la perte. */
  function resumePerte() {
    var d = window.__moonDiag;
    if (!d) return 'perte avant la création du monde (aucun compteur)';
    var duree = d.debut ? Math.round((d.derniere - d.debut) / 100) / 10 : 0;
    var type = d.images <= 1 ? 'PENDANT LA COMPILATION / 1re IMAGE (délai de garde du GPU probable)' : 'APRÈS ' + d.images + ' IMAGES (mémoire graphique probable)';
    return 'Perte ' + type + ' · niveau ' + d.niveau + ' · phase ' + d.phase + ' · images=' + d.images + ' · durée de rendu=' + duree + ' s · programmes=' + d.programmes +
      ' · appels=' + d.appels + ' · triangles=' + d.triangles + ' · tampon=' + d.l + '×' + d.h + ' · MAX_TEXTURE_SIZE=' + d.texMax;
  }
  function rechargerPlusBas(c) {
    if (!c || !c.isConnected || !c.dataset || !c.dataset.rendu) return false;
    if (/[?&]compat=0(&|$)/.test(location.search)) return false;
    var suivant = niveauApresPerte(niveauActuel());
    if (suivant === null) return false;
    var cleGarde = CLE_RECHARGE_PERTE + '-' + suivant;
    try { if (sessionStorage.getItem(cleGarde)) return false; } catch (e) { /* sans stockage : l'adresse sert de garde-fou */ }
    var memorise = false;
    try {
      localStorage.setItem(CLE_COMPAT, String(suivant));
      localStorage.setItem(CLE_RAISON, 'perte-contexte');
      memorise = localStorage.getItem(CLE_COMPAT) === String(suivant);
    } catch (e) { /* stockage indisponible */ }
    var garde = false;
    try { sessionStorage.setItem(cleGarde, '1'); garde = true; } catch (e) { /* rien */ }
    recharge = true;
    if (memorise && garde && !/[?&]compat(=|&|$)/.test(location.search)) location.reload();
    else {
      var q = location.search.replace(/^\?/, '').split('&').filter(function (x) { return x && !/^compat(=|$)/.test(x); });
      q.push('compat=' + suivant);
      location.replace(location.pathname + '?' + q.join('&') + location.hash);
    }
    return true;
  }
  window.addEventListener('webglcontextlost', function (e) {
    var c = e.target;
    if (!c || !c.isConnected || !c.dataset || !c.dataset.rendu) return;
    perdu = true;
    if (recharge) return;
    var r = resumePerte();
    pertes.push(r);
    try { localStorage.setItem(CLE_PERTE, r); } catch (err) { /* rien */ }
    try { if (rechargerPlusBas(c)) return; } catch (err) { /* on retombe sur l'écran d'erreur */ }
    setTimeout(function () {
      if (!perdu || !c || !c.isConnected) return;
      noter('Contexte graphique WebGL perdu (mémoire graphique saturée ?)');
      if (!recharge) montrer('L’affichage 3D s’est arrêté.');
    }, 5000);
  }, true);
  window.addEventListener('webglcontextrestored', function () { perdu = false; }, true);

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
    l.push('Jeu : textures=' + (racine.getAttribute('data-moon-textures') || '?') + ' géométries=' + (racine.getAttribute('data-moon-geometries') || '?') + ' · niveau de rendu choisi=' + (racine.getAttribute('data-moon-compat') || lireCompat() || '0') + ' · raison=' + (racine.getAttribute('data-moon-raison') || raisonStockee() || 'aucune'));
    l.push('Mémoire GPU/onglets : fermez les autres onglets (la mémoire graphique est partagée entre eux).');
    for (var i = 0; i < pertes.length; i++) l.push(pertes[i]);
    if (perteAvant) l.push('Perte précédente (avant rechargement) : ' + perteAvant);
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
    ].concat(capacites());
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
      try { localStorage.setItem(CLE_COMPAT, String(niveauB)); } catch (e) { /* stockage indisponible : l'adresse suffit */ }
      q.push('compat=' + niveauB);
    }
    location.replace(location.pathname + (q.length ? '?' + q.join('&') : '') + location.hash);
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
