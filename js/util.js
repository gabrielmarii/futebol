'use strict';
/* Utilitários gerais do Meu Manto */
const MM = window.MM = {};

MM.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
MM.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
MM.brl = n => new Intl.NumberFormat('pt-BR', {style:'currency', currency:'BRL'}).format(Number(n) || 0);
MM.num = n => new Intl.NumberFormat('pt-BR').format(Number(n) || 0);
MM.parseMoney = v => {
  if (typeof v === 'number') return v;
  let s = String(v ?? '').trim().replace(/[^\d,.-]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
};
MM.dataBR = iso => {
  if (!iso) return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '—';
};
MM.hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
MM.mesesCurtos = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
MM.mesLabel = ym => { const [y, m] = ym.split('-'); return `${MM.mesesCurtos[+m-1]}/${y.slice(2)}`; };
MM.norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
MM.cmp = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR', {sensitivity:'base', numeric:true});
MM.debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
MM.hue = s => { let h = 0; for (const c of String(s || 'x')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

MM.MODELOS = {titular:'Titular', reserva:'Reserva', terceiro:'Terceiro uniforme', goleiro:'Goleiro', comemorativo:'Comemorativo'};
MM.VERSOES = {original:'Original', replica:'Réplica', jogador:'Versão de jogador'};
MM.TIPOS = {clube:'Clube', selecao:'Seleção'};
MM.ESTADOS = {novo:'Nova, com etiqueta', excelente:'Excelente', bom:'Bom', regular:'Regular', desgastado:'Desgastado'};
MM.PRIORIDADES = {alta:'Alta', media:'Média', baixa:'Baixa'};
MM.TAMANHOS = ['PP','P','M','G','GG','XG','XXG','Infantil'];

/* Ícones (SVG inline, traço) */
const ic = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
MM.icons = {
  painel: ic('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
  colecao: ic('<path d="M8 3 3 6l2 4 3-1.5V21h8V8.5L19 10l2-4-5-3c-.5 1.7-2 2.7-4 2.7S8.5 4.7 8 3z"/>'),
  mais: ic('<path d="M12 5v14M5 12h14"/>'),
  desejos: ic('<path d="M12 20.500s-7.5-4.5-9-9.500C2 7.5 4.2 5 7 5c1.9 0 3.5 1 5 3 1.5-2 3.1-3 5-3 2.8 0 5 2.5 4 6-1.5 5-9 9.5-9 9.500z"/>'),
  stats: ic('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  dados: ic('<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
  sol: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.900l1.4 1.400M17.7 17.700l1.4 1.400M2 12h2M20 12h2M4.9 19.100l1.4-1.400M17.7 6.300l1.4-1.4"/>'),
  lua: ic('<path d="M21 12.800A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.800z"/>'),
  busca: ic('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  editar: ic('<path d="M12 20h9M16.5 3.500a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'),
  lixo: ic('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>'),
  copiar: ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
  voltar: ic('<path d="m15 18-6-6 6-6"/>'),
  fechar: ic('<path d="M18 6 6 18M6 6l12 12"/>'),
  camera: ic('<path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>'),
  filtro: ic('<path d="M3 5h18M6 12h12M10 19h4"/>'),
  check: ic('<path d="m5 12.5 4.5 4.500L19 7.5"/>'),
  estrela: ic('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.100L12 16.8 6.6 19.700l1.1-6.100L3.2 9.400l6.1-.8z"/>'),
  troféu: ic('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'),
  cifrao: ic('<path d="M12 2v20M17 6.500C16 5.2 14.2 4.5 12 4.500c-2.8 0-4.5 1.3-4.5 3.3 0 4.2 9 2.2 9 6.6 0 2-1.9 3.2-4.5 3.2-2.3 0-4.2-.8-5.2-2.3"/>'),
  globo: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>'),
  escudo: ic('<path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z"/>'),
  carrinho: ic('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12.500h11L21 7H6"/>'),
  seta: ic('<path d="M5 12h14m-6-6 6 6-6 6"/>'),
  upload: ic('<path d="M12 15V3m0 0L8 7m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
  grade: ic('<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>'),
  lista: ic('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
};

/* Camisa-placeholder em SVG, colorida pelo nome do clube */
MM.shirtSvg = (nome, num) => {
  const h = MM.hue(nome), c1 = `hsl(${h} 55% 38%)`, c2 = `hsl(${(h + 40) % 360} 60% 52%)`;
  const ini = MM.esc(String(nome || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase());
  return `<svg class="shirt-ph" viewBox="0 0 200 220" role="img" aria-label="Camisa sem foto"><defs><linearGradient id="g${h}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><path d="M62 14 14 44l18 42 26-12v128h84V74l26 12 18-42-48-30c-6 18-20 28-38 28S68 32 62 14z" fill="url(#g${h})" stroke="rgba(255,255,255,.35)" stroke-width="2"/><path d="M82 18c4 12 10 20 18 20s14-8 18-20" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"/><text x="100" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="40" fill="rgba(255,255,255,.92)">${ini}</text></svg>`;
};

/* Redimensiona imagem e devolve data URL JPEG */
MM.processarImagem = (file, max = 1400, qual = 0.82) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const r = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    resolve(c.toDataURL('image/jpeg', qual));
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Não foi possível ler a imagem.')); };
  img.src = url;
});
MM.miniatura = (dataUrl, max = 420) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    resolve(c.toDataURL('image/jpeg', 0.78));
  };
  img.onerror = reject; img.src = dataUrl;
});

MM.baixar = (blob, nome) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
MM.lerArquivoTexto = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); });
