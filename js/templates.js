/* Modelos de página (fundos) em 1200 x 1600. Script clássico: window.PD.templates */
(function () {
  'use strict';
  var PD = window.PD = window.PD || {};

  var W = 1200, H = 1600, M = 64;
  var C = PD.cor;
  var COR = {
    fundo: C.papel, texto: C.cafe, suave: C.taupeEscuro, apagado: C.taupe,
    destaque: C.nude, faixa: C.nudeClaro, faixa2: C.areiaClara, marca: C.taupe,
    linha: C.linha, miolo: C.champanhe, caixa: C.branco, detalhe: C.roseEscuro
  };
  var FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  var SERIFA = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, "Noto Serif", serif';

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira',
    'quinta-feira', 'sexta-feira', 'sábado'];
  var CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  /* ---------- datas ---------- */
  // Aceita "AAAA-MM-DD" (lida como data local), Date ou null.
  function lerData(v) {
    if (!v) return null;
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    var p = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(String(v));
    if (!p) return null;
    var d = new Date(+p[1], +p[2] - 1, +(p[3] || 1), 12);
    return d.getMonth() === +p[2] - 1 ? d : null;
  }
  function somar(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  }
  function maiuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- desenho básico ---------- */
  function texto(ctx, s, x, y, o) {
    o = o || {};
    ctx.fillStyle = o.cor || COR.texto;
    ctx.font = (o.peso || 400) + ' ' + (o.tam || 24) + 'px ' + (o.fonte || FONTE);
    ctx.textAlign = o.alinhar || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function linha(ctx, x1, y1, x2, y2, cor, esp) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = cor || COR.linha;
    ctx.lineWidth = esp || 1.5;
    ctx.stroke();
  }
  function retangulo(ctx, x, y, w, h, r, preenche, borda) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (preenche) { ctx.fillStyle = preenche; ctx.fill(); }
    if (borda) { ctx.strokeStyle = borda; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function circulo(ctx, x, y, r, preenche, borda) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (preenche) { ctx.fillStyle = preenche; ctx.fill(); }
    if (borda) { ctx.strokeStyle = borda; ctx.lineWidth = 2; ctx.stroke(); }
  }
  // A mesma rosa de traço fino dos adesivos, das capas e do ícone.
  function rosa(ctx, x, y, r) {
    var R = PD.rosa;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 50, r / 50);
    ctx.fillStyle = COR.faixa;
    ctx.fill(new Path2D(R.mancha));
    ctx.strokeStyle = COR.detalhe;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6;
    ctx.stroke(new Path2D(R.linhas));
    ctx.restore();
  }
  function folha(ctx, x, y, comp, ang) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(comp / 2, -comp / 2.6, comp, 0);
    ctx.quadraticCurveTo(comp / 2, comp / 2.6, 0, 0);
    ctx.fillStyle = C.salviaClara;
    ctx.fill();
    ctx.moveTo(0, 0);
    ctx.lineTo(comp * 0.8, 0);
    ctx.strokeStyle = C.salviaEscura;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  function ramo(ctx) {
    ctx.save();
    ctx.strokeStyle = C.salviaEscura;
    ctx.lineWidth = 1.8;
    ctx.stroke(new Path2D('M1076 98C1040 124 1000 112 958 134M1096 96C1116 110 1122 122 1136 130'));
    ctx.restore();
    folha(ctx, 1040, 116, 40, -2.1);
    folha(ctx, 1012, 120, 36, 1.9);
    folha(ctx, 982, 124, 32, -2.3);
    folha(ctx, 958, 134, 28, 2.7);
    folha(ctx, 1104, 82, 44, -0.5);
    folha(ctx, 1136, 130, 26, 0.5);
    rosa(ctx, 1084, 92, 40);
  }

  /* ---------- blocos comuns ---------- */
  function cabecalho(ctx, titulo, sub) {
    texto(ctx, titulo, M, 104, { tam: 60, fonte: SERIFA });
    if (sub) texto(ctx, sub, M, 146, { tam: 26, cor: COR.suave });
    ramo(ctx);
    linha(ctx, M, 172, W - M, 172, COR.marca, 1.5);
  }
  // Caixa com faixa de título; devolve o y onde começa o conteúdo.
  function caixa(ctx, x, y, w, h, titulo, faixa) {
    retangulo(ctx, x, y, w, h, 18, COR.caixa);
    if (titulo) {
      ctx.save();
      retangulo(ctx, x, y, w, h, 18);
      ctx.clip();
      ctx.fillStyle = faixa || COR.faixa;
      ctx.fillRect(x, y, w, 52);
      ctx.restore();
      texto(ctx, titulo, x + 20, y + 35, { tam: 24, peso: 600 });
    }
    retangulo(ctx, x, y, w, h, 18, null, COR.linha);
    return titulo ? y + 52 : y;
  }
  function pautas(ctx, x1, x2, de, ate, passo) {
    for (var y = de; y <= ate; y += passo) linha(ctx, x1, y, x2, y);
  }
  function tarefas(ctx, x, w, de, ate, passo) {
    for (var y = de; y <= ate; y += passo) {
      retangulo(ctx, x + 18, y - 26, 26, 26, 5, null, COR.marca);
      linha(ctx, x + 60, y, x + w - 18, y);
    }
  }

  /* ---------- planner ---------- */
  function dia(ctx, d) {
    if (d) {
      cabecalho(ctx, maiuscula(DIAS[d.getDay()]),
        d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear());
    } else {
      cabecalho(ctx, 'Meu dia', 'Data: ____ / ____ / ________');
    }
    var col = 524, x2 = W - M - col;

    var y = caixa(ctx, M, 204, col, 1332, 'Horários', COR.faixa2);
    for (var i = 0; i <= 15; i++) {
      var yy = y + 80 * (i + 1);
      texto(ctx, (i + 7 < 10 ? '0' : '') + (i + 7) + 'h', M + 20, yy - 46, { tam: 22, cor: COR.suave });
      if (i < 15) linha(ctx, M + 16, yy, M + col - 16, yy);
    }

    caixa(ctx, x2, 204, col, 268, 'Prioridades');
    tarefas(ctx, x2, col, 322, 442, 60);
    caixa(ctx, x2, 496, col, 476, 'Tarefas');
    tarefas(ctx, x2, col, 604, 944, 56);
    caixa(ctx, x2, 996, col, 128, 'Água', COR.faixa2);
    for (var c = 0; c < 8; c++) {
      var gx = x2 + 30 + c * 61;
      ctx.beginPath();
      ctx.moveTo(gx, 1062);
      ctx.lineTo(gx + 36, 1062);
      ctx.lineTo(gx + 30, 1108);
      ctx.lineTo(gx + 6, 1108);
      ctx.closePath();
      ctx.strokeStyle = COR.marca;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    caixa(ctx, x2, 1148, col, 388, 'Notas');
    pautas(ctx, x2 + 18, x2 + col - 18, 1252, 1520, 52);
  }

  function semana(ctx, d) {
    var ini = d ? somar(d, -((d.getDay() + 6) % 7)) : null; // começa na segunda
    var sub = 'De ____ / ____ a ____ / ____';
    if (ini) {
      var fim = somar(ini, 6);
      var a = String(ini.getDate());
      if (ini.getMonth() !== fim.getMonth()) a += ' de ' + MESES[ini.getMonth()];
      if (ini.getFullYear() !== fim.getFullYear()) a += ' de ' + ini.getFullYear();
      sub = a + ' a ' + fim.getDate() + ' de ' + MESES[fim.getMonth()] + ' de ' + fim.getFullYear();
    }
    cabecalho(ctx, 'Minha semana', sub);
    var w = 524, h = 318;
    for (var i = 0; i < 8; i++) {
      var x = i % 2 ? W - M - w : M;
      var y = 204 + Math.floor(i / 2) * (h + 20);
      var titulo = 'Notas';
      if (i < 7) {
        var k = (i + 1) % 7;
        titulo = maiuscula(DIAS[k]);
      }
      var topo = caixa(ctx, x, y, w, h, titulo, k === 0 || k === 6 || i === 7 ? COR.faixa2 : null);
      if (i < 7 && ini) {
        var dd = somar(ini, i);
        texto(ctx, dd.getDate() + ' ' + MESES[dd.getMonth()].slice(0, 3), x + w - 20, y + 35,
          { tam: 22, alinhar: 'right', cor: COR.suave });
      }
      pautas(ctx, x + 18, x + w - 18, topo + 50, y + h - 16, 50);
    }
  }

  function mes(ctx, d) {
    if (d) cabecalho(ctx, maiuscula(MESES[d.getMonth()]), String(d.getFullYear()));
    else cabecalho(ctx, 'Meu mês', 'Mês: ______________   Ano: ________');

    var primeiro = d ? new Date(d.getFullYear(), d.getMonth(), 1, 12) : null;
    var desloc = primeiro ? primeiro.getDay() : 0;
    var total = d ? new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).getDate() : 0;
    var semanas = d ? Math.ceil((desloc + total) / 7) : 6;
    var cw = (W - 2 * M) / 7, topo = 256, ch = 1020 / semanas;

    retangulo(ctx, M, 200, W - 2 * M, topo - 200 + ch * semanas, 18, COR.caixa);
    ctx.save();
    retangulo(ctx, M, 200, W - 2 * M, topo - 200 + ch * semanas, 18);
    ctx.clip();
    ctx.fillStyle = COR.faixa;
    ctx.fillRect(M, 200, W - 2 * M, topo - 200);
    ctx.restore();

    for (var c = 0; c < 7; c++) {
      texto(ctx, CURTOS[c], M + cw * c + cw / 2, 236, { tam: 24, peso: 600, alinhar: 'center' });
      if (c) linha(ctx, M + cw * c, topo, M + cw * c, topo + ch * semanas);
    }
    for (var r = 0; r < semanas; r++) linha(ctx, M, topo + ch * r, W - M, topo + ch * r);
    if (d) {
      for (var i = 0; i < semanas * 7; i++) {
        var dd = somar(primeiro, i - desloc);
        texto(ctx, String(dd.getDate()), M + cw * (i % 7) + 14, topo + ch * Math.floor(i / 7) + 34,
          { tam: 26, cor: dd.getMonth() === d.getMonth() ? COR.texto : COR.apagado });
      }
    }
    retangulo(ctx, M, 200, W - 2 * M, topo - 200 + ch * semanas, 18, null, COR.linha);

    caixa(ctx, M, 1300, 524, 236, 'Metas do mês');
    tarefas(ctx, M, 524, 1400, 1512, 52);
    caixa(ctx, W - M - 524, 1300, 524, 236, 'Notas', COR.faixa2);
    pautas(ctx, W - M - 506, W - M - 18, 1400, 1512, 52);
  }

  function lista(ctx, d) {
    cabecalho(ctx, 'Lista de tarefas', d
      ? maiuscula(DIAS[d.getDay()]) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear()
      : 'Data: ____ / ____ / ________');
    tarefas(ctx, M - 18, W - 2 * M + 36, 250, 1530, 64);
  }

  /* ---------- papéis ---------- */
  function pautado(ctx) {
    pautas(ctx, 0, W, 180, 1540, 56);
    linha(ctx, 130, 0, 130, H, COR.destaque, 2);
    folha(ctx, 80, 104, 34, 0.7);
    folha(ctx, 58, 104, 28, 2.4);
    rosa(ctx, 68, 76, 32);
  }
  function pontilhado(ctx) {
    for (var y = 40; y < H; y += 40) {
      for (var x = 40; x < W; x += 40) circulo(ctx, x, y, 2.2, COR.apagado);
    }
    liso(ctx);
  }
  function quadriculado(ctx) {
    var x, y;
    for (x = 40; x < W; x += 40) linha(ctx, x, 0, x, H, C.areia);
    for (y = 40; y < H; y += 40) linha(ctx, 0, y, W, y, C.areia);
    liso(ctx);
  }
  function liso(ctx) {
    folha(ctx, 1140, 1548, 34, -0.2);
    folha(ctx, 1110, 1552, 28, 2.6);
    rosa(ctx, 1126, 1538, 24);
  }

  var MODELOS = [
    { id: 'dia', name: 'Planner do dia', group: 'planner', fn: dia },
    { id: 'semana', name: 'Planner da semana', group: 'planner', fn: semana },
    { id: 'mes', name: 'Planner do mês', group: 'planner', fn: mes },
    { id: 'tarefas', name: 'Lista de tarefas', group: 'planner', fn: lista },
    { id: 'pautado', name: 'Pautado', group: 'papel', fn: pautado },
    { id: 'pontilhado', name: 'Pontilhado', group: 'papel', fn: pontilhado },
    { id: 'quadriculado', name: 'Quadriculado', group: 'papel', fn: quadriculado },
    { id: 'liso', name: 'Liso', group: 'papel', fn: liso }
  ];

  PD.templates = {
    list: function () {
      return MODELOS.map(function (m) { return { id: m.id, name: m.name, group: m.group }; });
    },
    // Pinta a página inteira (fundo incluso). Id desconhecido vira papel liso.
    draw: function (ctx, templateId, opts) {
      var modelo = MODELOS.filter(function (m) { return m.id === templateId; })[0];
      ctx.save();
      ctx.fillStyle = COR.fundo;
      ctx.fillRect(0, 0, W, H);
      ctx.lineCap = 'butt';
      ctx.setLineDash([]);
      if (modelo) modelo.fn(ctx, lerData(opts && opts.date));
      ctx.restore();
    }
  };
})();
