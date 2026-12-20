'use strict';
/* Gráficos leves, sem dependências (HTML/SVG) */
MM.charts = (() => {
  const esc = MM.esc;
  const cor = i => `var(--c${(i % 8) + 1})`;

  function barras(itens, {fmt = MM.num, vazio = 'Sem dados ainda.', max: m} = {}) {
    if (!itens.length) return `<p class="muted vazio-mini">${vazio}</p>`;
    const max = m || Math.max(...itens.map(i => i.valor), 1);
    return `<ul class="bars">${itens.map((i, k) => `
      <li><div class="bars-top"><span class="bars-l" title="${esc(i.rotulo)}">${esc(i.rotulo)}</span><span class="bars-v">${fmt(i.valor)}</span></div>
      <div class="bars-track"><div class="bars-fill" style="width:${Math.max(3, i.valor / max * 100)}%;background:${cor(k)}"></div></div></li>`).join('')}</ul>`;
  }

  function colunas(itens, {fmt = MM.brl, vazio = 'Sem dados ainda.'} = {}) {
    if (!itens.length) return `<p class="muted vazio-mini">${vazio}</p>`;
    const max = Math.max(...itens.map(i => i.valor), 1);
    const W = Math.max(320, itens.length * 44), H = 190, base = 150, top = 22;
    const bw = Math.min(30, (W / itens.length) * 0.56);
    const barrasSvg = itens.map((i, k) => {
      const x = (k + 0.5) * (W / itens.length), h = Math.max(i.valor > 0 ? 3 : 0, (i.valor / max) * (base - top));
      return `<g><title>${esc(i.rotulo)}: ${esc(fmt(i.valor))}</title>
        <rect x="${(x - bw / 2).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="var(--c1)" opacity=".92"/>
        ${i.valor > 0 ? `<text x="${x.toFixed(1)}" y="${(base - h - 6).toFixed(1)}" text-anchor="middle" class="ch-val">${esc(fmt(i.valor).replace(/\u00a0/g, ' ').replace('R$ ', ''))}</text>` : ''}
        <text x="${x.toFixed(1)}" y="${base + 18}" text-anchor="middle" class="ch-lab">${esc(i.rotulo)}</text></g>`;
    }).join('');
    return `<div class="ch-scroll"><svg class="chart" viewBox="0 0 ${W} ${H}" style="min-width:${W}px" role="img" aria-label="Gráfico de colunas"><line x1="0" x2="${W}" y1="${base}" y2="${base}" class="ch-axis"/>${barrasSvg}</svg></div>`;
  }

  function linha(itens, {vazio = 'Sem dados ainda.'} = {}) {
    if (itens.length < 2) return `<p class="muted vazio-mini">${itens.length ? 'Cadastre camisas em meses diferentes para ver a evolução.' : vazio}</p>`;
    const W = Math.max(360, itens.length * 52), H = 210, L = 10, R = 16, T = 24, B = 34;
    const max = Math.max(...itens.map(i => i.valor), 1);
    const px = k => L + k * ((W - L - R) / (itens.length - 1)), py = v => T + (1 - v / max) * (H - T - B);
    const pts = itens.map((i, k) => `${px(k).toFixed(1)},${py(i.valor).toFixed(1)}`);
    const area = `M${px(0).toFixed(1)},${H - B} L${pts.join(' L')} L${px(itens.length - 1).toFixed(1)},${H - B} Z`;
    const passo = Math.ceil(itens.length / 10);
    return `<div class="ch-scroll"><svg class="chart" viewBox="0 0 ${W} ${H}" style="min-width:${W}px" role="img" aria-label="Evolução da coleção">
      <defs><linearGradient id="areaG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--c1)" stop-opacity=".45"/><stop offset="1" stop-color="var(--c1)" stop-opacity="0"/></linearGradient></defs>
      <line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="ch-axis"/>
      <path d="${area}" fill="url(#areaG)"/><polyline points="${pts.join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>
      ${itens.map((i, k) => `<g><title>${esc(i.rotulo)}: ${MM.num(i.valor)} camisas</title><circle cx="${px(k).toFixed(1)}" cy="${py(i.valor).toFixed(1)}" r="4" fill="var(--bg-card)" stroke="var(--c1)" stroke-width="2.2"/>
        ${(k % passo === 0 || k === itens.length - 1) ? `<text x="${px(k).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="ch-lab">${esc(i.rotulo)}</text>` : ''}
        ${(k === itens.length - 1 || k === 0) ? `<text x="${px(k).toFixed(1)}" y="${(py(i.valor) - 10).toFixed(1)}" text-anchor="middle" class="ch-val">${MM.num(i.valor)}</text>` : ''}</g>`).join('')}
    </svg></div>`;
  }

  function rosca(itens, {vazio = 'Sem dados ainda.', fmt = MM.num} = {}) {
    const total = itens.reduce((s, i) => s + i.valor, 0);
    if (!total) return `<p class="muted vazio-mini">${vazio}</p>`;
    let acc = 0;
    const fatias = itens.map((i, k) => { const a = acc / total * 100; acc += i.valor; return `${cor(k)} ${a.toFixed(2)}% ${(acc / total * 100).toFixed(2)}%`; });
    return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${fatias.join(',')})" role="img" aria-label="Gráfico de rosca"><div class="donut-hole"><strong>${fmt(total)}</strong><small>total</small></div></div>
      <ul class="legend">${itens.map((i, k) => `<li><i style="background:${cor(k)}"></i><span>${esc(i.rotulo)}</span><b>${fmt(i.valor)}</b><em>${(i.valor / total * 100).toFixed(0)}%</em></li>`).join('')}</ul></div>`;
  }
  return {barras, colunas, linha, rosca};
})();
