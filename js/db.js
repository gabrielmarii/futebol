'use strict';
/* Armazenamento permanente (IndexedDB): camisas, desejos, fotos e rascunhos */
MM.db = (() => {
  const NOME = 'meu-manto', VERSAO = 1;
  let _db = null;
  const cache = {camisas: [], desejos: [], fotos: new Map()}; // fotos: id -> {id, full, thumb}

  const abrir = () => new Promise((resolve, reject) => {
    const rq = indexedDB.open(NOME, VERSAO);
    rq.onupgradeneeded = () => {
      const d = rq.result;
      ['camisas', 'desejos', 'fotos', 'meta'].forEach(s => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, {keyPath: 'id'}); });
    };
    rq.onsuccess = () => { _db = rq.result; resolve(); };
    rq.onerror = () => reject(rq.error);
  });
  const tx = (store, modo, fn) => new Promise((resolve, reject) => {
    const t = _db.transaction(store, modo), s = Array.isArray(store) ? null : t.objectStore(store);
    let out; try { out = fn(s, t); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(out); t.onerror = () => reject(t.error); t.onabort = () => reject(t.error);
  });
  const todos = store => new Promise((res, rej) => { const r = _db.transaction(store).objectStore(store).getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  async function iniciar() {
    await abrir();
    cache.camisas = await todos('camisas');
    cache.desejos = await todos('desejos');
    (await todos('fotos')).forEach(f => cache.fotos.set(f.id, f));
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  }

  const put = (store, obj) => tx(store, 'readwrite', s => s.put(obj));
  const del = (store, id) => tx(store, 'readwrite', s => s.delete(id));

  async function salvarFoto(dataUrl) {
    const id = 'f' + MM.uid();
    const f = {id, full: dataUrl, thumb: await MM.miniatura(dataUrl)};
    await put('fotos', f); cache.fotos.set(id, f); return id;
  }
  async function removerFoto(id) { if (!id) return; await del('fotos', id); cache.fotos.delete(id); }
  const foto = (id, tipo = 'thumb') => { const f = id && cache.fotos.get(id); return f ? f[tipo] : null; };

  async function salvarCamisa(c) {
    c.atualizadoEm = new Date().toISOString(); if (!c.criadoEm) c.criadoEm = c.atualizadoEm;
    await put('camisas', c);
    const i = cache.camisas.findIndex(x => x.id === c.id);
    if (i >= 0) cache.camisas[i] = c; else cache.camisas.push(c);
    return c;
  }
  async function excluirCamisa(id) {
    const c = cache.camisas.find(x => x.id === id); if (!c) return;
    await removerFoto(c.fotoFrente); await removerFoto(c.fotoCostas);
    await del('camisas', id); cache.camisas = cache.camisas.filter(x => x.id !== id);
  }
  async function duplicarCamisa(id) {
    const o = cache.camisas.find(x => x.id === id); if (!o) return null;
    const n = {...o, id: 'c' + MM.uid(), criadoEm: null, fotoFrente: null, fotoCostas: null};
    const copiar = async fid => fid ? salvarFoto(cache.fotos.get(fid).full) : null;
    n.fotoFrente = await copiar(o.fotoFrente); n.fotoCostas = await copiar(o.fotoCostas);
    return salvarCamisa(n);
  }
  async function salvarDesejo(d) {
    d.atualizadoEm = new Date().toISOString(); if (!d.criadoEm) d.criadoEm = d.atualizadoEm;
    await put('desejos', d);
    const i = cache.desejos.findIndex(x => x.id === d.id);
    if (i >= 0) cache.desejos[i] = d; else cache.desejos.push(d);
    return d;
  }
  async function excluirDesejo(id) {
    const d = cache.desejos.find(x => x.id === id); if (!d) return;
    await removerFoto(d.foto); await del('desejos', id); cache.desejos = cache.desejos.filter(x => x.id !== id);
  }

  /* Rascunhos (salvamento automático dos formulários) */
  const salvarRascunho = (chave, dados) => put('meta', {id: 'rascunho:' + chave, dados, em: new Date().toISOString()});
  const lerRascunho = chave => new Promise(res => { const r = _db.transaction('meta').objectStore('meta').get('rascunho:' + chave); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); });
  const limparRascunho = chave => del('meta', 'rascunho:' + chave);

  /* Backup e restauração */
  function exportarBackup() {
    return {
      app: 'Meu Manto', versao: 1, geradoEm: new Date().toISOString(),
      camisas: cache.camisas, desejos: cache.desejos, fotos: [...cache.fotos.values()].map(f => ({id: f.id, full: f.full})),
    };
  }
  async function restaurarBackup(obj, modo = 'substituir') {
    if (!obj || obj.app !== 'Meu Manto' || !Array.isArray(obj.camisas)) throw new Error('Arquivo de backup inválido.');
    if (modo === 'substituir') {
      await tx(['camisas', 'desejos', 'fotos'], 'readwrite', (_, t) => ['camisas', 'desejos', 'fotos'].forEach(n => t.objectStore(n).clear()));
      cache.camisas = []; cache.desejos = []; cache.fotos = new Map();
    }
    const fotos = obj.fotos || [];
    for (const f of fotos) {
      if (cache.fotos.has(f.id)) continue;
      const reg = {id: f.id, full: f.full, thumb: await MM.miniatura(f.full)};
      await put('fotos', reg); cache.fotos.set(f.id, reg);
    }
    for (const c of obj.camisas) { if (modo === 'mesclar' && cache.camisas.some(x => x.id === c.id)) continue; await salvarCamisa(c); }
    for (const d of (obj.desejos || [])) { if (modo === 'mesclar' && cache.desejos.some(x => x.id === d.id)) continue; await salvarDesejo(d); }
  }
  async function apagarTudo() {
    await tx(['camisas', 'desejos', 'fotos', 'meta'], 'readwrite', (_, t) => ['camisas', 'desejos', 'fotos', 'meta'].forEach(n => t.objectStore(n).clear()));
    cache.camisas = []; cache.desejos = []; cache.fotos = new Map();
  }

  return {cache, iniciar, salvarFoto, removerFoto, foto, salvarCamisa, excluirCamisa, duplicarCamisa, salvarDesejo, excluirDesejo,
    salvarRascunho, lerRascunho, limparRascunho, exportarBackup, restaurarBackup, apagarTudo};
})();
