/* PD.store: persistência local em IndexedDB. Se o IndexedDB não abrir, guarda só em memória. */
(function () {
  'use strict';
  var PD = window.PD = window.PD || {};
  var DB_NAME = 'papelaria-digital';
  var mem = { notebooks: new Map(), pages: new Map() };
  var opening = null;

  function open() {
    if (!opening) {
      opening = new Promise(function (resolve) {
        try {
          var req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = function () {
            req.result.createObjectStore('notebooks', { keyPath: 'id' });
            req.result.createObjectStore('pages', { keyPath: 'id' }).createIndex('notebookId', 'notebookId');
          };
          req.onsuccess = function () {
            var db = req.result;
            db.onversionchange = function () { db.close(); opening = null; };
            resolve(db);
          };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    }
    return opening;
  }

  // Executa fn dentro de uma transação e resolve quando ela for concluída.
  function tx(names, mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(names, mode);
        var req = fn(t);
        t.oncomplete = function () { resolve(req ? req.result : undefined); };
        t.onerror = t.onabort = function () { reject(t.error || new Error('Falha ao acessar o armazenamento')); };
        // confirma já: sem isso, o que é salvo ao recarregar ou fechar pode se perder
        if (t.commit) t.commit();
      });
    });
  }

  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  function get(name, id) {
    return open().then(function (db) {
      if (!db) return copy(mem[name].get(id));
      return tx([name], 'readonly', function (t) { return t.objectStore(name).get(id); });
    });
  }

  function put(name, value) {
    return open().then(function (db) {
      if (!db) { mem[name].set(value.id, copy(value)); return; }
      return tx([name], 'readwrite', function (t) { t.objectStore(name).put(value); });
    });
  }

  PD.store = {
    isPersistent: function () { return open().then(function (db) { return !!db; }); },
    listNotebooks: function () {
      return open().then(function (db) {
        if (!db) return Array.from(mem.notebooks.values()).map(copy);
        return tx(['notebooks'], 'readonly', function (t) { return t.objectStore('notebooks').getAll(); });
      }).then(function (list) {
        return list.sort(function (a, b) { return b.createdAt - a.createdAt; });
      });
    },
    getNotebook: function (id) { return get('notebooks', id); },
    saveNotebook: function (nb) { return put('notebooks', nb); },
    getPage: function (id) { return get('pages', id); },
    savePage: function (page) { return put('pages', page); },
    // Grava caderno e páginas juntos, para nunca sobrar referência quebrada.
    saveNotebookAndPages: function (nb, pages, removedPageIds) {
      removedPageIds = removedPageIds || [];
      return open().then(function (db) {
        if (!db) {
          mem.notebooks.set(nb.id, copy(nb));
          pages.forEach(function (p) { mem.pages.set(p.id, copy(p)); });
          removedPageIds.forEach(function (id) { mem.pages.delete(id); });
          return;
        }
        return tx(['notebooks', 'pages'], 'readwrite', function (t) {
          t.objectStore('notebooks').put(nb);
          pages.forEach(function (p) { t.objectStore('pages').put(p); });
          removedPageIds.forEach(function (id) { t.objectStore('pages').delete(id); });
        });
      });
    },
    deleteNotebook: function (nb) {
      return open().then(function (db) {
        if (!db) {
          mem.notebooks.delete(nb.id);
          nb.pageIds.forEach(function (id) { mem.pages.delete(id); });
          return;
        }
        return tx(['notebooks', 'pages'], 'readwrite', function (t) {
          t.objectStore('notebooks').delete(nb.id);
          nb.pageIds.forEach(function (id) { t.objectStore('pages').delete(id); });
        });
      });
    }
  };
})();
