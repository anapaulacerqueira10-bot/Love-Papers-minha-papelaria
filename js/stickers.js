/* Adesivos e capas — arte original em SVG. Expõe PD.stickers e PD.covers. */
(function () {
  'use strict';
  var PD = window.PD = window.PD || {};

  var C = PD.cor;
  var CF = C.cafe, PA = C.papel, BR = C.branco, AR = C.areia, AC = C.areiaClara, NU = C.nude, NC = C.nudeClaro,
      TA = C.taupe, TE = C.taupeEscuro, RO = C.rose, RE = C.roseEscuro, SA = C.salvia, SC = C.salviaClara,
      SE = C.salviaEscura, CH = C.champanhe, CC = C.champanheClaro;

  /* ---------- formas básicas ---------- */
  function n(v) { return Math.round(v * 10) / 10; }
  function circ(x, y, r, f, extra) {
    return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + f + '"' + (extra || '') + '/>';
  }
  function path(d, f, extra) { return '<path d="' + d + '" fill="' + f + '"' + (extra || '') + '/>'; }
  function line(d, c, w, extra) {
    return path(d, 'none', ' stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || ''));
  }
  function rect(x, y, w, h, r, f, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (extra || '') + '/>';
  }
  function at(x, y, s, rot, body) {
    return '<g transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + (rot || 0) + ') scale(' + (s || 1) + ')">' + body + '</g>';
  }
  function text(x, y, size, f, t, extra) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + f +
      '" text-anchor="middle" font-family="' + LETRA.replace(/'/g, '&apos;') + '" font-style="italic"' + (extra || '') + '>' + t + '</text>';
  }

  /* botânica de traço fino, centrada em (0,0), raio aproximado 50 */
  function traco(c, w) { return ' stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"'; }
  function petals(count, rx, ry, dist, f, c) {
    var s = '';
    for (var i = 0; i < count; i++) {
      s += '<ellipse cx="0" cy="' + -dist + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + traco(c, 1.8) +
        ' transform="rotate(' + n(i * 360 / count) + ')"/>';
    }
    return s;
  }
  // flor de cinco pétalas com estames
  function bloom(f, c) {
    var s = '', i, a;
    for (i = 0; i < 5; i++) {
      s += path('M0 0C-30 -16 -24 -48 -6 -46Q0 -40 6 -46C24 -48 30 -16 0 0Z', f, traco(c, 2) + ' transform="rotate(' + i * 72 + ')"');
    }
    for (i = 0; i < 7; i++) {
      a = i * Math.PI * 2 / 7;
      s += line('M0 0L' + n(14 * Math.cos(a)) + ' ' + n(14 * Math.sin(a)), c, 1.5) + circ(16 * Math.cos(a), 16 * Math.sin(a), 2.6, c);
    }
    return s + circ(0, 0, 5, CH);
  }
  function daisy(f, c) { return petals(14, 6.5, 24, 27, f || BR, c || TA) + circ(0, 0, 13, CH) + circ(0, 0, 13, 'none', traco(TE, 1.8)); }
  function rose(f, c) {
    var R = PD.rosa;
    return path(R.mancha, f || NU) + line(R.linhas, c || RE, 2.6);
  }
  function leaf(x, y, s, rot, c) {
    return at(x, y, s, rot, path('M0 0C14 -20 40 -22 60 -4C40 14 16 16 0 0Z', c || SC, traco(SE, 1.6)) + line('M3 0Q28 -5 52 -4', SE, 1.3));
  }
  function sprig(x, y, s, rot, c) {
    var b = line('M0 60Q5 0 0 -58', SE, 2);
    for (var i = 0; i < 9; i++) {
      var yy = -54 + i * 10, side = i % 2 ? 1 : -1;
      b += '<ellipse cx="' + side * 7 + '" cy="' + yy + '" rx="4.2" ry="8.5" fill="' + (c || NU) + '"' + traco(TE, 1.2) +
        ' transform="rotate(' + side * 32 + ' ' + side * 7 + ' ' + yy + ')"/>';
    }
    return at(x, y, s, rot, b + '<ellipse cx="0" cy="-63" rx="4.2" ry="8" fill="' + (c || NU) + '"' + traco(TE, 1.2) + '/>');
  }
  // haste com folhas alternadas, da base (0,0) para cima
  function ramo(x, y, s, rot, c) {
    var b = line('M0 0C6 -40 -4 -90 4 -140', SE, 2);
    [[1, -22, -35], [2, -46, -145], [1, -70, -40], [0, -92, -140], [1, -116, -48]].forEach(function (p) {
      b += leaf(p[0], p[1], 0.62, p[2], c);
    });
    return at(x, y, s, rot, b + leaf(4, -138, 0.55, -88, c));
  }
  function heart(x, y, s, f, rot, extra) {
    return at(x, y, s, rot, path('M0 30C-50 0 -36 -36 -14 -30C-6 -28 -2 -22 0 -16C2 -22 6 -28 14 -30C36 -36 50 0 0 30Z', f, extra));
  }
  function spark(x, y, s, f) { return at(x, y, s, 0, path('M0 -16Q1.5 -1.5 16 0Q1.5 1.5 0 16Q-1.5 1.5 -16 0Q-1.5 -1.5 0 -16Z', f)); }
  function bow(x, y, s, c, d) {
    return at(x, y, s, 0,
      path('M-5 4C-12 24 -24 42 -38 58L-26 55L-23 68C-10 46 -2 28 4 8Z', c, traco(d, 1.6)) +
      path('M5 4C12 24 24 42 38 58L26 55L23 68C10 46 2 28 -4 8Z', c, traco(d, 1.6)) +
      path('M0 0C-24 -30 -68 -32 -66 -4C-68 22 -28 24 0 0Z', c, traco(d, 1.6)) +
      path('M0 0C24 -30 68 -32 66 -4C68 22 28 24 0 0Z', c, traco(d, 1.6)) +
      line('M-10 -3Q-30 -14 -50 -9M10 -3Q30 -14 50 -9', d, 1.4) + rect(-9, -10, 18, 20, 8, c, traco(d, 1.6)));
  }

  function svg(w, h, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>';
  }

  /* recorte "die-cut": borda branca e sombra suave geradas a partir da própria arte */
  function diecut(body) {
    var sil = body.replace(/<text[\s\S]*?<\/text>/g, '')
      .replace(/ (fill(?!="none")|stroke|stroke-width|opacity)="[^"]*"/g, '');
    function layer(color, extra) {
      return '<g fill="' + color + '" stroke="' + color + '" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"' + extra + '>' + sil + '</g>';
    }
    return '<g opacity="0.18" transform="translate(2 4)">' + layer(CF, '') + '</g>' + layer(BR, '') + body;
  }

  var LETRA = '\'Iowan Old Style\', \'Palatino Linotype\', Palatino, Georgia, \'Noto Serif\', serif';
  var stickers = [], art = {};
  function add(id, name, category, w, h, body, flat) {
    stickers.push({ id: id, name: name, category: category });
    art[id] = { w: w, h: h, body: body, flat: flat };
  }

  /* ---------- flores ---------- */
  var F = 'Flores';
  add('flor-rosa', 'Rosa', F, 180, 180, function () {
    return leaf(108, 118, 1, 28) + leaf(72, 122, 1, 150) + at(90, 84, 1.15, 0, rose());
  });
  add('flor-margarida', 'Margarida', F, 160, 160, function () {
    return leaf(94, 106, 1, 42) + at(78, 76, 1.2, 8, daisy());
  });
  add('flor-cerejeira', 'Flor de cerejeira', F, 200, 160, function () {
    return line('M16 134Q78 112 108 84T184 30', TE, 3) + leaf(112, 84, 0.7, 40) +
      at(70, 88, 0.95, 0, bloom(NC, RE)) + at(142, 56, 0.75, 25, bloom(NU, RE)) +
      circ(183, 29, 7, NU, traco(RE, 1.6)) + circ(34, 124, 6, NU, traco(RE, 1.6));
  });
  add('flor-tulipas', 'Tulipas', F, 160, 200, function () {
    function tulip(x, y, f, c) {
      return at(x, y, 1, 0, path('M-25 -22C-18 -18 -12 -14 -8 -10C-6 -20 -3 -28 0 -32C3 -28 6 -20 8 -10C12 -14 18 -18 25 -22C30 10 18 32 0 32S-30 10 -25 -22Z', f, traco(c, 2)) +
        line('M-8 -10C-12 6 -8 22 0 30', c, 1.5));
    }
    return line('M52 82Q58 140 80 182M112 68Q104 130 80 182M80 112V182', SE, 2.5) +
      leaf(80, 180, 1.3, -120) + leaf(80, 180, 1.2, -54) +
      tulip(50, 58, NU, RE) + tulip(112, 46, CC, TE) + tulip(82, 94, NC, RE);
  });
  add('flor-lavanda', 'Lavanda', F, 160, 210, function () {
    return at(0, 10, 1, 0, sprig(56, 90, 1.25, -14) + sprig(104, 90, 1.25, 14) + sprig(80, 82, 1.3, 0) + bow(80, 144, 0.5, NU, RE));
  });
  add('flor-buque', 'Buquê', F, 200, 230, function () {
    return at(0, 10, 1, 0, sprig(52, 74, 0.9, -34, CC) + sprig(150, 74, 0.9, 34, CC) + leaf(62, 112, 1, -155) + leaf(140, 112, 1, -25) +
      path('M42 100L100 204L158 100Q100 128 42 100Z', AR, traco(TE, 1.8)) + line('M62 118L100 190M138 118L100 190', TA, 1.5) +
      at(68, 90, 0.72, 0, rose()) + at(132, 90, 0.7, 20, bloom(NC, RE)) + at(100, 62, 0.75, 0, daisy()) +
      at(100, 110, 0.5, 0, bloom(CC, TE)) + bow(100, 158, 0.45, RO, RE));
  });
  add('flor-guirlanda', 'Guirlanda', F, 240, 240, function () {
    var s = circ(120, 120, 82, 'none', traco(SE, 2)), i, a, x, y;
    for (i = 0; i < 22; i++) {
      a = i * Math.PI / 11; x = 120 + 82 * Math.cos(a); y = 120 + 82 * Math.sin(a);
      s += leaf(x, y, 0.45, n(i * 180 / 11 + 70 + (i % 2) * 44), i % 2 ? SC : SA);
    }
    return s + at(62, 176, 0.72, 0, rose()) + at(106, 200, 0.42, 0, bloom(NC, RE)) + at(40, 134, 0.4, 0, bloom(CC, TE));
  });
  add('flor-laco', 'Laço', F, 180, 160, function () { return bow(90, 62, 1.2, NU, RE); });

  /* ---------- fitas washi (translúcidas, pontas rasgadas) ---------- */
  function washi(id, name, base, pattern) {
    add(id, name, 'Fitas washi', 360, 80, function () {
      var shape = 'M8 10H352L343 20L354 30L344 40L354 50L343 60L352 70H8L17 60L6 50L16 40L6 30L17 20Z';
      return '<defs><clipPath id="pd-' + id + '"><path d="' + shape + '"/></clipPath></defs>' +
        '<g opacity="0.9" clip-path="url(#pd-' + id + ')">' + rect(0, 0, 360, 80, 0, base) + pattern() +
        rect(0, 14, 360, 6, 0, BR, ' opacity="0.25"') + '</g>';
    }, true);
  }
  function repeat(step, fn) { var s = '', x, i = 0; for (x = 0; x <= 360 + step; x += step) s += fn(x, i++); return s; }
  washi('washi-listras', 'Fita listrada', AR, function () {
    return repeat(26, function (x) { return line('M' + x + ' 0l-40 80', TA, 3) + line('M' + (x + 8) + ' 0l-40 80', BR, 1.5); });
  });
  washi('washi-poa', 'Fita de poá', TE, function () {
    return repeat(24, function (x) { return circ(x, 30, 3, CC) + circ(x + 12, 50, 3, CC); });
  });
  washi('washi-florida', 'Fita florida', NC, function () {
    return line('M0 42Q45 30 90 42' + new Array(4).join('t90 0'), SE, 1.6) + repeat(45, function (x, i) {
      return leaf(x + 10, 40, 0.28, i % 2 ? 42 : -42) + (i % 2 ? at(x + 32, 42, 0.24, i * 20, bloom(NU, RE)) : '');
    });
  });
  washi('washi-vichy', 'Fita xadrez', PA, function () {
    var s = repeat(30, function (x) { return rect(x, 0, 15, 80, 0, TA, ' opacity="0.35"'); });
    for (var y = 10; y < 70; y += 30) s += rect(0, y, 360, 15, 0, TA, ' opacity="0.35"');
    return s;
  });
  washi('washi-coracoes', 'Fita de corações', RO, function () {
    return repeat(46, function (x, i) { return heart(x, 40, 0.24, i % 2 ? NC : 'none', i % 2 ? 10 : -10, i % 2 ? '' : traco(NC, 7)); });
  });
  washi('washi-ondas', 'Fita de ondas', SC, function () {
    var s = '';
    [22, 32, 48, 58].forEach(function (y) { s += line('M-10 ' + y + 'q15 -10 30 0' + new Array(13).join('t30 0'), SE, 1.8); });
    return s;
  });

  /* ---------- etiquetas ---------- */
  var E = 'Etiquetas';
  add('etiqueta-hoje', 'Etiqueta Hoje', E, 240, 110, function () {
    return path('M14 16H226L204 55L226 94H14Z', NU) + line('M26 27H204M26 83H204', RE, 1.4) +
      text(114, 68, 40, CF, 'hoje') + spark(48, 55, 0.6, RE) + spark(180, 55, 0.6, RE);
  });
  add('etiqueta-importante', 'Etiqueta Importante', E, 260, 110, function () {
    return rect(14, 22, 232, 66, 33, RE) + rect(21, 29, 218, 52, 26, 'none', traco(CC, 1.4)) +
      text(146, 66, 31, BR, 'importante') + spark(48, 55, 0.8, CC);
  });
  add('etiqueta-tarefas', 'Quadro Para fazer', E, 240, 280, function () {
    var s = rect(18, 30, 204, 232, 14, AR) + rect(28, 40, 184, 212, 8, PA, traco(TA, 1.4)) + text(120, 76, 28, CF, 'para fazer');
    for (var y = 100; y <= 220; y += 30) s += rect(44, y, 16, 16, 3, BR, traco(TE, 1.6)) + line('M72 ' + (y + 16) + 'H196', C.linha, 1.8);
    return s + leaf(182, 40, 0.55, -20) + leaf(196, 46, 0.5, 62) + at(192, 40, 0.4, 0, rose());
  });
  add('etiqueta-nota', 'Bilhete', E, 230, 230, function () {
    return path('M22 30H208V176L174 210H22Z', CC) + path('M208 176L174 176L174 210Z', CH) +
      rect(78, 14, 74, 30, 2, NU, ' opacity="0.85"') + line('M46 82H184M46 116H184M46 150H184', CH, 1.6) +
      ramo(48, 200, 0.34, 28);
  });
  add('etiqueta-moldura', 'Moldura florida', E, 300, 180, function () {
    return rect(20, 28, 260, 124, 6, PA) + rect(29, 37, 242, 106, 2, 'none', traco(TE, 1.4)) +
      leaf(56, 40, 0.65, 18) + leaf(46, 52, 0.6, 102) + at(48, 40, 0.55, 0, rose()) +
      leaf(244, 140, 0.65, 198) + leaf(254, 128, 0.6, 282) + at(252, 140, 0.5, 30, bloom(NC, RE));
  });
  add('etiqueta-ideias', 'Balão Ideias', E, 230, 170, function () {
    return path('M50 22H180Q214 22 214 62V82Q214 122 180 122H104L60 154L68 122H50Q16 122 16 82V62Q16 22 50 22Z', SC, traco(SE, 1.8)) +
      text(115, 84, 36, CF, 'ideias') + spark(50, 52, 0.7, SE) + spark(182, 94, 0.55, SE);
  });

  /* ---------- rotina ---------- */
  var R = 'Rotina';
  function badge(color, inner) {
    return circ(70, 70, 56, color) + circ(70, 70, 49, 'none', traco(TE, 1.4)) + inner;
  }
  function routine(id, name, color, inner) { add(id, name, R, 140, 140, function () { return badge(color, inner()); }); }
  function traçado(d, w) { return line(d, CF, w || 3.2); }
  routine('rotina-agua', 'Beber água', SC, function () {
    return traçado('M70 34C82 54 96 68 96 82C96 98 84 108 70 108S44 98 44 82C44 68 58 54 70 34Z') + traçado('M55 84C56 93 61 98 69 99', 2.4);
  });
  routine('rotina-leitura', 'Leitura', NC, function () {
    return traçado('M70 52Q54 40 34 47V93Q54 86 70 99Q86 86 106 93V47Q86 40 70 52ZM70 52V99') +
      traçado('M43 60Q52 57 61 62M43 72Q52 69 61 74M79 62Q88 57 97 60M79 74Q88 69 97 72', 1.8);
  });
  routine('rotina-cafe', 'Café', CC, function () {
    return traçado('M42 64H92V84Q92 104 67 104T42 84ZM92 70h5a11 11 0 0 1 0 22h-8M38 112H98') +
      traçado('M57 54q-7 -8 0 -16M69 54q-7 -8 0 -16M81 54q-7 -8 0 -16', 2.4);
  });
  routine('rotina-treino', 'Exercício', NU, function () {
    return at(70, 70, 1, -30, traçado('M-25 0H25') + [[-38, -22, 13, 44], [25, -22, 13, 44], [-48, -13, 10, 26], [38, -13, 10, 26]].map(function (r) {
      return rect(r[0], r[1], r[2], r[3], 4, BR, traco(CF, 3));
    }).join(''));
  });
  routine('rotina-sono', 'Dormir bem', AR, function () {
    return traçado('M72 36C48 40 36 62 44 82C54 106 84 110 102 90C76 96 56 68 72 36Z') +
      spark(92, 52, 0.7, CF) + spark(104, 72, 0.4, CF) + spark(78, 68, 0.3, CF);
  });
  routine('rotina-autocuidado', 'Autocuidado', NC, function () {
    return traçado('M70 104C34 82 40 46 58 48C66 49 69 55 70 60C71 55 74 49 82 48C100 46 106 82 70 104Z') +
      at(70, 74, 0.3, 0, rose(NC, RE)) + spark(104, 40, 0.5, CF);
  });
  routine('rotina-compras', 'Compras', SC, function () {
    return traçado('M55 62V52a15 15 0 0 1 30 0v10M42 60H98L104 106H36Z') + leaf(58, 92, 0.42, -34, BR);
  });
  routine('rotina-estudo', 'Estudo', CC, function () {
    return at(70, 70, 1, 45, traçado('M-12 -46H12V22L0 44L-12 22ZM-12 -34H12M-12 22H12M0 -34V22')) + traçado('M42 112H98', 2);
  });
  routine('rotina-aniversario', 'Aniversário', NU, function () {
    return traçado('M40 104V76Q40 68 50 68H90Q100 68 100 76V104ZM34 104H106M40 80Q50 92 60 80Q70 92 80 80Q90 92 100 80M70 68V50') +
      path('M70 30Q80 43 70 48Q60 43 70 30Z', BR, traco(CF, 2.4));
  });
  routine('rotina-compromisso', 'Compromisso', AR, function () {
    return circ(70, 74, 32, BR, traco(CF, 3.2)) + traçado('M70 54V74L84 82M42 48L54 38M98 48L86 38') + circ(70, 74, 3, RE);
  });
  routine('rotina-contas', 'Pagar conta', CC, function () {
    return circ(70, 70, 33, BR, traco(CF, 3)) + circ(70, 70, 26, 'none', traco(CH, 1.6)) + text(70, 80, 30, CF, 'R$');
  });
  routine('rotina-feito', 'Feito', SA, function () { return traçado('M42 72L62 92L100 50', 7); });

  PD.stickers = {
    list: function () { return stickers.map(function (s) { return { id: s.id, name: s.name, category: s.category }; }); },
    svg: function (id) {
      if (!Object.prototype.hasOwnProperty.call(art, id)) return svg(1, 1, '');
      var a = art[id], body = a.body();
      return svg(a.w, a.h, a.flat ? body : diecut(body));
    }
  };

  /* ---------- capas 600x800 ---------- */
  var medidor = null;
  function largura(t, size) {
    if (!medidor) medidor = document.createElement('canvas').getContext('2d');
    medidor.font = 'italic ' + size + 'px ' + LETRA;
    return medidor.measureText(t).width;
  }
  // Quebra por palavras; palavra maior que a linha é partida (por caractere inteiro, sem cortar emoji).
  function quebrar(t, size, max) {
    var linhas = [], atual = '';
    t.split(' ').forEach(function (palavra) {
      var junta = atual ? atual + ' ' + palavra : palavra;
      if (largura(junta, size) <= max) { atual = junta; return; }
      if (atual) linhas.push(atual);
      atual = '';
      Array.from(palavra).forEach(function (ch) {
        if (atual && largura(atual + ch, size) > max) { linhas.push(atual); atual = ''; }
        atual += ch;
      });
    });
    if (atual) linhas.push(atual);
    return linhas;
  }
  function escapar(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  // O nome vai dentro da etiqueta: até 3 linhas, diminuindo a letra conforme o tamanho.
  function nome(title, cy) {
    // tira controles e metades soltas de emoji, que quebrariam o SVG
    var t = Array.from(String(title || '')).filter(function (ch) {
      var c = ch.codePointAt(0);
      return c > 31 && !(c >= 0xD800 && c <= 0xDFFF) && c !== 0xFFFE && c !== 0xFFFF;
    }).join('').replace(/\s+/g, ' ').trim() || 'Meu caderno';
    var max = 350, tentativas = [[58, 1], [50, 2], [42, 2], [38, 3], [34, 3]], size, linhas, i;
    for (i = 0; i < tentativas.length; i++) {
      size = tentativas[i][0];
      linhas = quebrar(t, size, max);
      // prefere letra menor a partir uma palavra no meio
      var partiu = linhas.join(' ') !== t;
      if (linhas.length <= tentativas[i][1] && (!partiu || i === tentativas.length - 1)) break;
    }
    if (linhas.length > 3) {
      var ult = Array.from(linhas[2]);
      while (ult.length && largura(ult.join('') + '…', size) > max) ult.pop();
      linhas = [linhas[0], linhas[1], ult.join('').trim() + '…'];
    }
    var passo = size * 1.12, y0 = cy - (linhas.length - 1) * passo / 2 + size * 0.32;
    return linhas.map(function (l, k) {
      return '<text class="nome" x="300" y="' + n(y0 + k * passo) + '" font-size="' + size + '" fill="' + CF +
        '" text-anchor="middle" font-family="' + LETRA.replace(/'/g, '&apos;') + '" font-style="italic">' + escapar(l) + '</text>';
    }).join('');
  }
  function nameplate(y, border, title) {
    return rect(104, y + 6, 400, 172, 6, CF, ' opacity="0.14"') + rect(100, y, 400, 172, 6, PA) +
      rect(110, y + 10, 380, 152, 2, 'none', traco(border, 1.8)) +
      leaf(316, y + 2, 0.55, -10) + leaf(284, y + 2, 0.55, 190) + at(300, y, 0.46, 0, rose()) +
      nome(title, y + 92);
  }
  /* lombada de tecido com costura e elástico; a arte fica entre x = 80 e x = 520 */
  function binding(color) {
    return rect(0, 0, 52, 800, 0, color) + rect(52, 0, 8, 800, 0, CF, ' opacity="0.1"') +
      line('M38 12V788', CC, 1.8, ' stroke-dasharray="9 8" opacity="0.85"') +
      rect(542, 0, 13, 800, 0, color) + rect(555, 0, 3, 800, 0, CF, ' opacity="0.15"');
  }
  function arco(c) {
    return line('M92 748V236C92 118 184 46 300 46S508 118 508 236V748Z', c, 1.6) +
      line('M102 738V238C102 126 190 57 300 57S498 126 498 238V738Z', c, 0.8);
  }
  function arranjo(x, y, s, rot) {
    return at(x, y, s, rot,
      ramo(-18, 0, 0.95, -78) + ramo(18, 6, 0.9, 80) + sprig(-62, -30, 0.8, -52, CC) + sprig(64, -26, 0.75, 56, CC) +
      leaf(16, -14, 1.2, -38) + leaf(-14, 16, 1.15, 146) + at(0, 0, 1.35, 0, rose()) +
      at(70, 30, 0.6, 10, bloom(NC, RE)) + at(-66, 30, 0.5, 0, daisy()));
  }

  var covers = [], coverArt = {};
  function cover(id, name, body) { covers.push({ id: id, name: name }); coverArt[id] = body; }

  cover('capa-jardim', 'Jardim Rosé', function (title) {
    return rect(0, 0, 600, 800, 0, NC) + arco(RO) + arranjo(300, 200, 1.05, 0) + arranjo(300, 630, 1.05, 180) +
      binding(RO) + nameplate(326, RO, title);
  });
  cover('capa-lavanda', 'Campo de Lavanda', function (title) {
    var s = rect(0, 0, 600, 800, 0, AR) + circ(300, 180, 92, CC) + circ(300, 180, 108, 'none', traco(CH, 1.4));
    for (var i = 0; i < 11; i++) {
      var h = 1.25 + [0.2, 0.55, 0.35, 0.7, 0.3, 0.8][i % 6] * 0.9;
      s += sprig(115 + i * 37, 735 - 60 * h, h, (i % 5 - 2) * 4, i % 2 ? NU : TA);
    }
    return s + line('M84 736H518', TE, 1.6) + binding(TE) + nameplate(298, TA, title);
  });
  cover('capa-cerejeira', 'Cerejeira', function (title) {
    var s = rect(0, 0, 600, 800, 0, PA) +
      line('M506 74C430 90 400 150 330 176S190 190 122 268M392 144C390 200 420 240 462 262M230 196C214 160 180 142 142 140' +
        'M100 726C170 712 210 660 292 648S420 640 484 596M236 664C250 700 290 730 340 736', TE, 2.6);
    [[122, 268, 0.75], [188, 206, 0.5], [288, 188, 0.82], [396, 142, 0.66], [492, 80, 0.55], [462, 262, 0.7], [150, 142, 0.52],
     [120, 718, 0.55], [232, 664, 0.8], [342, 734, 0.6], [386, 636, 0.55], [478, 598, 0.82]].forEach(function (f, i) {
      s += at(f[0], f[1], f[2], i * 23, bloom(i % 2 ? NU : NC, RE));
    });
    [[232, 106], [330, 260], [130, 340], [500, 340], [168, 590], [430, 706], [300, 580]].forEach(function (p, i) {
      s += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="7" ry="11" fill="' + NU + '" transform="rotate(' + i * 47 + ' ' + p[0] + ' ' + p[1] + ')"/>';
    });
    return s + binding(RE) + nameplate(380, RO, title);
  });
  cover('capa-laco', 'Linho e Laço', function (title) {
    var s = rect(0, 0, 600, 800, 0, NU), i;
    for (i = 8; i < 600; i += 12) s += rect(i, 0, 2, 800, 0, BR, ' opacity="0.28"');
    for (i = 8; i < 800; i += 12) s += rect(0, i, 600, 2, 0, TE, ' opacity="0.12"');
    return s + rect(0, 204, 600, 30, 0, RE) + line('M0 210H600M0 228H600', CC, 1.2) +
      binding(TE) + bow(300, 219, 2, RO, CF) + nameplate(420, RE, title);
  });
  cover('capa-margaridas', 'Margaridas', function (title) {
    var s = rect(0, 0, 600, 800, 0, SC);
    [[150, 110, 1.05, -24], [318, 172, 0.72, 16], [452, 96, 0.9, 30], [180, 252, 0.6, -40], [440, 262, 1, 22],
     [146, 570, 0.95, -18], [298, 656, 1.15, 8], [454, 562, 0.7, 34], [164, 726, 0.6, -30], [452, 710, 0.95, 26]].forEach(function (p) {
      s += line('M' + p[0] + ' ' + p[1] + 'q' + p[3] + ' 40 ' + p[3] / 3 + ' 76', SE, 1.8) +
        leaf(p[0] + p[3] * 0.5, p[1] + 52, 0.55, p[3] < 0 ? 200 : -20, SA) + at(p[0], p[1], p[2] * 0.9, p[3], daisy(PA, TE));
    });
    return s + binding(SE) + nameplate(338, SA, title);
  });
  cover('capa-noite', 'Noite de Café', function (title) {
    var s = rect(0, 0, 600, 800, 0, CF) + arco(CH) +
      path('M322 108C266 116 242 174 268 220C298 268 372 266 402 220C340 232 290 172 322 108Z', CC);
    [[168, 168, 0.9], [434, 150, 0.65], [196, 288, 0.45], [422, 292, 0.8], [376, 96, 0.4], [226, 100, 0.55], [150, 570, 0.5], [458, 548, 0.65]]
      .forEach(function (p) { s += spark(p[0], p[1], p[2], CC); });
    return s + ramo(286, 730, 1.15, -38, SA) + ramo(314, 730, 1.15, 38, SA) + sprig(300, 640, 1.2, 0, CH) +
      at(300, 708, 0.8, 0, rose(NU, RE)) + binding(TE) + nameplate(356, CH, title);
  });

  PD.covers = {
    list: function () { return covers.map(function (c) { return { id: c.id, name: c.name }; }); },
    svg: function (id, title) {
      return svg(600, 800, Object.prototype.hasOwnProperty.call(coverArt, id) ? coverArt[id](title) : '');
    }
  };
})();
