(function () {
  var T = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  var K = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  var ZIEL = { beides: 'Beides gleich', kraft: 'Kraft und Muskeln', ausdauer: 'Ausdauer', hyrox: 'Hyrox' };
  var SPORT = { laufen: 'Laufen', rad: 'Rad fahren', beides: 'Beides' };
  // B Beine, G Ganzkörper, O Oberkörper, S Stationen, H hart, L lang, E locker; in der Reihenfolge der Wichtigkeit
  var MIX = {
    beides: ['G', 'GL', 'GHL', 'BHOL', 'BHOLE', 'BHOLEO'],
    kraft: ['G', 'GG', 'GGE', 'BOGE', 'BOGEH', 'BOGEHO'],
    ausdauer: ['L', 'GL', 'GHL', 'GHEL', 'GHELO', 'GHELOE'],
    hyrox: ['S', 'SL', 'SHL', 'GHSL', 'GHSLE', 'GHSLEO']
  };
  var BEIN = 'BGS';
  var st = { tage: [1, 3, 4, 6], ziel: 'beides', sport: 'laufen' };
  try { var alt = JSON.parse(localStorage.getItem('planer')); if (alt && ZIEL[alt.ziel] && SPORT[alt.sport] && Array.isArray(alt.tage)) st = alt; } catch (e) {}

  function text(k) {
    var hyrox = st.ziel === 'hyrox', rad = st.sport === 'rad' && !hyrox, mix = st.sport === 'beides' || (st.sport === 'rad' && hyrox);
    return {
      B: ['Kraft: Beine', '3 bis 4 schwere Übungen, zum Beispiel Kniebeuge und Kreuzheben, 45 bis 60 Minuten'],
      G: ['Kraft: ganzer Körper', 'Kniebeuge, Kreuzheben, Rudern und Drücken, 45 bis 60 Minuten'],
      O: ['Kraft: Oberkörper', 'Rudern, Drücken, Klimmzüge und Rumpf, 45 Minuten'],
      S: ['Stationen', 'Schlitten, Farmers Carry, Ausfallschritte und Wall Balls, dazwischen kurze Läufe, 45 bis 60 Minuten'],
      H: [rad ? 'Intervalle auf dem Rad' : 'Laufintervalle', '4 × 4 Minuten zügig mit 2 bis 3 Minuten Pause, vorher und nachher 10 Minuten locker'],
      L: [rad ? 'Lange Radfahrt' : 'Langer Lauf', (rad ? '90 Minuten oder länger' : '60 Minuten oder länger') + ', so locker, dass du dich unterhalten kannst'],
      E: [rad || mix ? 'Locker Rad fahren' : 'Lockerer Lauf', (rad || mix ? '45 bis 60' : '30 bis 45') + ' Minuten in ruhigem Tempo']
    }[k];
  }

  function punkte(w) {
    var p = 0;
    for (var d = 0; d < 7; d++) {
      var a = w[d], b = w[(d + 1) % 7], c = w[(d + 2) % 7];
      if (!a) continue;
      if (BEIN.indexOf(a) >= 0) {
        if (b === 'L' || b === 'H') p -= 10;
        if (b && BEIN.indexOf(b) >= 0) p -= 9;
        if (c && BEIN.indexOf(c) >= 0) p -= 1;
      }
      if ((a === 'H' && b === 'L') || (a === 'L' && b === 'H')) p -= 8;
      if (a === 'L' && b && BEIN.indexOf(b) >= 0) p -= 2;
      if (a === 'O' && b === 'O') p -= 4;
      if (a === 'L') p += d === 6 ? 4 : d === 5 ? 3 : 0;
    }
    return p;
  }

  function planen() {
    var tage = st.tage.slice().sort(), n = Math.min(tage.length, 6), best = null, bp = -1e9;
    if (!n) return null;
    var rest = MIX[st.ziel][n - 1].split('');
    while (rest.length < tage.length) rest.push('');
    (function lege(i, w, r) {
      if (i === tage.length) { var p = punkte(w); if (p > bp) { bp = p; best = w.slice(); } return; }
      var da = {};
      for (var j = 0; j < r.length; j++) {
        if (da[r[j]]) continue;
        da[r[j]] = 1; w[tage[i]] = r[j];
        lege(i + 1, w, r.slice(0, j).concat(r.slice(j + 1)));
      }
      w[tage[i]] = '';
    })(0, ['', '', '', '', '', '', ''], rest);
    return best;
  }

  function hinweis(w) {
    for (var d = 0; d < 7; d++) {
      var e = (d + 1) % 7, a = w[d], b = w[e];
      if (a && BEIN.indexOf(a) >= 0 && (b === 'L' || b === 'H')) return 'Am ' + T[d] + ' sind deine Beine schwer dran und am ' + T[e] + ' gleich wieder. Mach am ' + T[d] + ' nur ein bis zwei Beinübungen, oder wähle einen anderen Tag dazu.';
      if (a && b && BEIN.indexOf(a) >= 0 && BEIN.indexOf(b) >= 0) return 'Am ' + T[d] + ' und am ' + T[e] + ' trainierst du beide Male die Beine. Mit einem freien Tag dazwischen erholst du dich besser.';
      if ((a === 'H' && b === 'L') || (a === 'L' && b === 'H')) return 'Am ' + T[d] + ' und am ' + T[e] + ' liegen zwei anstrengende Einheiten hintereinander. Kürze die zweite, wenn deine Beine noch müde sind.';
    }
    return '';
  }

  function zeigen() {
    var out = document.getElementById('plan'), w = planen();
    try { localStorage.setItem('planer', JSON.stringify(st)); } catch (e) {}
    if (!w) { out.innerHTML = '<p>Wähle mindestens einen Tag aus.</p>'; return; }
    var h = hinweis(w);
    out.innerHTML = '<ul class="woche">' + w.map(function (k, d) {
      var x = k && text(k);
      return '<li><b>' + T[d] + '</b><div>' + (x ? '<b>' + x[0] + '</b><span>' + x[1] + '</span>' : '<span class="frei">frei</span>') + '</div></li>';
    }).join('') + '</ul>' + (h ? '<p>' + h + '</p>' : '') + (st.ziel === 'hyrox' && st.sport === 'rad' ? '<p>Bei Hyrox läufst du mindestens die Hälfte der Zeit. Deshalb bleiben Intervalle und lange Einheit beim Laufen, nur die lockere Einheit wird zur Radfahrt.</p>' : '') + (st.tage.length === 1 ? '<p>Mit einem zweiten Tag kannst du Kraft und Ausdauer trainieren.</p>' : '') + (st.tage.length === 7 ? '<p>Ein Tag bleibt frei, damit du dich erholst.</p>' : '');
  }

  function knoepfe(id, typ, liste, an, wechsel) {
    document.getElementById(id).innerHTML = liste.map(function (x) {
      return '<label><input type="' + typ + '" name="' + id + '" value="' + x[0] + '"' + (an(x[0]) ? ' checked' : '') + (x[2] ? ' aria-label="' + x[2] + '"' : '') + '><span>' + x[1] + '</span></label>';
    }).join('');
    document.getElementById(id).addEventListener('change', function (e) { wechsel(e.target); zeigen(); });
  }
  var paare = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); };
  knoepfe('tage', 'checkbox', K.map(function (k, i) { return [i, k, T[i]]; }), function (v) { return st.tage.indexOf(v) >= 0; }, function (t) {
    st.tage = st.tage.filter(function (d) { return d !== +t.value; }); if (t.checked) st.tage.push(+t.value);
  });
  knoepfe('ziel', 'radio', paare(ZIEL), function (v) { return st.ziel === v; }, function (t) { st.ziel = t.value; });
  knoepfe('sport', 'radio', paare(SPORT), function (v) { return st.sport === v; }, function (t) { st.sport = t.value; });
  document.getElementById('planer').addEventListener('submit', function (e) { e.preventDefault(); });
  zeigen();
})();
