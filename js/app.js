'use strict';
/* Meu Manto — aplicação principal */
(() => {
const {esc, brl, num, icons} = MM;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cache = () => MM.db.cache;

/* ============ Estatísticas ============ */
const qtd = c => Math.max(1, Number(c.qtd) || 1);
MM.resumo = lista => ({
  total: lista.reduce((s, c) => s + qtd(c), 0),
  modelos: lista.length,
  clubes: new Set(lista.filter(c => c.tipo !== 'selecao').map(c => MM.norm(c.clube))).size,
  selecoes: new Set(lista.filter(c => c.tipo === 'selecao').map(c => MM.norm(c.clube))).size,
  investido: lista.reduce((s, c) => s + (Number(c.preco) || 0) * qtd(c), 0),
  estimado: lista.reduce((s, c) => s + (Number(c.valor) || 0) * qtd(c), 0),
});
const agrupar = (lista, chave, peso = qtd, rot = x => x) => {
  const m = new Map();
  lista.forEach(c => { const k = chave(c); if (!k) return; const key = MM.norm(k); const e = m.get(key) || {rotulo: rot(k), valor: 0}; e.valor += peso(c); m.set(key, e); });
  return [...m.values()].sort((a, b) => b.valor - a.valor || MM.cmp(a.rotulo, b.rotulo));
};
const mesDe = c => String(c.data || c.criadoEm || '').slice(0, 7);
const mesAtual = () => MM.hoje().slice(0, 7);
const somaMeses = (ym, n) => { let [y, m] = ym.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return `${y}-${String(m).padStart(2, '0')}`; };

/* ============ UI básica ============ */
function toast(msg, tipo = 'ok') {
  const t = document.createElement('div'); t.className = 'toast ' + tipo; t.innerHTML = `${tipo === 'erro' ? icons.fechar : icons.check}<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('sai'), 3200); setTimeout(() => t.remove(), 3700);
}
let modalAtual = null;
function abrirModal({titulo, corpo, largo = false, classe = '', aoFechar}) {
  fecharModal();
  const ov = $('#overlay'); ov.innerHTML = `<div class="modal-bg" data-act="fechar-modal"></div><section class="modal ${largo ? 'largo' : ''} ${classe}" role="dialog" aria-modal="true" aria-label="${esc(titulo || 'Janela')}">
    ${titulo ? `<header class="modal-h"><h2>${esc(titulo)}</h2><button class="btn-icon" data-act="fechar-modal" aria-label="Fechar">${icons.fechar}</button></header>` : ''}<div class="modal-b">${corpo}</div></section>`;
  ov.classList.add('on'); document.body.classList.add('sem-rolagem'); modalAtual = {aoFechar};
  const f = $('input,select,textarea,button.primario', ov); if (f && !matchMedia('(pointer:coarse)').matches) f.focus();
  return $('.modal', ov);
}
function fecharModal() {
  const ov = $('#overlay'); if (!ov.classList.contains('on')) return;
  ov.classList.remove('on'); ov.innerHTML = ''; document.body.classList.remove('sem-rolagem');
  const m = modalAtual; modalAtual = null; if (m && m.aoFechar) m.aoFechar();
}
function confirmar({titulo, texto, ok = 'Confirmar', perigo = false, extra}) {
  return new Promise(res => {
    let resolvido = false; const fim = v => { if (!resolvido) { resolvido = true; res(v); } };
    const m = abrirModal({titulo, classe: 'pequeno', corpo: `<p class="modal-txt">${texto}</p><div class="modal-acoes">
      <button class="btn ghost" data-act="fechar-modal">Cancelar</button>${extra ? `<button class="btn" data-acao-extra>${esc(extra)}</button>` : ''}<button class="btn ${perigo ? 'perigo' : 'primario'}" data-ok>${esc(ok)}</button></div>`, aoFechar: () => fim(false)});
    $('[data-ok]', m).onclick = () => { fim(true); fecharModal(); };
    const ex = $('[data-acao-extra]', m); if (ex) ex.onclick = () => { fim('extra'); fecharModal(); };
  });
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

const acoes = {};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const f = acoes[t.dataset.act]; if (f) { e.preventDefault(); f(t, e); }
});
acoes['fechar-modal'] = () => fecharModal();

/* ============ Tema ============ */
function aplicarTema(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem('mm-tema', t); } catch (e) {} const m = $('meta[name=theme-color]'); if (m) m.content = t === 'dark' ? '#0b1f17' : '#f4f7f3'; renderCrome(); }
acoes.tema = () => aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

/* ============ Navegação ============ */
const NAV = [['painel', 'Painel', 'painel'], ['colecao', 'Minha coleção', 'colecao'], ['desejos', 'Lista de desejos', 'desejos'], ['estatisticas', 'Estatísticas', 'stats'], ['dados', 'Backup e exportação', 'dados']];
function rotaAtual() { const p = (location.hash.replace(/^#\/?/, '') || 'painel').split('?')[0].split('/'); return {nome: p[0] || 'painel', id: p[1] ? decodeURIComponent(p[1]) : null}; }
function renderCrome() {
  const r = rotaAtual().nome, escuro = document.documentElement.dataset.theme === 'dark';
  const ativo = n => (n === r || (n === 'colecao' && ['camisa', 'editar'].includes(r))) ? 'ativo' : '';
  $('#sidebar').innerHTML = `<a class="marca" href="#/painel"><img src="icons/icon.svg" alt="" width="38" height="38"><span>Meu <b>Manto</b></span></a>
    <a class="btn primario grande" href="#/nova">${icons.mais}<span>Nova camisa</span></a>
    <nav class="nav">${NAV.map(([n, l, i]) => `<a href="#/${n}" class="${ativo(n)}">${icons[i]}<span>${l}</span></a>`).join('')}</nav>
    <div class="side-rodape"><button class="nav-btn" data-act="tema">${escuro ? icons.sol : icons.lua}<span>Tema ${escuro ? 'claro' : 'escuro'}</span></button>
    <small class="muted">${num(cache().camisas.length)} modelos · dados salvos neste aparelho</small></div>`;
  $('#topbar').innerHTML = `<a class="marca mini" href="#/painel"><img src="icons/icon.svg" alt="" width="30" height="30"><span>Meu <b>Manto</b></span></a>
    <div class="top-acoes"><a class="btn-icon" href="#/dados" aria-label="Backup e exportação">${icons.dados}</a><button class="btn-icon" data-act="tema" aria-label="Alternar tema">${escuro ? icons.sol : icons.lua}</button></div>`;
  $('#tabbar').innerHTML = `<a href="#/painel" class="${ativo('painel')}">${icons.painel}<span>Painel</span></a><a href="#/colecao" class="${ativo('colecao')}">${icons.colecao}<span>Coleção</span></a>
    <a href="#/nova" class="fab" aria-label="Nova camisa">${icons.mais}</a><a href="#/desejos" class="${ativo('desejos')}">${icons.desejos}<span>Desejos</span></a><a href="#/estatisticas" class="${ativo('estatisticas')}">${icons.stats}<span>Números</span></a>`;
}
const rotas = {};
async function rotear() {
  const r = rotaAtual(); fecharModal(); renderCrome();
  const v = $('#view'); const fn = rotas[r.nome] || rotas.painel;
  v.classList.remove('entra'); void v.offsetWidth; v.classList.add('entra');
  try { await fn(v, r.id); } catch (e) { console.error(e); v.innerHTML = `<div class="vazio"><h2>Algo deu errado</h2><p>${esc(e.message)}</p><a class="btn" href="#/painel">Voltar ao painel</a></div>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', rotear);

/* ============ Componentes ============ */
const cabecalho = (titulo, sub, acoesHtml = '') => `<div class="pagina-h"><div><h1>${titulo}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div><div class="pagina-acoes">${acoesHtml}</div></div>`;
const fotoHtml = (c, lado = 'fotoFrente', tipo = 'thumb') => { const src = MM.db.foto(c[lado], tipo); return src ? `<img src="${src}" alt="${esc(c.clube)} ${esc(c.temporada || '')}" loading="lazy">` : MM.shirtSvg(c.clube); };
function cartaoCamisa(c) {
  const costas = MM.db.foto(c.fotoCostas);
  return `<a class="card-camisa" href="#/camisa/${c.id}"><div class="cc-foto">${fotoHtml(c)}${costas ? `<img class="cc-costas" src="${costas}" alt="" loading="lazy">` : ''}
    <span class="chip ouro">${esc(c.temporada || 's/ temp.')}</span>${qtd(c) > 1 ? `<span class="chip qtd">×${qtd(c)}</span>` : ''}</div>
    <div class="cc-info"><h3>${esc(c.clube)}</h3><p>${esc(MM.MODELOS[c.modelo] || '')}${c.marca ? ' · ' + esc(c.marca) : ''}${c.tamanho ? ' · ' + esc(c.tamanho) : ''}</p>
    <div class="cc-preco"><span>${brl(c.valor)}</span>${c.versao ? `<small>${esc(MM.VERSOES[c.versao])}</small>` : ''}</div></div></a>`;
}
const vazioHtml = (titulo, texto, botoes) => `<div class="vazio">${MM.shirtSvg('Meu Manto')}<h2>${titulo}</h2><p>${texto}</p><div class="vazio-acoes">${botoes}</div></div>`;
const kpi = (icone, rotulo, valor, sub = '', cls = '') => `<div class="kpi ${cls}"><div class="kpi-i">${icons[icone]}</div><div><span class="kpi-l">${rotulo}</span><strong class="kpi-v">${valor}</strong>${sub ? `<small>${sub}</small>` : ''}</div></div>`;

/* ============ Painel ============ */
let abaPainel = 'pais';
rotas.painel = v => {
  const lista = cache().camisas;
  if (!lista.length) { v.innerHTML = `<section class="hero hero-vazio"><div><p class="eyebrow">Bem-vindo ao</p><h1>Meu Manto</h1><p class="lead">O museu da sua coleção de camisas de futebol, no bolso. Cadastre fotos, acompanhe valores e nunca mais perca a conta do que você tem.</p></div></section>
    ${vazioHtml('Sua coleção começa aqui', 'Cadastre a primeira camisa ou carregue alguns exemplos para conhecer o aplicativo.', `<a class="btn primario grande" href="#/nova">${icons.mais}<span>Cadastrar primeira camisa</span></a><button class="btn" data-act="demo">Carregar exemplos</button><button class="btn ghost" data-act="ir-restaurar">Restaurar um backup</button>`)}`; return; }
  const r = MM.resumo(lista), ganho = r.estimado - r.investido, pct = r.investido ? ganho / r.investido * 100 : 0;
  const recentes = [...lista].sort((a, b) => String(b.criadoEm).localeCompare(String(a.criadoEm))).slice(0, 8);
  const destaque = [...lista].sort((a, b) => (b.valor || 0) - (a.valor || 0))[0];
  v.innerHTML = `<section class="hero"><div class="hero-t"><p class="eyebrow">Sua coleção</p><h1>${num(r.total)} <span>${r.total === 1 ? 'camisa' : 'camisas'}</span></h1>
      <p class="lead">${r.modelos} ${r.modelos === 1 ? 'modelo' : 'modelos'} de ${r.clubes} ${r.clubes === 1 ? 'clube' : 'clubes'} e ${r.selecoes} ${r.selecoes === 1 ? 'seleção' : 'seleções'}.</p>
      <div class="hero-bt"><a class="btn primario" href="#/nova">${icons.mais}<span>Nova camisa</span></a><a class="btn glass" href="#/colecao">Ver coleção ${icons.seta}</a></div></div>
      ${destaque ? `<a class="hero-card" href="#/camisa/${destaque.id}"><div class="hc-foto">${fotoHtml(destaque)}</div><div><small>Maior valor estimado</small><strong>${esc(destaque.clube)}</strong><span>${esc(destaque.temporada || '')} · ${brl(destaque.valor)}</span></div></a>` : ''}</section>
    <section class="kpis">${kpi('colecao', 'Total de camisas', num(r.total), `${r.modelos} modelos`)}${kpi('escudo', 'Clubes', num(r.clubes), 'distintos')}${kpi('globo', 'Seleções', num(r.selecoes), 'distintas')}
      ${kpi('cifrao', 'Valor investido', brl(r.investido), `média ${brl(r.investido / r.total)} por camisa`)}${kpi('troféu', 'Valor estimado', brl(r.estimado), `<span class="${ganho >= 0 ? 'pos' : 'neg'}">${ganho >= 0 ? '▲' : '▼'} ${brl(Math.abs(ganho))} (${pct.toFixed(0)}%)</span>`, 'destaque')}</section>
    <section class="secao"><div class="secao-h"><h2>Últimas adicionadas</h2><a href="#/colecao" class="link">Ver tudo ${icons.seta}</a></div><div class="faixa">${recentes.map(cartaoCamisa).join('')}</div></section>
    <section class="card"><div class="secao-h"><h2>Estatísticas rápidas</h2><a href="#/estatisticas" class="link">Mais números ${icons.seta}</a></div>
      <div class="abas" role="tablist">${[['pais', 'Países'], ['clube', 'Clubes'], ['temporada', 'Temporadas'], ['marca', 'Marcas']].map(([k, l]) => `<button role="tab" class="${abaPainel === k ? 'on' : ''}" data-act="aba-painel" data-k="${k}">${l}</button>`).join('')}</div>
      <div id="aba-conteudo">${abaConteudo(lista)}</div></section>`;
};
const abaConteudo = lista => {
  const chaves = {pais: c => c.pais, clube: c => c.clube, temporada: c => c.temporada, marca: c => c.marca};
  return MM.charts.barras(agrupar(lista, chaves[abaPainel]).slice(0, 6), {vazio: 'Preencha este campo nas camisas para ver o ranking.'});
};
acoes['aba-painel'] = t => { abaPainel = t.dataset.k; $$('.abas button').forEach(b => b.classList.toggle('on', b === t)); $('#aba-conteudo').innerHTML = abaConteudo(cache().camisas); };

/* ============ Minha coleção ============ */
const F0 = {q: '', tipo: '', pais: '', clube: '', temporada: '', marca: '', modelo: '', versao: '', estado: '', tamanho: '', pmin: '', pmax: '', ord: 'adquirida-desc', vista: 'grade'};
let filtros = (() => { try { return {...F0, ...JSON.parse(sessionStorage.getItem('mm-filtros') || '{}')}; } catch (e) { return {...F0}; } })();
let filtrosAbertos = false;
const opcoes = (lista, f) => [...new Set(lista.map(f).filter(Boolean))].sort(MM.cmp);
function aplicarFiltros(lista) {
  const f = filtros, q = MM.norm(f.q);
  let r = lista.filter(c => {
    if (q && !MM.norm([c.clube, c.pais, c.temporada, c.marca, c.fabricante, c.jogador, c.numero, c.obs, MM.MODELOS[c.modelo]].join(' ')).includes(q)) return false;
    if (f.tipo && c.tipo !== f.tipo) return false; if (f.pais && c.pais !== f.pais) return false; if (f.clube && c.clube !== f.clube) return false;
    if (f.temporada && c.temporada !== f.temporada) return false; if (f.marca && c.marca !== f.marca) return false; if (f.modelo && c.modelo !== f.modelo) return false;
    if (f.versao && c.versao !== f.versao) return false; if (f.estado && c.estado !== f.estado) return false; if (f.tamanho && c.tamanho !== f.tamanho) return false;
    if (f.pmin !== '' && (Number(c.preco) || 0) < Number(f.pmin)) return false; if (f.pmax !== '' && (Number(c.preco) || 0) > Number(f.pmax)) return false;
    return true;
  });
  const [campo, dir] = f.ord.split('-'), s = dir === 'asc' ? 1 : -1;
  const chaves = {adquirida: c => c.data || c.criadoEm || '', preco: c => Number(c.preco) || 0, valor: c => Number(c.valor) || 0, clube: c => c.clube, temporada: c => c.temporada || '', cadastro: c => c.criadoEm || ''};
  const k = chaves[campo];
  r.sort((a, b) => { const x = k(a), y = k(b); return (typeof x === 'number' ? x - y : MM.cmp(x, y)) * s || MM.cmp(a.clube, b.clube); });
  return r;
}
const nFiltros = () => Object.keys(F0).filter(k => !['q', 'ord', 'vista'].includes(k) && filtros[k] !== '').length;
const salvarFiltros = () => { try { sessionStorage.setItem('mm-filtros', JSON.stringify(filtros)); } catch (e) {} };
const sel = (id, rotulo, ops, atual) => `<label class="campo"><span>${rotulo}</span><select data-filtro="${id}"><option value="">Todos</option>${ops.map(([v, l]) => `<option value="${esc(v)}" ${v === atual ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
rotas.colecao = v => {
  const lista = cache().camisas;
  if (!lista.length) { v.innerHTML = cabecalho('Minha coleção', '') + vazioHtml('Nenhuma camisa ainda', 'Cadastre sua primeira camisa para ver a galeria.', `<a class="btn primario grande" href="#/nova">${icons.mais}<span>Cadastrar camisa</span></a>`); return; }
  const o = f => opcoes(lista, f).map(x => [x, x]), od = obj => Object.entries(obj);
  v.innerHTML = cabecalho('Minha coleção', '<span id="contagem"></span>', `<a class="btn primario" href="#/nova">${icons.mais}<span>Nova camisa</span></a>`) + `
    <div class="barra-busca"><label class="busca">${icons.busca}<input type="search" id="q" placeholder="Buscar clube, jogador, marca, temporada…" value="${esc(filtros.q)}" autocomplete="off"></label>
      <label class="campo ord"><span class="sr">Ordenar</span><select data-filtro="ord">${[['adquirida-desc', 'Mais recentes (aquisição)'], ['adquirida-asc', 'Mais antigas (aquisição)'], ['cadastro-desc', 'Últimas cadastradas'], ['preco-desc', 'Maior preço pago'], ['preco-asc', 'Menor preço pago'], ['valor-desc', 'Maior valor estimado'], ['clube-asc', 'Clube (A–Z)'], ['clube-desc', 'Clube (Z–A)'], ['temporada-desc', 'Temporada (recente)'], ['temporada-asc', 'Temporada (antiga)']].map(([k, l]) => `<option value="${k}" ${filtros.ord === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="btn ${nFiltros() ? 'primario' : ''}" data-act="toggle-filtros">${icons.filtro}<span>Filtros${nFiltros() ? ` (${nFiltros()})` : ''}</span></button>
      <div class="vista"><button class="btn-icon ${filtros.vista === 'grade' ? 'on' : ''}" data-act="vista" data-v="grade" aria-label="Galeria">${icons.grade}</button><button class="btn-icon ${filtros.vista === 'lista' ? 'on' : ''}" data-act="vista" data-v="lista" aria-label="Lista">${icons.lista}</button></div></div>
    <div class="filtros card ${filtrosAbertos ? 'aberto' : ''}" id="painel-filtros"><div class="filtros-grid">
      ${sel('tipo', 'Tipo', od(MM.TIPOS), filtros.tipo)}${sel('pais', 'País', o(c => c.pais), filtros.pais)}${sel('clube', 'Clube / Seleção', o(c => c.clube), filtros.clube)}${sel('temporada', 'Temporada', opcoes(lista, c => c.temporada).reverse().map(x => [x, x]), filtros.temporada)}
      ${sel('marca', 'Marca', o(c => c.marca), filtros.marca)}${sel('modelo', 'Modelo', od(MM.MODELOS), filtros.modelo)}${sel('versao', 'Versão', od(MM.VERSOES), filtros.versao)}${sel('estado', 'Conservação', od(MM.ESTADOS), filtros.estado)}${sel('tamanho', 'Tamanho', o(c => c.tamanho), filtros.tamanho)}
      <label class="campo"><span>Preço de compra (mín.)</span><input type="number" min="0" step="0.01" data-filtro="pmin" value="${esc(filtros.pmin)}" placeholder="R$ 0"></label><label class="campo"><span>Preço de compra (máx.)</span><input type="number" min="0" step="0.01" data-filtro="pmax" value="${esc(filtros.pmax)}" placeholder="sem limite"></label>
      </div><div class="filtros-rodape"><button class="btn ghost" data-act="limpar-filtros">Limpar filtros</button></div></div>
    <div id="resultado"></div>`;
  $('#q').addEventListener('input', MM.debounce(e => { filtros.q = e.target.value; salvarFiltros(); desenharResultado(); }, 160));
  $$('[data-filtro]', v).forEach(el => el.addEventListener('input', () => { filtros[el.dataset.filtro] = el.value; salvarFiltros(); desenharResultado(); atualizarContagemFiltros(); }));
  desenharResultado();
};
function atualizarContagemFiltros() { const b = $('[data-act=toggle-filtros]'); if (b) { const n = nFiltros(); b.classList.toggle('primario', !!n); $('span', b).textContent = 'Filtros' + (n ? ` (${n})` : ''); } }
function desenharResultado() {
  const lista = aplicarFiltros(cache().camisas), box = $('#resultado'); if (!box) return;
  const r = MM.resumo(lista);
  $('#contagem').textContent = `${num(lista.length)} de ${num(cache().camisas.length)} modelos · ${num(r.total)} camisas · valor estimado ${brl(r.estimado)}`;
  if (!lista.length) { box.innerHTML = `<div class="vazio pequeno"><h2>Nada encontrado</h2><p>Nenhuma camisa corresponde à busca e aos filtros atuais.</p><button class="btn" data-act="limpar-filtros">Limpar filtros</button></div>`; return; }
  box.innerHTML = filtros.vista === 'grade' ? `<div class="galeria">${lista.map(cartaoCamisa).join('')}</div>`
    : `<div class="tabela-wrap card"><table class="tabela"><thead><tr><th></th><th>Clube / Seleção</th><th>Temporada</th><th>Modelo</th><th>Marca</th><th>Tam.</th><th class="dir">Compra</th><th class="dir">Estimado</th></tr></thead><tbody>${lista.map(c => `<tr data-href="#/camisa/${c.id}"><td class="t-foto">${fotoHtml(c)}</td><td><b>${esc(c.clube)}</b></td><td>${esc(c.temporada)}</td><td>${esc(MM.MODELOS[c.modelo] || '')}</td><td>${esc(c.marca)}</td><td>${esc(c.tamanho)}</td><td class="dir">${brl(c.preco)}</td><td class="dir">${brl(c.valor)}</td></tr>`).join('')}</tbody></table></div>`;
}
acoes['toggle-filtros'] = () => { filtrosAbertos = !filtrosAbertos; $('#painel-filtros').classList.toggle('aberto', filtrosAbertos); };
acoes.vista = t => { filtros.vista = t.dataset.v; salvarFiltros(); $$('.vista .btn-icon').forEach(b => b.classList.toggle('on', b === t)); desenharResultado(); };
acoes['limpar-filtros'] = () => { filtros = {...F0, ord: filtros.ord, vista: filtros.vista}; salvarFiltros(); rotear(); };
document.addEventListener('click', e => { const tr = e.target.closest('tr[data-href]'); if (tr) location.hash = tr.dataset.href; });

/* ============ Detalhe da camisa ============ */
rotas.camisa = (v, id) => {
  const c = cache().camisas.find(x => x.id === id);
  if (!c) { v.innerHTML = vazioHtml('Camisa não encontrada', 'Ela pode ter sido excluída.', '<a class="btn primario" href="#/colecao">Voltar à coleção</a>'); return; }
  const tem = {f: !!MM.db.foto(c.fotoFrente), b: !!MM.db.foto(c.fotoCostas)}, ganho = (c.valor || 0) - (c.preco || 0);
  const dado = (l, val) => val || val === 0 ? `<div class="dado"><dt>${l}</dt><dd>${val}</dd></div>` : '';
  v.innerHTML = `<a class="voltar" href="#/colecao">${icons.voltar}<span>Minha coleção</span></a>
    <div class="detalhe"><div class="det-fotos"><div class="det-principal" id="det-principal">${tem.f ? `<img src="${MM.db.foto(c.fotoFrente, 'full')}" alt="Frente" data-act="ampliar" data-k="fotoFrente">` : MM.shirtSvg(c.clube)}</div>
      ${tem.f && tem.b ? `<div class="det-mini"><button class="on" data-act="ver-lado" data-k="fotoFrente"><img src="${MM.db.foto(c.fotoFrente)}" alt="Frente"><span>Frente</span></button><button data-act="ver-lado" data-k="fotoCostas"><img src="${MM.db.foto(c.fotoCostas)}" alt="Costas"><span>Costas</span></button></div>` : (!tem.f && tem.b ? `<div class="det-mini"><button data-act="ver-lado" data-k="fotoCostas"><img src="${MM.db.foto(c.fotoCostas)}" alt="Costas"><span>Costas</span></button></div>` : '')}</div>
      <div class="det-info"><p class="eyebrow">${esc(MM.TIPOS[c.tipo] || '')}${c.pais ? ' · ' + esc(c.pais) : ''}</p><h1>${esc(c.clube)}</h1>
        <div class="chips"><span class="chip ouro">${esc(c.temporada || 'Sem temporada')}</span>${c.modelo ? `<span class="chip">${esc(MM.MODELOS[c.modelo])}</span>` : ''}${c.versao ? `<span class="chip">${esc(MM.VERSOES[c.versao])}</span>` : ''}${qtd(c) > 1 ? `<span class="chip qtd">${qtd(c)} unidades</span>` : ''}</div>
        <div class="det-valores"><div><small>Preço de compra</small><strong>${brl(c.preco)}</strong></div><div><small>Valor estimado</small><strong>${brl(c.valor)}</strong></div><div><small>Variação</small><strong class="${ganho >= 0 ? 'pos' : 'neg'}">${ganho >= 0 ? '+' : '−'}${brl(Math.abs(ganho))}</strong></div></div>
        <dl class="dados">${dado('Marca', esc(c.marca))}${dado('Fabricante', esc(c.fabricante))}${dado('Tamanho', esc(c.tamanho))}${dado('Jogador', c.jogador || c.numero ? esc((c.jogador || '') + (c.numero ? ' #' + c.numero : '')) : '')}${dado('Conservação', esc(MM.ESTADOS[c.estado] || ''))}${dado('Data de aquisição', c.data ? MM.dataBR(c.data) : '')}${dado('Quantidade', qtd(c))}${dado('Cadastrada em', MM.dataBR(c.criadoEm))}</dl>
        ${c.obs ? `<div class="obs"><small>Observações pessoais</small><p>${esc(c.obs).replace(/\n/g, '<br>')}</p></div>` : ''}
        <div class="det-acoes"><a class="btn primario" href="#/editar/${c.id}">${icons.editar}<span>Editar</span></a><button class="btn" data-act="duplicar" data-id="${c.id}">${icons.copiar}<span>Duplicar</span></button><button class="btn perigo-o" data-act="excluir" data-id="${c.id}">${icons.lixo}<span>Excluir</span></button></div></div></div>`;
};
acoes['ver-lado'] = t => {
  const id = rotaAtual().id, c = cache().camisas.find(x => x.id === id); $$('.det-mini button').forEach(b => b.classList.toggle('on', b === t));
  $('#det-principal').innerHTML = `<img src="${MM.db.foto(c[t.dataset.k], 'full')}" alt="" data-act="ampliar" data-k="${t.dataset.k}">`;
};
acoes.ampliar = t => abrirModal({titulo: '', classe: 'foto-grande', corpo: `<img src="${t.src}" alt="Foto ampliada"><button class="btn-icon fecha-foto" data-act="fechar-modal" aria-label="Fechar">${icons.fechar}</button>`});
acoes.duplicar = async t => { const n = await MM.db.duplicarCamisa(t.dataset.id); if (n) { toast('Camisa duplicada. Ajuste os dados da cópia.'); location.hash = '#/editar/' + n.id; } };
acoes.excluir = async t => {
  const c = cache().camisas.find(x => x.id === t.dataset.id); if (!c) return;
  if (await confirmar({titulo: 'Excluir camisa?', texto: `<b>${esc(c.clube)} ${esc(c.temporada || '')}</b> e suas fotos serão removidas permanentemente. Faça um backup antes se tiver dúvida.`, ok: 'Excluir', perigo: true})) { await MM.db.excluirCamisa(c.id); toast('Camisa excluída.'); location.hash = '#/colecao'; }
};

/* ============ Formulário de camisa ============ */
const MARCAS = ['Adidas', 'Nike', 'Puma', 'Umbro', 'Kappa', 'Topper', 'Penalty', 'Reebok', 'New Balance', 'Macron', 'Joma', 'Hummel', 'Lotto', 'Diadora', 'Under Armour', 'Mizuno', 'Le Coq Sportif', 'Olympikus'];
const campoTxt = (n, l, v, extra = '') => `<label class="campo"><span>${l}</span><input name="${n}" value="${esc(v ?? '')}" ${extra}></label>`;
const campoSel = (n, l, obj, v, vazio = 'Selecione…') => `<label class="campo"><span>${l}</span><select name="${n}"><option value="">${vazio}</option>${Object.entries(obj).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const dl = (id, arr) => `<datalist id="${id}">${arr.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
function slotFoto(chave, rotulo, dica) {
  return `<div class="slot" data-slot="${chave}"><div class="slot-prev" data-prev></div><div class="slot-t"><b>${rotulo}</b><small>${dica}</small></div>
    <div class="slot-b"><label class="btn">${icons.camera}<span data-rot>Escolher foto</span><input type="file" accept="image/*" hidden data-file="${chave}"></label><button type="button" class="btn ghost" data-act="rm-foto" data-k="${chave}" hidden data-rm>Remover</button></div></div>`;
}
let formEstado = null;
async function montarForm(v, {titulo, chave, inicial, aoSalvar, voltar, aviso}) {
  const lista = cache().camisas, d = cache().desejos;
  const rasc = await MM.db.lerRascunho(chave);
  let dados = {...inicial}, fotos = {fotoFrente: dados.fotoFrente || null, fotoCostas: dados.fotoCostas || null}, original = {fotoFrente: dados.fotoFrente || null, fotoCostas: dados.fotoCostas || null};
  let restaurado = false;
  if (rasc && rasc.dados) { dados = {...dados, ...rasc.dados.campos}; fotos = {...fotos, ...rasc.dados.fotos}; restaurado = true; }
  formEstado = {fotos, original};
  const val = k => dados[k] ?? '';
  v.innerHTML = `<a class="voltar" href="${voltar}">${icons.voltar}<span>Voltar</span></a>${cabecalho(titulo, aviso || '')}
    ${restaurado ? `<div class="aviso">Recuperamos o rascunho que você estava preenchendo. <button class="link" data-act="descartar-rascunho">Descartar rascunho</button></div>` : ''}
    <form id="form" class="form" autocomplete="off" novalidate>
      <section class="card"><h2 class="fh">Fotos</h2><div class="slots">${slotFoto('fotoFrente', 'Frente', 'Destaque do manto')}${slotFoto('fotoCostas', 'Costas', 'Nome e número')}</div></section>
      <section class="card"><h2 class="fh">Identificação</h2><div class="grid-form">
        ${campoSel('tipo', 'Tipo', MM.TIPOS, val('tipo') || 'clube', 'Selecione…').replace('<option value="">Selecione…</option>', '')}
        <label class="campo"><span>Clube ou seleção *</span><input name="clube" list="dl-clubes" value="${esc(val('clube'))}" required placeholder="Ex.: Flamengo, Brasil"></label>
        <label class="campo"><span>País</span><input name="pais" list="dl-paises" value="${esc(val('pais'))}" placeholder="Ex.: Brasil"></label>
        <label class="campo"><span>Temporada</span><input name="temporada" list="dl-temps" value="${esc(val('temporada'))}" placeholder="Ex.: 2019/20 ou 1994"></label>
        ${campoSel('modelo', 'Modelo', MM.MODELOS, val('modelo'))}${campoSel('versao', 'Original, réplica ou jogador', MM.VERSOES, val('versao'))}</div></section>
      <section class="card"><h2 class="fh">Detalhes do produto</h2><div class="grid-form">
        <label class="campo"><span>Marca</span><input name="marca" list="dl-marcas" value="${esc(val('marca'))}" placeholder="Ex.: Adidas"></label>
        <label class="campo"><span>Fabricante</span><input name="fabricante" list="dl-fabs" value="${esc(val('fabricante'))}" placeholder="Ex.: Adidas do Brasil"></label>
        <label class="campo"><span>Tamanho</span><input name="tamanho" list="dl-tams" value="${esc(val('tamanho'))}" placeholder="Ex.: M"></label>
        ${campoSel('estado', 'Estado de conservação', MM.ESTADOS, val('estado'))}
        ${campoTxt('jogador', 'Nome do jogador', val('jogador'), 'placeholder="Ex.: Zico"')}${campoTxt('numero', 'Número', val('numero'), 'inputmode="numeric" maxlength="3" placeholder="Ex.: 10"')}</div></section>
      <section class="card"><h2 class="fh">Valores e aquisição</h2><div class="grid-form">
        <label class="campo"><span>Preço de compra (R$)</span><input name="preco" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(val('preco'))}" placeholder="0,00"></label>
        <label class="campo"><span>Valor estimado atual (R$)</span><input name="valor" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(val('valor'))}" placeholder="igual ao preço, se vazio"></label>
        <label class="campo"><span>Data de aquisição</span><input name="data" type="date" max="${MM.hoje()}" value="${esc(val('data'))}"></label>
        <label class="campo"><span>Quantidade de unidades</span><input name="qtd" type="number" min="1" step="1" inputmode="numeric" value="${esc(val('qtd') || 1)}"></label></div></section>
      <section class="card"><h2 class="fh">Observações pessoais</h2><label class="campo"><textarea name="obs" rows="4" placeholder="História da camisa, onde comprou, detalhes de autenticidade…">${esc(val('obs'))}</textarea></label></section>
      <div class="form-barra"><span class="autosave" id="autosave">${restaurado ? 'Rascunho recuperado' : 'Salvamento automático ativo'}</span><a class="btn ghost" href="${voltar}">Cancelar</a><button class="btn primario grande" type="submit">${icons.check}<span>Salvar camisa</span></button></div>
    </form>
    ${dl('dl-clubes', opcoes(lista.concat(d), c => c.clube))}${dl('dl-paises', opcoes(lista.concat(d), c => c.pais))}${dl('dl-temps', opcoes(lista.concat(d), c => c.temporada).reverse())}
    ${dl('dl-marcas', [...new Set([...MARCAS, ...opcoes(lista, c => c.marca)])])}${dl('dl-fabs', opcoes(lista, c => c.fabricante))}${dl('dl-tams', MM.TAMANHOS)}`;
  const form = $('#form');
  const pintar = () => $$('.slot').forEach(s => {
    const k = s.dataset.slot, f = fotos[k], src = !f ? null : (f.startsWith('data:') ? f : MM.db.foto(f, 'full'));
    $('[data-prev]', s).innerHTML = src ? `<img src="${src}" alt="">` : icons.camera; s.classList.toggle('tem', !!src);
    $('[data-rm]', s).hidden = !src; $('[data-rot]', s).textContent = src ? 'Trocar foto' : 'Escolher foto';
  });
  pintar();
  const ler = () => { const o = {}; new FormData(form).forEach((val, k) => o[k] = val); return o; };
  const salvarRascunho = MM.debounce(async () => { await MM.db.salvarRascunho(chave, {campos: ler(), fotos}); const a = $('#autosave'); if (a) a.textContent = 'Rascunho salvo às ' + new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}); }, 500);
  form.addEventListener('input', salvarRascunho);
  $$('[data-file]', form).forEach(inp => inp.addEventListener('change', async () => {
    const f = inp.files[0]; if (!f) return;
    try { fotos[inp.dataset.file] = await MM.processarImagem(f); pintar(); salvarRascunho(); } catch (e) { toast(e.message, 'erro'); }
    inp.value = '';
  }));
  formEstado.pintar = pintar; formEstado.salvarRascunho = salvarRascunho; formEstado.chave = chave;
  form.addEventListener('submit', async e => {
    e.preventDefault(); const o = ler();
    if (!o.clube.trim()) { toast('Informe o clube ou a seleção.', 'erro'); form.clube.focus(); return; }
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try {
      const reg = {...inicial, ...o, clube: o.clube.trim(), preco: MM.parseMoney(o.preco), valor: MM.parseMoney(o.valor), qtd: Math.max(1, parseInt(o.qtd) || 1)};
      if (!reg.valor) reg.valor = reg.preco;
      for (const k of ['fotoFrente', 'fotoCostas']) {
        const atual = fotos[k], antigo = original[k];
        if (atual && atual.startsWith('data:')) { reg[k] = await MM.db.salvarFoto(atual); if (antigo) await MM.db.removerFoto(antigo); }
        else { reg[k] = atual || null; if (!atual && antigo) await MM.db.removerFoto(antigo); }
      }
      await aoSalvar(reg); await MM.db.limparRascunho(chave);
    } catch (err) { console.error(err); toast('Não foi possível salvar: ' + err.message, 'erro'); btn.disabled = false; }
  });
}
acoes['rm-foto'] = t => { formEstado.fotos[t.dataset.k] = null; formEstado.pintar(); formEstado.salvarRascunho(); };
acoes['descartar-rascunho'] = async () => { await MM.db.limparRascunho(formEstado.chave); toast('Rascunho descartado.'); rotear(); };
const novaBase = () => ({id: 'c' + MM.uid(), tipo: 'clube', data: MM.hoje(), qtd: 1});
rotas.nova = async v => {
  const params = new URLSearchParams(location.hash.split('?')[1] || ''), desejoId = params.get('desejo');
  let ini = novaBase(), aviso = 'Preencha os dados e salve. Tudo é gravado automaticamente enquanto você digita.';
  if (desejoId) {
    const w = cache().desejos.find(x => x.id === desejoId);
    if (w) { ini = {...ini, tipo: w.tipo, clube: w.clube, pais: w.pais, temporada: w.temporada, modelo: w.modelo, marca: w.marca, preco: w.precoMax || '', obs: w.obs || '', fotoFrente: null}; aviso = 'Dados trazidos da lista de desejos. Ao salvar, o item sai da lista automaticamente.'; }
  }
  await montarForm(v, {titulo: desejoId ? 'Comprei! Adicionar à coleção' : 'Nova camisa', chave: desejoId ? 'comprar:' + desejoId : 'nova', inicial: ini, voltar: desejoId ? '#/desejos' : '#/colecao', aviso,
    aoSalvar: async reg => {
      const w = desejoId && cache().desejos.find(x => x.id === desejoId);
      if (w && w.foto && !reg.fotoFrente) { reg.fotoFrente = w.foto; w.foto = null; }
      await MM.db.salvarCamisa(reg); if (w) await MM.db.excluirDesejo(w.id);
      toast(w ? 'Camisa transferida para a coleção!' : 'Camisa salva na coleção!'); location.hash = '#/camisa/' + reg.id;
    }});
};
rotas.editar = async (v, id) => {
  const c = cache().camisas.find(x => x.id === id);
  if (!c) { v.innerHTML = vazioHtml('Camisa não encontrada', '', '<a class="btn primario" href="#/colecao">Voltar</a>'); return; }
  await montarForm(v, {titulo: 'Editar camisa', chave: 'editar:' + id, inicial: c, voltar: '#/camisa/' + id, aoSalvar: async reg => { await MM.db.salvarCamisa(reg); toast('Alterações salvas.'); location.hash = '#/camisa/' + id; }});
};

/* ============ Lista de desejos ============ */
const ORDEM_PRIO = {alta: 0, media: 1, baixa: 2};
let filtroPrio = '';
rotas.desejos = v => {
  const todas = cache().desejos, lista = todas.filter(d => !filtroPrio || d.prioridade === filtroPrio).sort((a, b) => (ORDEM_PRIO[a.prioridade] ?? 1) - (ORDEM_PRIO[b.prioridade] ?? 1) || String(b.criadoEm).localeCompare(String(a.criadoEm)));
  const total = todas.reduce((s, d) => s + (Number(d.precoMax) || 0), 0);
  v.innerHTML = cabecalho('Lista de desejos', todas.length ? `${todas.length} ${todas.length === 1 ? 'camisa' : 'camisas'} · orçamento máximo somado ${brl(total)}` : 'As camisas que ainda quero ter.', `<button class="btn primario" data-act="novo-desejo">${icons.mais}<span>Adicionar desejo</span></button>`) +
    (todas.length ? `<div class="abas">${[['', 'Todas'], ['alta', 'Prioridade alta'], ['media', 'Média'], ['baixa', 'Baixa']].map(([k, l]) => `<button class="${filtroPrio === k ? 'on' : ''}" data-act="filtro-prio" data-k="${k}">${l}</button>`).join('')}</div>` : '') +
    (!todas.length ? vazioHtml('Nenhum desejo ainda', 'Registre as camisas que sonha em comprar, com prioridade e preço máximo.', `<button class="btn primario grande" data-act="novo-desejo">${icons.mais}<span>Adicionar desejo</span></button>`)
    : !lista.length ? '<p class="muted vazio-mini">Nenhum desejo com essa prioridade.</p>'
    : `<div class="desejos">${lista.map(d => { const src = MM.db.foto(d.foto); return `<article class="desejo prio-${d.prioridade || 'media'}"><div class="d-foto">${src ? `<img src="${src}" alt="">` : MM.shirtSvg(d.clube)}<span class="prio">${esc(MM.PRIORIDADES[d.prioridade] || 'Média')}</span></div>
      <div class="d-info"><h3>${esc(d.clube)}</h3><p class="muted">${esc([d.temporada, MM.MODELOS[d.modelo], d.marca].filter(Boolean).join(' · ') || 'Sem detalhes')}</p>${d.obs ? `<p class="d-obs">${esc(d.obs)}</p>` : ''}
      <div class="d-preco"><small>Preço máximo</small><strong>${d.precoMax ? brl(d.precoMax) : '—'}</strong></div>
      <div class="d-acoes"><a class="btn primario" href="#/nova?desejo=${d.id}">${icons.carrinho}<span>Comprei</span></a><button class="btn-icon" data-act="editar-desejo" data-id="${d.id}" aria-label="Editar">${icons.editar}</button><button class="btn-icon" data-act="excluir-desejo" data-id="${d.id}" aria-label="Excluir">${icons.lixo}</button></div></div></article>`; }).join('')}</div>`);
};
acoes['filtro-prio'] = t => { filtroPrio = t.dataset.k; rotear(); };
acoes['novo-desejo'] = () => formDesejo();
acoes['editar-desejo'] = t => formDesejo(cache().desejos.find(x => x.id === t.dataset.id));
acoes['excluir-desejo'] = async t => { const d = cache().desejos.find(x => x.id === t.dataset.id); if (d && await confirmar({titulo: 'Remover da lista?', texto: `<b>${esc(d.clube)} ${esc(d.temporada || '')}</b> será removida da lista de desejos.`, ok: 'Remover', perigo: true})) { await MM.db.excluirDesejo(d.id); toast('Removido da lista.'); rotear(); } };
async function formDesejo(d) {
  const novo = !d, chave = 'desejo:' + (d ? d.id : 'novo'); d = d || {id: 'w' + MM.uid(), tipo: 'clube', prioridade: 'media'};
  const rasc = await MM.db.lerRascunho(chave); let dados = {...d}, foto = d.foto || null; const original = foto;
  if (rasc) { dados = {...dados, ...rasc.dados.campos}; foto = rasc.dados.foto ?? foto; }
  const lista = cache().camisas.concat(cache().desejos);
  const m = abrirModal({titulo: novo ? 'Novo desejo' : 'Editar desejo', largo: true, corpo: `<form id="form-desejo" class="form" autocomplete="off" novalidate>
    <div class="slot" data-slot="foto"><div class="slot-prev" data-prev></div><div class="slot-t"><b>Foto de referência</b><small>Opcional</small></div><div class="slot-b"><label class="btn">${icons.camera}<span data-rot>Escolher foto</span><input type="file" accept="image/*" hidden data-file="foto"></label><button type="button" class="btn ghost" data-rm hidden>Remover</button></div></div>
    <div class="grid-form">${campoSel('tipo', 'Tipo', MM.TIPOS, dados.tipo, '').replace('<option value="">', '<option value="" hidden>')}
    <label class="campo"><span>Clube ou seleção *</span><input name="clube" list="dl-c2" required value="${esc(dados.clube || '')}"></label>
    ${campoTxt('pais', 'País', dados.pais, 'list="dl-p2"')}${campoTxt('temporada', 'Temporada', dados.temporada, 'placeholder="Ex.: 2002"')}${campoSel('modelo', 'Modelo', MM.MODELOS, dados.modelo)}${campoTxt('marca', 'Marca', dados.marca, 'list="dl-m2"')}
    ${campoSel('prioridade', 'Prioridade', MM.PRIORIDADES, dados.prioridade, '').replace('<option value="">', '<option value="" hidden>')}
    <label class="campo"><span>Preço máximo (R$)</span><input name="precoMax" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(dados.precoMax ?? '')}"></label></div>
    <label class="campo"><span>Observações</span><textarea name="obs" rows="3" placeholder="Onde procurar, versão desejada…">${esc(dados.obs || '')}</textarea></label>
    <div class="modal-acoes"><span class="autosave" id="autosave-d">Salvamento automático ativo</span><button type="button" class="btn ghost" data-act="fechar-modal">Cancelar</button><button type="submit" class="btn primario">${icons.check}<span>Salvar</span></button></div></form>
    ${dl('dl-c2', opcoes(lista, c => c.clube))}${dl('dl-p2', opcoes(lista, c => c.pais))}${dl('dl-m2', [...new Set([...MARCAS, ...opcoes(lista, c => c.marca)])])}`});
  const form = $('#form-desejo', m), slot = $('.slot', m);
  const pintar = () => { const src = !foto ? null : (foto.startsWith('data:') ? foto : MM.db.foto(foto, 'full')); $('[data-prev]', slot).innerHTML = src ? `<img src="${src}" alt="">` : icons.camera; $('[data-rm]', slot).hidden = !src; $('[data-rot]', slot).textContent = src ? 'Trocar foto' : 'Escolher foto'; }; pintar();
  const ler = () => { const o = {}; new FormData(form).forEach((v, k) => o[k] = v); return o; };
  const auto = MM.debounce(async () => { await MM.db.salvarRascunho(chave, {campos: ler(), foto}); const a = $('#autosave-d'); if (a) a.textContent = 'Rascunho salvo'; }, 500);
  form.addEventListener('input', auto);
  $('[data-file]', slot).addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { foto = await MM.processarImagem(f, 1000); pintar(); auto(); } catch (er) { toast(er.message, 'erro'); } e.target.value = ''; });
  $('[data-rm]', slot).onclick = () => { foto = null; pintar(); auto(); };
  form.addEventListener('submit', async e => {
    e.preventDefault(); const o = ler(); if (!o.clube.trim()) { toast('Informe o clube ou a seleção.', 'erro'); return; }
    const reg = {...d, ...o, clube: o.clube.trim(), precoMax: o.precoMax === '' ? 0 : MM.parseMoney(o.precoMax)};
    if (foto && foto.startsWith('data:')) { reg.foto = await MM.db.salvarFoto(foto); if (original) await MM.db.removerFoto(original); } else { reg.foto = foto || null; if (!foto && original) await MM.db.removerFoto(original); }
    await MM.db.salvarDesejo(reg); await MM.db.limparRascunho(chave); fecharModal(); toast(novo ? 'Adicionado à lista de desejos.' : 'Desejo atualizado.'); rotear();
  });
}

/* ============ Estatísticas ============ */
rotas.estatisticas = v => {
  const lista = cache().camisas;
  if (!lista.length) { v.innerHTML = cabecalho('Estatísticas', '') + vazioHtml('Ainda não há números', 'Cadastre camisas para acompanhar a evolução da coleção.', `<a class="btn primario" href="#/nova">${icons.mais}<span>Cadastrar camisa</span></a>`); return; }
  /* evolução acumulada por mês */
  const porMes = new Map(); lista.forEach(c => { const m = mesDe(c); if (m) porMes.set(m, (porMes.get(m) || 0) + qtd(c)); });
  const meses = [...porMes.keys()].sort(); let evol = [];
  if (meses.length) { let m = meses[0], acc = 0; const fim = mesAtual() > meses[meses.length - 1] ? mesAtual() : meses[meses.length - 1]; while (m <= fim && evol.length < 240) { acc += porMes.get(m) || 0; evol.push({rotulo: MM.mesLabel(m), valor: acc}); m = somaMeses(m, 1); } }
  if (evol.length > 36) evol = evol.filter((_, i) => i % Math.ceil(evol.length / 36) === 0 || i === evol.length - 1);
  /* gastos */
  const gasto = c => (Number(c.preco) || 0) * qtd(c), gm = new Map(), ga = new Map();
  lista.forEach(c => { const m = mesDe(c); if (!m) return; gm.set(m, (gm.get(m) || 0) + gasto(c)); ga.set(m.slice(0, 4), (ga.get(m.slice(0, 4)) || 0) + gasto(c)); });
  const ult12 = Array.from({length: 12}, (_, i) => somaMeses(mesAtual(), i - 11)).map(m => ({rotulo: MM.mesLabel(m), valor: gm.get(m) || 0}));
  const anos = [...ga.keys()].sort().map(a => ({rotulo: a, valor: ga.get(a)}));
  const cara = [...lista].sort((a, b) => (b.preco || 0) - (a.preco || 0))[0], r = MM.resumo(lista);
  const dist = f => agrupar(lista, f).slice(0, 8);
  const card = (t, corpo, extra = '', cls = '') => `<section class="card ${cls}"><div class="secao-h"><h2>${t}</h2>${extra}</div>${corpo}</section>`;
  v.innerHTML = cabecalho('Estatísticas', `${num(r.total)} camisas · investido ${brl(r.investido)} · estimado ${brl(r.estimado)}`) + `<div class="stats-grid">
    ${card('Evolução da coleção', MM.charts.linha(evol), '<small class="muted">camisas acumuladas por mês</small>', 'largo')}
    ${cara && cara.preco ? card('Camisa mais cara', `<a class="mais-cara" href="#/camisa/${cara.id}"><div class="mc-foto">${fotoHtml(cara)}</div><div><strong>${esc(cara.clube)}</strong><span>${esc(cara.temporada || '')} · ${esc(MM.MODELOS[cara.modelo] || '')}</span><b>${brl(cara.preco)}</b><small>valor estimado hoje: ${brl(cara.valor)}</small></div></a>`) : card('Camisa mais cara', '<p class="muted vazio-mini">Informe o preço de compra nas camisas.</p>')}
    ${card('Gastos mensais', MM.charts.colunas(ult12), '<small class="muted">últimos 12 meses</small>', 'largo')}
    ${card('Gastos anuais', MM.charts.colunas(anos, {vazio: 'Informe a data de aquisição das camisas.'}))}
    ${card('Clubes mais representados', MM.charts.barras(agrupar(lista, c => c.clube).slice(0, 8)))}
    ${card('Países mais representados', MM.charts.barras(agrupar(lista, c => c.pais).slice(0, 8), {vazio: 'Informe o país nas camisas.'}))}
    ${card('Por fabricante', MM.charts.rosca(dist(c => c.fabricante || c.marca), {vazio: 'Informe marca ou fabricante.'}))}
    ${card('Por tipo de uniforme', MM.charts.rosca(agrupar(lista, c => c.modelo, qtd, k => MM.MODELOS[k] || k), {vazio: 'Informe o modelo das camisas.'}))}
    ${card('Por temporada', MM.charts.barras(agrupar(lista, c => c.temporada).slice(0, 8), {vazio: 'Informe a temporada.'}))}
    ${card('Original, réplica ou jogador', MM.charts.rosca(agrupar(lista, c => c.versao, qtd, k => MM.VERSOES[k] || k), {vazio: 'Informe a versão.'}))}</div>`;
};

/* ============ Backup, exportação e dados ============ */
rotas.dados = async v => {
  const n = cache().camisas.length + cache().desejos.length; let uso = '';
  try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); uso = `${(e.usage / 1048576).toFixed(1)} MB usados`; } } catch (e) {}
  const bloco = (ic, t, p, bt) => `<section class="card dado-card"><div class="dc-i">${icons[ic]}</div><div class="dc-t"><h3>${t}</h3><p class="muted">${p}</p></div><div class="dc-b">${bt}</div></section>`;
  v.innerHTML = cabecalho('Backup e exportação', 'Seus dados ficam guardados neste aparelho. Faça backups regulares para não perder nada.') + `<div class="dados-grid">
    ${bloco('dados', 'Backup completo', 'Baixe um arquivo .json com camisas, lista de desejos e todas as fotos.', `<button class="btn primario" data-act="backup">${icons.dados}<span>Baixar backup</span></button>`)}
    ${bloco('upload', 'Restaurar backup', 'Recupere seus dados a partir de um arquivo de backup do Meu Manto.', `<label class="btn">${icons.upload}<span>Escolher arquivo</span><input type="file" accept=".json,application/json" hidden id="arq-backup"></label>`)}
    ${bloco('colecao', 'Excel (.xlsx)', 'Planilha com a coleção, a lista de desejos e um resumo.', `<button class="btn" data-act="exp-xlsx" ${n ? '' : 'disabled'}>Exportar Excel</button>`)}
    ${bloco('lista', 'CSV', 'Arquivo universal (separador “;”, compatível com Excel em português).', `<button class="btn" data-act="exp-csv" data-e="colecao" ${n ? '' : 'disabled'}>Coleção</button><button class="btn" data-act="exp-csv" data-e="desejos" ${cache().desejos.length ? '' : 'disabled'}>Desejos</button>`)}
    ${bloco('stats', 'PDF', 'Relatório com miniaturas, valores e totais, pronto para imprimir.', `<button class="btn" data-act="exp-pdf" ${n ? '' : 'disabled'}>Exportar PDF</button>`)}
    ${bloco('lixo', 'Zona de risco', `${uso ? uso + '. ' : ''}Apague todos os dados deste aparelho. Esta ação não pode ser desfeita.`, `<button class="btn perigo-o" data-act="apagar-tudo">Apagar tudo</button><button class="btn" data-act="demo">Carregar exemplos</button>`)}</div>`;
  $('#arq-backup').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    let obj; try { obj = JSON.parse(await MM.lerArquivoTexto(f)); if (obj.app !== 'Meu Manto') throw 0; } catch (er) { toast('Este arquivo não é um backup válido do Meu Manto.', 'erro'); return; }
    const r = await confirmar({titulo: 'Restaurar backup', texto: `O arquivo contém <b>${obj.camisas.length} camisas</b> e <b>${(obj.desejos || []).length} desejos</b> (gerado em ${MM.dataBR(obj.geradoEm)}).<br><br><b>Substituir</b> apaga os dados atuais. <b>Mesclar</b> mantém os atuais e soma os novos.`, ok: 'Substituir tudo', extra: 'Mesclar', perigo: true});
    if (!r) return;
    try { await MM.db.restaurarBackup(obj, r === 'extra' ? 'mesclar' : 'substituir'); toast('Backup restaurado com sucesso.'); rotear(); } catch (er) { toast(er.message, 'erro'); }
  });
};
const seguro = fn => () => { try { fn(); } catch (e) { console.error(e); toast('Falha ao exportar: ' + e.message, 'erro'); } };
acoes.backup = seguro(() => { MM.exportar.backup(); toast('Backup gerado.'); });
acoes['exp-xlsx'] = seguro(() => { MM.exportar.excel(); toast('Planilha Excel gerada.'); });
acoes['exp-csv'] = t => seguro(() => { MM.exportar.csv(t.dataset.e); toast('CSV gerado.'); })();
acoes['exp-pdf'] = seguro(() => { MM.exportar.pdf(); toast('PDF gerado.'); });
acoes['ir-restaurar'] = () => { location.hash = '#/dados'; };
acoes['apagar-tudo'] = async () => { if (await confirmar({titulo: 'Apagar todos os dados?', texto: 'Todas as camisas, fotos e desejos serão apagados deste aparelho. <b>Baixe um backup antes</b> se quiser guardar algo.', ok: 'Apagar tudo', perigo: true})) { await MM.db.apagarTudo(); toast('Todos os dados foram apagados.'); rotear(); } };
acoes.demo = async () => {
  const D = [['clube', 'Flamengo', 'Brasil', '2019', 'titular', 'Adidas', 'G', 'Gabigol', '9', 'original', 'excelente', 349.9, 520, -2], ['clube', 'Corinthians', 'Brasil', '2012', 'titular', 'Nike', 'M', '', '', 'original', 'bom', 289, 450, -5],
    ['clube', 'Barcelona', 'Espanha', '2008/09', 'titular', 'Nike', 'M', 'Messi', '10', 'original', 'excelente', 599, 1400, -9], ['selecao', 'Brasil', 'Brasil', '1994', 'titular', 'Umbro', 'G', 'Romário', '11', 'replica', 'bom', 420, 980, -8],
    ['selecao', 'Argentina', 'Argentina', '2022', 'titular', 'Adidas', 'M', 'Messi', '10', 'jogador', 'novo', 799, 1100, -3], ['clube', 'Santos', 'Brasil', '2011', 'terceiro', 'Umbro', 'G', 'Neymar', '11', 'original', 'regular', 250, 600, -14],
    ['clube', 'Real Madrid', 'Espanha', '2017/18', 'reserva', 'Adidas', 'M', '', '', 'replica', 'excelente', 380, 520, -4], ['selecao', 'Alemanha', 'Alemanha', '2014', 'titular', 'Adidas', 'GG', 'Müller', '13', 'original', 'bom', 330, 640, -11],
    ['clube', 'Milan', 'Itália', '2006/07', 'titular', 'Adidas', 'M', 'Kaká', '22', 'original', 'bom', 520, 1250, -18], ['clube', 'Palmeiras', 'Brasil', '2021', 'goleiro', 'Puma', 'G', 'Weverton', '21', 'original', 'novo', 299, 340, -1], ['selecao', 'Brasil', 'Brasil', '2002', 'comemorativo', 'Nike', 'G', 'Ronaldo', '9', 'replica', 'excelente', 450, 890, -13], ['clube', 'Manchester United', 'Inglaterra', '1999', 'titular', 'Umbro', 'M', 'Beckham', '7', 'replica', 'regular', 600, 1500, -16]];
  const hoje = new Date();
  for (const x of D) { const d = new Date(hoje.getFullYear(), hoje.getMonth() + x[13], 8 + (x[3].length * 2) % 18); const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await MM.db.salvarCamisa({id: 'c' + MM.uid(), tipo: x[0], clube: x[1], pais: x[2], temporada: x[3], modelo: x[4], marca: x[5], fabricante: x[5], tamanho: x[6], jogador: x[7], numero: x[8], versao: x[9], estado: x[10], preco: x[11], valor: x[12], data: ds, qtd: 1, obs: 'Exemplo de demonstração — pode excluir.', criadoEm: new Date(d.getTime() + 36e5).toISOString()}); }
  toast('Exemplos carregados. Exclua-os quando quiser.'); location.hash = '#/painel'; rotear();
};

/* ============ Início ============ */
(async function init() {
  try { await MM.db.iniciar(); } catch (e) { $('#view').innerHTML = `<div class="vazio"><h2>Armazenamento indisponível</h2><p>Seu navegador bloqueou o armazenamento local (modo privado?). O Meu Manto precisa dele para guardar a coleção.</p></div>`; renderCrome(); return; }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  rotear();
})();
})();
