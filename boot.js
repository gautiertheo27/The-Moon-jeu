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
  // Contexte WebGL perdu (mémoire graphique saturée, pilote réinitialisé) : s'il ne revient pas, on le dit.
  // Un canvas retiré de la page (rendu libéré exprès : forceContextLoss) ne compte pas.
  var perdu = false;
  window.addEventListener('webglcontextlost', function (e) {
    var c = e.target;
    perdu = true;
    setTimeout(function () {
      if (!perdu || !c || !c.isConnected) return;
      noter('Contexte graphique WebGL perdu (mémoire graphique saturée ?)');
      montrer('L’affichage 3D s’est arrêté.');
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
    l.push('Mémoire : ' + (navigator.deviceMemory ? navigator.deviceMemory + ' Go' : 'inconnue') + ' · Écran : ' + screen.width + ' × ' + screen.height + ' (×' + (window.devicePixelRatio || 1) + ')');
    l.push('Manette : ' + (navigator.getGamepads ? 'API présente' : 'API absente'));
    return l;
  }

  function montrer(titre) {
    if (affiche) return;
    var bloc = document.getElementById('boot-erreur');
    if (!bloc) return;
    affiche = true;
    var essais = 0;
    try { essais = Number(sessionStorage.getItem(CLE_ESSAIS) || 0); } catch (e) { /* sans stockage */ }
    document.getElementById('boot-titre').textContent = titre;
    var version = racine.getAttribute('data-moon-version') || 'inconnue';
    var lignes = [
      'Erreur : ' + (erreurs.length ? erreurs.join(' | ') : 'aucune erreur signalée'),
      'Version : ' + version + ' · Essais : ' + (essais + 1) + ' · Rendu : ' + ({ '1': 'compatibilité', '2': 'compatibilité maximale' }[lireCompat()] || 'complet'),
      'Navigateur : ' + navigator.userAgent,
    ].concat(capacites());
    document.getElementById('boot-details').textContent = lignes.join('\n');
    bloc.hidden = false;
    bloc.style.display = 'flex';
    var a = document.getElementById('boot-reessayer');
    var b = document.getElementById('boot-compat');
    a.onclick = function () { relancer(false); };
    b.onclick = function () { relancer(true); };
    try { a.focus(); } catch (e) { /* rien */ }
    ecouterManette();
  }

  function lireCompat() {
    try { return localStorage.getItem(CLE_COMPAT); } catch (e) { return null; }
  }
  function relancer(compat) {
    try { sessionStorage.setItem(CLE_ESSAIS, String(Number(sessionStorage.getItem(CLE_ESSAIS) || 0) + 1)); } catch (e) { /* rien */ }
    var q = location.search.replace(/^\?/, '').split('&').filter(function (x) { return x && !/^(compat|boot-erreur)(=|$)/.test(x); });
    if (compat) {
      try { localStorage.setItem(CLE_COMPAT, '2'); } catch (e) { /* stockage indisponible : l'adresse suffit */ }
      q.push('compat=2');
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
          if (app && !avant[cle]) { relancer(k === 1); return; }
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
  // Essais : `?boot-erreur` force l'écran (vérification de son affichage).
  if (force) {
    noter('Écran forcé par ?boot-erreur (essai)');
    window.addEventListener('DOMContentLoaded', function () { montrer('Écran d’erreur de démarrage (essai).'); });
  }
})();
