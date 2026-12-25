/* PD.canvas: editor de uma página (fundo, adesivos, traços).
 * Espaço lógico fixo de 1200 x 1600. Script clássico, sem dependências.
 * Formatos gravados na página:
 *   traço:   {type:'pen'|'marker'|'eraser', color, size, points:[[x, y, pressao|null]]}
 *   adesivo: {id, stickerId, x, y (centro), scale, rotation (graus)}
 */
(function () {
  'use strict';
  var PD = window.PD = window.PD || {};

  var W = 1200, H = 1600;
  var MARKER_ALPHA = 0.35;
  var HISTORY_MAX = 100;
  var STICKER_SIZE = 240;           // maior lado de um adesivo recém-colado
  var penSeen = false;              // vale para todas as páginas da sessão
  var images = {};                  // stickerId -> {img, w, h, ready}

  function loadSticker(id) {
    if (images[id]) return images[id];
    var entry = images[id] = { img: new Image(), w: 100, h: 100, ok: false };
    entry.ready = new Promise(function (resolve) {
      var svg = '';
      try { svg = String(PD.stickers.svg(id) || ''); } catch (e) { console.warn('adesivo', id, e); }
      if (!svg) { resolve(entry); return; }
      if (!/<svg[^>]*\sxmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      var tag = (svg.match(/<svg[^>]*>/) || [''])[0];
      var w = /\swidth=["']([\d.]+)/.exec(tag), h = /\sheight=["']([\d.]+)/.exec(tag);
      entry.img.onload = function () {
        entry.w = (w && +w[1]) || entry.img.naturalWidth || 100;
        entry.h = (h && +h[1]) || entry.img.naturalHeight || 100;
        entry.ok = true;
        resolve(entry);
      };
      entry.img.onerror = function () { resolve(entry); };
      entry.img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    return entry;
  }

  function makeCanvas() {
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  }

  function penWidth(stroke, pressure) {
    return pressure == null ? stroke.size : stroke.size * (0.35 + 1.3 * pressure);
  }

  function setupStroke(ctx, s) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = s.type === 'eraser' ? '#000' : s.color;
    ctx.globalCompositeOperation = s.type === 'eraser' ? 'destination-out' : 'source-over';
  }

  // Caneta e borracha: segmento i (o ponto 0 é uma bolinha).
  function drawSegment(ctx, s, i) {
    var b = s.points[i], a = s.points[i - 1];
    ctx.save();
    setupStroke(ctx, s);
    ctx.beginPath();
    if (!a) {
      ctx.arc(b[0], b[1], penWidth(s, b[2]) / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = (penWidth(s, a[2]) + penWidth(s, b[2])) / 2;
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Marca-texto: um único caminho, para a transparência não acumular nas emendas.
  function drawMarker(ctx, s) {
    var p = s.points;
    ctx.save();
    setupStroke(ctx, s);
    ctx.globalAlpha = MARKER_ALPHA;
    ctx.lineWidth = s.size;
    ctx.beginPath();
    if (p.length === 1) {
      ctx.arc(p[0][0], p[0][1], s.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.moveTo(p[0][0], p[0][1]);
      for (var i = 1; i < p.length - 1; i++) {
        ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      }
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStroke(ctx, s) {
    if (!s || !s.points || !s.points.length) return;
    if (s.type === 'marker') { drawMarker(ctx, s); return; }
    for (var i = 0; i < s.points.length; i++) drawSegment(ctx, s, i);
  }

  function copyStickers(list) {
    return list.map(function (s) { return Object.assign({}, s); });
  }

  function mount(containerEl, page, options) {
    var onChange = (options && options.onChange) || function () {};
    page.strokes = page.strokes || [];
    page.stickers = page.stickers || [];

    var tool = { type: 'pen', color: PD.cor.cafe, size: 4 };
    var undoStack = [], redoStack = [];
    var action = null;        // gesto em andamento (um ponteiro por vez)
    var selected = null;      // id do adesivo selecionado
    var destroyed = false;

    var root = document.createElement('div');
    root.className = 'pd-canvas';
    root.style.cssText = 'position:relative;margin:0 auto;overflow:hidden;background:#fff;touch-action:none;' +
      'user-select:none;-webkit-user-select:none;-webkit-touch-callout:none';
    var bg = makeCanvas(), stickerCanvas = makeCanvas(), ink = makeCanvas(), live = makeCanvas();
    [bg, stickerCanvas, ink, live].forEach(function (c, i) {
      c.className = 'pd-layer-' + ['background', 'stickers', 'ink', 'live'][i];
      c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none';
      root.appendChild(c);
    });
    var stickerCtx = stickerCanvas.getContext('2d');
    var inkCtx = ink.getContext('2d');
    var liveCtx = live.getContext('2d');

    var frame = document.createElement('div');
    frame.className = 'pd-selection';
    frame.style.cssText = 'position:absolute;display:none;box-sizing:border-box;border:2px dashed ' + PD.cor.roseEscuro + ';pointer-events:none';
    function handle(name, label, symbol, corner) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pd-handle-' + name;
      b.setAttribute('data-handle', name);
      b.setAttribute('aria-label', label);
      b.textContent = symbol;
      b.style.cssText = 'position:absolute;width:44px;height:44px;padding:0;border-radius:50%;border:2px solid ' + PD.cor.roseEscuro + ';' +
        'background:' + PD.cor.papel + ';color:' + PD.cor.cafe + ';font-size:22px;line-height:1;pointer-events:auto;touch-action:none;' + corner;
      frame.appendChild(b);
    }
    handle('delete', 'Remover adesivo', '×', 'left:-22px;top:-22px');
    handle('resize', 'Redimensionar e girar adesivo', '⤡', 'right:-22px;bottom:-22px');
    root.appendChild(frame);
    containerEl.appendChild(root);

    function fit() {
      var cw = containerEl.clientWidth, ch = containerEl.clientHeight;
      var cs = getComputedStyle(containerEl);
      cw -= parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      ch -= parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      var width = cw > 0 ? cw : 600;
      // contêiner sem altura própria: usa só a largura
      if (ch > 1) width = Math.min(width, ch * W / H);
      root.style.width = width + 'px';
      root.style.height = width * H / W + 'px';
      updateFrame();
    }

    function drawBackground(ctx) {
      ctx.save();
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, W, H);
      try { PD.templates.draw(ctx, page.template, { date: page.date }); }
      catch (e) { console.warn('modelo', page.template, e); }
      ctx.restore();
    }

    function paintStickers(ctx) {
      page.stickers.forEach(function (s) {
        var e = loadSticker(s.stickerId);
        if (!e.ok) return;
        var w = e.w * s.scale, h = e.h * s.scale;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate((s.rotation || 0) * Math.PI / 180);
        ctx.drawImage(e.img, -w / 2, -h / 2, w, h);
        ctx.restore();
      });
    }

    function renderStickers() {
      stickerCtx.clearRect(0, 0, W, H);
      paintStickers(stickerCtx);
      updateFrame();
    }

    function renderInk() {
      inkCtx.clearRect(0, 0, W, H);
      page.strokes.forEach(function (s) { drawStroke(inkCtx, s); });
    }

    function whenImagesReady() {
      return Promise.all(page.stickers.map(function (s) { return loadSticker(s.stickerId).ready; }));
    }

    function findSticker(id) {
      for (var i = 0; i < page.stickers.length; i++) if (page.stickers[i].id === id) return page.stickers[i];
      return null;
    }

    function updateFrame() {
      var s = tool.type === 'move' && selected && findSticker(selected);
      var e = s && loadSticker(s.stickerId);
      if (!s || !e.ok) { frame.style.display = 'none'; return; }
      var k = root.clientWidth / W;
      // mínimo de 56px para os dois botões não se sobreporem
      var w = Math.max(56, e.w * s.scale * k), h = Math.max(56, e.h * s.scale * k);
      frame.style.display = 'block';
      frame.style.width = w + 'px';
      frame.style.height = h + 'px';
      frame.style.left = s.x * k - w / 2 + 'px';
      frame.style.top = s.y * k - h / 2 + 'px';
      frame.style.transform = 'rotate(' + (s.rotation || 0) + 'deg)';
    }

    function snapshot() {
      return { strokes: page.strokes.slice(), stickers: copyStickers(page.stickers) };
    }

    function commit(before) {
      undoStack.push(before);
      if (undoStack.length > HISTORY_MAX) undoStack.shift();
      redoStack.length = 0;
      onChange(page);
    }

    function step(from, to) {
      finish();
      if (!from.length) return;
      to.push(snapshot());
      var state = from.pop();
      page.strokes = state.strokes;
      page.stickers = state.stickers;
      renderInk();
      renderStickers();
      whenImagesReady().then(function () { if (!destroyed) renderStickers(); });
      onChange(page);
    }

    function point(ev) {
      var r = ink.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
    }

    function strokePoint(ev) {
      var p = point(ev);
      var pressure = ev.pointerType === 'pen' && ev.pressure > 0 ? Math.round(ev.pressure * 100) / 100 : null;
      return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, pressure];
    }

    function hitSticker(p) {
      for (var i = page.stickers.length - 1; i >= 0; i--) {
        var s = page.stickers[i], e = loadSticker(s.stickerId);
        var a = -(s.rotation || 0) * Math.PI / 180;
        var dx = p.x - s.x, dy = p.y - s.y;
        var lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
        if (Math.abs(lx) <= e.w * s.scale / 2 && Math.abs(ly) <= e.h * s.scale / 2) return s;
      }
      return null;
    }

    function addPoint(ev) {
      var s = action.stroke, pt = strokePoint(ev), last = s.points[s.points.length - 1];
      if (pt[0] === last[0] && pt[1] === last[1]) return;
      s.points.push(pt);
      if (s.type !== 'marker') drawSegment(inkCtx, s, s.points.length - 1);
    }

    function finish(discard) {
      if (!action) return;
      var a = action;
      action = null;
      try { root.releasePointerCapture(a.pointerId); } catch (e) { /* já solto */ }
      if (a.stroke) {
        liveCtx.clearRect(0, 0, W, H);
        if (discard) { renderInk(); return; }
        page.strokes.push(a.stroke);
        if (a.stroke.type === 'marker') drawMarker(inkCtx, a.stroke);
        commit(a.before);
      } else if (a.changed) {
        if (discard) {
          page.stickers = a.before.stickers;
          renderStickers();
          return;
        }
        commit(a.before);
      }
    }

    function onDown(ev) {
      var isPen = ev.pointerType === 'pen', isTouch = ev.pointerType === 'touch';
      if (isPen) penSeen = true;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      // a palma encostou antes da caneta: descarta o que ela fez
      if (isPen && action && action.pointerType === 'touch') finish(true);
      if (action) return;
      var handleName = ev.target.getAttribute && ev.target.getAttribute('data-handle');
      // com caneta em uso, o dedo/palma não desenha (mas ainda move adesivos)
      if (isTouch && penSeen && tool.type !== 'move') return;
      ev.preventDefault();

      var p = point(ev);
      var next = { pointerId: ev.pointerId, pointerType: ev.pointerType, before: snapshot() };

      if (tool.type === 'move') {
        var s = handleName ? findSticker(selected) : hitSticker(p);
        if (handleName === 'delete') {
          if (!s) return;
          page.stickers.splice(page.stickers.indexOf(s), 1);
          selected = null;
          renderStickers();
          commit(next.before);
          return;
        }
        selected = s ? s.id : null;
        updateFrame();
        if (!s) return;
        next.sticker = s;
        next.mode = handleName === 'resize' ? 'resize' : 'drag';
        next.start = p;
        next.orig = Object.assign({}, s);
        action = next;
      } else {
        // botão/borracha da própria stylus
        var type = isPen && (ev.buttons & 32) ? 'eraser' : tool.type;
        next.stroke = {
          type: type,
          color: tool.color,
          size: type === tool.type ? tool.size : Math.max(24, tool.size),
          points: [strokePoint(ev)]
        };
        action = next;
        if (type === 'marker') drawMarker(liveCtx, next.stroke);
        else drawSegment(inkCtx, next.stroke, 0);
      }
      try { root.setPointerCapture(ev.pointerId); } catch (e) { /* evento sintético */ }
    }

    function onMove(ev) {
      if (ev.pointerType === 'pen') penSeen = true;
      if (!action || ev.pointerId !== action.pointerId) return;
      ev.preventDefault();
      if (action.stroke) {
        var list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
        (list.length ? list : [ev]).forEach(addPoint);
        if (action.stroke.type === 'marker') {
          liveCtx.clearRect(0, 0, W, H);
          drawMarker(liveCtx, action.stroke);
        }
        return;
      }
      var p = point(ev), s = action.sticker, o = action.orig;
      if (!action.changed && Math.hypot(p.x - action.start.x, p.y - action.start.y) < 3) return;
      action.changed = true;
      if (action.mode === 'drag') {
        s.x = Math.min(W, Math.max(0, o.x + p.x - action.start.x));
        s.y = Math.min(H, Math.max(0, o.y + p.y - action.start.y));
      } else {
        var ax = action.start.x - o.x, ay = action.start.y - o.y;
        var bx = p.x - o.x, by = p.y - o.y;
        var e = loadSticker(s.stickerId), side = Math.max(e.w, e.h);
        var scale = o.scale * Math.hypot(bx, by) / (Math.hypot(ax, ay) || 1);
        s.scale = Math.min(W / side, Math.max(48 / side, scale));
        s.rotation = (o.rotation || 0) + (Math.atan2(by, bx) - Math.atan2(ay, ax)) * 180 / Math.PI;
      }
      renderStickers();
    }

    function onUp(ev) {
      if (action && ev.pointerId === action.pointerId) finish();
    }

    function onCancel(ev) {
      // cancelamento de toque costuma ser palma; o da caneta não deve perder o traço
      if (action && ev.pointerId === action.pointerId) finish(ev.pointerType === 'touch');
    }

    function block(ev) { ev.preventDefault(); }

    var listeners = {
      pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onCancel,
      lostpointercapture: onUp, contextmenu: block, touchstart: block, touchmove: block
    };
    Object.keys(listeners).forEach(function (name) {
      root.addEventListener(name, listeners[name], { passive: false });
    });

    var observer = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (observer) observer.observe(containerEl);
    window.addEventListener('resize', fit);

    fit();
    drawBackground(bg.getContext('2d'));
    renderInk();
    whenImagesReady().then(function () { if (!destroyed) renderStickers(); });

    return {
      setTool: function (next) {
        finish();
        tool = Object.assign({}, tool, next);
        if (tool.type !== 'move') selected = null;
        updateFrame();
      },
      undo: function () { step(undoStack, redoStack); },
      redo: function () { step(redoStack, undoStack); },
      addSticker: function (stickerId) {
        var entry = loadSticker(stickerId);
        entry.ready.then(function () {
          if (destroyed) return;
          if (!entry.ok) { console.warn('adesivo não carregou', stickerId); delete images[stickerId]; return; }
          finish();
          var before = snapshot();
          var offset = (page.stickers.length % 5) * 40; // não empilha exatamente
          var sticker = {
            id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            stickerId: stickerId,
            x: W / 2 + offset,
            y: H / 2 + offset,
            scale: STICKER_SIZE / Math.max(entry.w, entry.h),
            rotation: 0
          };
          page.stickers.push(sticker);
          selected = sticker.id;
          renderStickers();
          commit(before);
        });
      },
      exportPNG: function () {
        return whenImagesReady().then(function () {
          var out = makeCanvas(), ctx = out.getContext('2d');
          drawBackground(ctx);
          paintStickers(ctx);
          // traços em camada própria, para a borracha não furar fundo nem adesivos
          var strokes = makeCanvas(), sctx = strokes.getContext('2d');
          page.strokes.forEach(function (s) { drawStroke(sctx, s); });
          ctx.drawImage(strokes, 0, 0);
          return new Promise(function (resolve, reject) {
            out.toBlob(function (blob) {
              if (blob) resolve(blob); else reject(new Error('Não foi possível gerar o PNG'));
            }, 'image/png');
          });
        });
      },
      destroy: function () {
        if (destroyed) return;
        finish();
        destroyed = true;
        if (observer) observer.disconnect();
        window.removeEventListener('resize', fit);
        Object.keys(listeners).forEach(function (name) { root.removeEventListener(name, listeners[name]); });
        root.remove();
      }
    };
  }

  PD.canvas = { mount: mount };
})();
