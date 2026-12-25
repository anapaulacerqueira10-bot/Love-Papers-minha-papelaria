/* Casca do app: estante, criação de caderno e editor. Datas de página no formato AAAA-MM-DD. */
(function () {
  'use strict';
  var PD = window.PD;
  var $ = function (id) { return document.getElementById(id); };

  // Tintas para escrever: variadas, além dos tons da marca.
  var C = PD.cor;
  var COLORS = [['Café', C.cafe], ['Preto', '#222222'], ['Rosé', '#a85f56'], ['Ameixa', '#4a2a3f'], ['Lilás', '#8a6cb0'],
    ['Azul', '#3f6fb5'], ['Verde', '#5f8468'], ['Mel', '#f0c27b'], ['Rosa', '#f2a7bd']];
  var SIZES = { pen: [3, 6, 12], marker: [20, 36, 56], eraser: [16, 36, 72], move: [] };
  var tool = { type: 'pen', color: COLORS[0][1], sizeIndex: { pen: 1, marker: 1, eraser: 1, move: 0 } };

  var notebook = null, page = null, canvas = null;
  var dirty = false, saveTimer = null, saving = Promise.resolve();
  var queue = Promise.resolve();
  var newCoverId = null, toastTimer = null;

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function toast(msg) {
    $('toast').textContent = msg;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $('toast').hidden = true; }, 3500);
  }

  function fail(err) {
    console.error(err);
    toast('Algo deu errado. Tente de novo.');
  }

  // Serializa as ações de navegação para toques repetidos não se atropelarem.
  function run(fn) {
    queue = queue.then(fn).catch(fail);
    return queue;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  }

  // SVG como <img>: ids internos de um desenho não colidem com os de outro.
  function svgImg(svg, alt) {
    if (svg.indexOf('xmlns=') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    var img = new Image();
    img.alt = alt;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img;
  }

  /* ---------- datas ---------- */
  function iso(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function templateInfo(id) {
    return PD.templates.list().filter(function (t) { return t.id === id; })[0];
  }

  function isPlanner(id) {
    var t = templateInfo(id);
    return !!t && t.group === 'planner';
  }

  // Próxima data de um planner: +1 dia, +1 semana ou +1 mês conforme o modelo.
  function nextDate(templateId, date) {
    var t = templateInfo(templateId) || { id: templateId, name: '' };
    var key = (t.id + ' ' + t.name).toLowerCase();
    var p = date.split('-').map(Number);
    if (/m[eê]s|month|mensal/.test(key)) return iso(new Date(p[0], p[1], 1));
    var step = /semana|week/.test(key) ? 7 : 1;
    return iso(new Date(p[0], p[1] - 1, p[2] + step));
  }

  function newPage(notebookId, templateId, date) {
    return {
      id: uid(), notebookId: notebookId, template: templateId,
      date: isPlanner(templateId) ? (date || iso(new Date())) : null,
      strokes: [], stickers: []
    };
  }

  /* ---------- salvamento ---------- */
  function onChange(changed) {
    if (!page || !changed || changed.id !== page.id) return;
    page = changed;
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flush, 500);
  }

  function flush() {
    clearTimeout(saveTimer);
    if (dirty && page) {
      var snapshot = page;
      dirty = false;
      saving = saving.then(function () { return PD.store.savePage(snapshot); }).catch(function (err) {
        console.error(err);
        if (page && page.id === snapshot.id) dirty = true;
        toast('Não foi possível salvar. Verifique o espaço livre no aparelho.');
      });
    }
    return saving;
  }

  /* ---------- estante ---------- */
  function showLibrary() {
    closePage();
    notebook = null;
    $('editor').hidden = true;
    $('gaveta').hidden = true;
    $('library').hidden = false;
    return saving.then(PD.store.listNotebooks).then(function (list) {
      var ul = $('estante');
      ul.textContent = '';
      $('vazio').hidden = list.length > 0;
      list.forEach(function (nb) {
        var li = el('li');
        var open = el('button', 'abrir');
        open.setAttribute('aria-label', 'Abrir ' + nb.title);
        open.appendChild(svgImg(PD.covers.svg(nb.coverId, nb.title), 'Capa de ' + nb.title));
        open.appendChild(el('span', '', nb.title));
        open.onclick = function () { location.hash = 'n=' + nb.id; };
        var more = el('button', 'mais');
        more.setAttribute('aria-label', 'Opções de ' + nb.title);
        more.setAttribute('aria-expanded', 'false');
        more.appendChild(el('i'));
        var menu = el('div', 'menu');
        menu.hidden = true;
        var del = el('button', 'excluir', 'Excluir caderno');
        del.setAttribute('aria-label', 'Excluir ' + nb.title);
        del.onclick = function () {
          closeMenus();
          if (!confirm('Excluir o caderno "' + nb.title + '" e todas as páginas? Não dá para desfazer.')) return;
          run(function () { return PD.store.deleteNotebook(nb).then(showLibrary); });
        };
        more.onclick = function () {
          var show = menu.hidden;
          closeMenus();
          menu.hidden = !show;
          more.setAttribute('aria-expanded', show);
        };
        menu.appendChild(del);
        li.appendChild(open);
        li.appendChild(more);
        li.appendChild(menu);
        ul.appendChild(li);
      });
    });
  }

  function closeMenus() {
    document.querySelectorAll('#estante .menu').forEach(function (m) { m.hidden = true; });
    document.querySelectorAll('#estante .mais').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }

  /* ---------- editor ---------- */
  function fitSheet() {
    var mesa = $('mesa');
    var w = mesa.clientWidth - 16, h = mesa.clientHeight - 16;
    if (w <= 0 || h <= 0) return;
    var scale = Math.min(w / 1200, h / 1600);
    $('folha').style.width = Math.floor(1200 * scale) + 'px';
    $('folha').style.height = Math.floor(1600 * scale) + 'px';
  }

  function closePage() {
    // destroy() primeiro: conclui um traço em andamento antes de salvar
    if (canvas) canvas.destroy();
    flush();
    canvas = null;
    page = null;
    $('folha').textContent = '';
  }

  function mountPage(p) {
    closePage();
    page = p;
    var i = notebook.pageIds.indexOf(p.id);
    $('contador').textContent = (i + 1) + ' / ' + notebook.pageIds.length;
    $('btn-prev').disabled = i <= 0;
    $('btn-next').disabled = i >= notebook.pageIds.length - 1;
    $('btn-del-page').disabled = notebook.pageIds.length < 2;
    $('template').value = p.template;
    $('date').hidden = !isPlanner(p.template);
    $('date').value = p.date || '';
    fitSheet();
    canvas = PD.canvas.mount($('folha'), p, { onChange: onChange });
    applyTool();
  }

  function goTo(index) {
    var id = notebook.pageIds[index];
    if (!id) return Promise.resolve();
    return flush().then(function () { return PD.store.getPage(id); }).then(function (p) {
      if (!p) throw new Error('Página não encontrada: ' + id);
      notebook.lastPage = index;
      return PD.store.saveNotebook(notebook).then(function () { mountPage(p); });
    });
  }

  function openNotebook(id) {
    closePage();
    return saving.then(function () { return PD.store.getNotebook(id); }).then(function (nb) {
      if (!nb) { location.hash = ''; return; }
      notebook = nb;
      $('library').hidden = true;
      $('editor').hidden = false;
      $('title').textContent = nb.title;
      return goTo(Math.min(nb.lastPage || 0, nb.pageIds.length - 1));
    });
  }

  function route() {
    var m = /^#n=(.+)$/.exec(location.hash);
    closeModal();
    run(function () { return m ? openNotebook(m[1]) : showLibrary(); });
  }

  function currentIndex() { return notebook.pageIds.indexOf(page.id); }

  function addPage() {
    if (!page) return;
    var index = currentIndex();
    var date = page.date ? nextDate(page.template, page.date) : null;
    var p = newPage(notebook.id, page.template, date);
    notebook.pageIds.splice(index + 1, 0, p.id);
    return flush().then(function () {
      return PD.store.saveNotebookAndPages(notebook, [p]);
    }).then(function () { return goTo(index + 1); });
  }

  function deletePage() {
    if (!page || notebook.pageIds.length < 2) return;
    var index = currentIndex(), id = page.id;
    closePage();
    notebook.pageIds.splice(index, 1);
    return saving.then(function () {
      return PD.store.saveNotebookAndPages(notebook, [], [id]);
    }).then(function () { return goTo(Math.min(index, notebook.pageIds.length - 1)); });
  }

  // Troca modelo ou data e remonta o canvas, pois o fundo muda.
  function updatePage(changes) {
    if (!page) return;
    var p = Object.assign(page, changes);
    dirty = true;
    return flush().then(function () { mountPage(p); });
  }

  /* ---------- ferramentas ---------- */
  function applyTool() {
    var sizes = SIZES[tool.type];
    document.querySelectorAll('#tools button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.tool === tool.type);
    });
    document.querySelectorAll('#colors button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.color === tool.color);
    });
    $('colors').hidden = tool.type === 'eraser' || tool.type === 'move';
    var box = $('sizes');
    box.textContent = '';
    sizes.forEach(function (size, i) {
      var b = el('button', 'esp');
      b.setAttribute('aria-label', 'Espessura ' + ['fina', 'média', 'grossa'][i]);
      b.setAttribute('aria-pressed', i === tool.sizeIndex[tool.type]);
      var dot = el('span');
      dot.style.width = dot.style.height = (8 + i * 8) + 'px';
      b.appendChild(dot);
      b.onclick = function () { tool.sizeIndex[tool.type] = i; applyTool(); };
      box.appendChild(b);
    });
    if (canvas) {
      canvas.setTool({ type: tool.type, color: tool.color, size: sizes[tool.sizeIndex[tool.type]] || SIZES.pen[1] });
    }
  }

  /* ---------- adesivos e exportação ---------- */
  function toggleDrawer(show) {
    $('gaveta').hidden = !show;
    $('btn-stickers').setAttribute('aria-expanded', show);
  }

  function buildDrawer() {
    var groups = {};
    PD.stickers.list().forEach(function (s) { (groups[s.category] = groups[s.category] || []).push(s); });
    Object.keys(groups).forEach(function (cat) {
      var grid = el('div', 'grade');
      groups[cat].forEach(function (s) {
        var b = el('button');
        b.setAttribute('aria-label', s.name);
        b.appendChild(svgImg(PD.stickers.svg(s.id), ''));
        b.onclick = function () {
          if (!canvas) return;
          canvas.addSticker(s.id);
          tool.type = 'move';
          applyTool();
          toggleDrawer(false);
        };
        grid.appendChild(b);
      });
      $('adesivos').appendChild(el('h3', '', cat));
      $('adesivos').appendChild(grid);
    });
  }

  function exportPNG() {
    if (!canvas) return;
    var name = (notebook.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'pagina') +
      ' - ' + (currentIndex() + 1) + '.png';
    canvas.exportPNG().then(function (blob) {
      var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
      // No iPad o compartilhamento é o caminho para salvar em Fotos.
      if (file && navigator.canShare && navigator.maxTouchPoints > 0 && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file] }).catch(function (err) {
          if (err.name !== 'AbortError') download(blob, name);
        });
      }
      download(blob, name);
    }).catch(fail);
  }

  function download(blob, name) {
    var a = el('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    toast('Imagem salva.');
  }

  /* ---------- novo caderno ---------- */
  function fillTemplates(select) {
    var labels = { planner: 'Planner e agenda', papel: 'Papéis' };
    var list = PD.templates.list();
    Object.keys(labels).forEach(function (g) {
      var og = el('optgroup');
      og.label = labels[g];
      list.filter(function (t) { return t.group === g; }).forEach(function (t) {
        og.appendChild(new Option(t.name, t.id));
      });
      select.appendChild(og);
    });
  }

  function selectCover(id) {
    newCoverId = id;
    document.querySelectorAll('#capas button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.cover === id);
    });
  }

  // A prévia das capas mostra o nome enquanto ele é digitado.
  function previewCovers() {
    var title = $('new-title').value.trim();
    document.querySelectorAll('#capas button').forEach(function (b) {
      b.firstChild.src = svgImg(PD.covers.svg(b.dataset.cover, title), '').src;
    });
  }

  function openModal() {
    $('form-new').reset();
    previewCovers();
    selectCover(PD.covers.list()[0].id);
    $('modal').hidden = false;
  }

  function closeModal() { $('modal').hidden = true; }

  function createNotebook(e) {
    e.preventDefault();
    if ($('modal').hidden) return;
    var nb = {
      id: uid(), title: $('new-title').value.trim() || 'Meu caderno',
      coverId: newCoverId, pageIds: [], createdAt: Date.now()
    };
    var p = newPage(nb.id, $('new-template').value);
    nb.pageIds.push(p.id);
    closeModal();
    run(function () {
      return PD.store.saveNotebookAndPages(nb, [p]).then(function () { location.hash = 'n=' + nb.id; });
    });
  }

  /* ---------- início ---------- */
  function init() {
    fillTemplates($('template'));
    fillTemplates($('new-template'));
    PD.covers.list().forEach(function (c) {
      var b = el('button');
      b.dataset.cover = c.id;
      b.setAttribute('aria-label', c.name);
      b.appendChild(svgImg(PD.covers.svg(c.id, ''), ''));
      b.onclick = function () { selectCover(c.id); };
      $('capas').appendChild(b);
    });
    COLORS.forEach(function (c) {
      var b = el('button', 'cor');
      b.dataset.color = c[1];
      b.setAttribute('aria-label', c[0]);
      var dot = el('span');
      dot.style.background = c[1];
      b.appendChild(dot);
      b.onclick = function () { tool.color = c[1]; applyTool(); };
      $('colors').appendChild(b);
    });
    buildDrawer();

    $('new-title').oninput = previewCovers;
    document.addEventListener('click', function (e) { if (!e.target.closest('#estante li')) closeMenus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenus(); });
    $('btn-new').onclick = openModal;
    $('btn-cancel').onclick = closeModal;
    $('form-new').onsubmit = createNotebook;
    $('btn-back').onclick = function () { location.hash = ''; };
    $('title').onclick = function () {
      if (!notebook) return;
      var t = (prompt('Nome do caderno', notebook.title) || '').trim().slice(0, 60);
      if (!t) return;
      notebook.title = t;
      $('title').textContent = t;
      run(function () { return PD.store.saveNotebook(notebook); });
    };
    $('tools').onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      tool.type = b.dataset.tool;
      applyTool();
    };
    $('btn-undo').onclick = function () { if (canvas) canvas.undo(); };
    $('btn-redo').onclick = function () { if (canvas) canvas.redo(); };
    $('btn-stickers').onclick = function () { toggleDrawer($('gaveta').hidden); };
    $('btn-close-stickers').onclick = function () { toggleDrawer(false); };
    $('btn-export').onclick = exportPNG;
    $('btn-prev').onclick = function () { run(function () { if (page) return goTo(currentIndex() - 1); }); };
    $('btn-next').onclick = function () { run(function () { if (page) return goTo(currentIndex() + 1); }); };
    $('btn-add').onclick = function () { run(addPage); };
    $('btn-del-page').onclick = function () {
      if (confirm('Excluir esta página? Não dá para desfazer.')) run(deletePage);
    };
    $('template').onchange = function () {
      var id = this.value;
      run(function () {
        if (page) return updatePage({ template: id, date: isPlanner(id) ? (page.date || iso(new Date())) : null });
      });
    };
    $('date').onchange = function () {
      var v = this.value;
      if (v) run(function () { return updatePage({ date: v }); });
    };

    if (window.ResizeObserver) new ResizeObserver(fitSheet).observe($('mesa'));
    else window.addEventListener('resize', fitSheet);
    window.addEventListener('hashchange', route);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });

    PD.store.isPersistent().then(function (ok) {
      if (ok) {
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      } else {
        $('aviso').textContent = 'Este navegador não permite salvar no aparelho: o que você criar some ao fechar.';
        $('aviso').hidden = false;
      }
    });
    route();

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function (err) { console.warn(err); });
    }
  }

  init();
})();
