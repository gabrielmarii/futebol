'use strict';
/* Exportação: CSV, Excel (.xlsx) e PDF; backup JSON */
MM.exportar = (() => {
  const L = o => o; 
  const nomeArq = (base, ext) => `${base}-${MM.hoje()}.${ext}`;

  const colunasColecao = [
    ['Clube/Seleção', c => c.clube], ['Tipo', c => MM.TIPOS[c.tipo] || ''], ['País', c => c.pais], ['Temporada', c => c.temporada],
    ['Modelo', c => MM.MODELOS[c.modelo] || ''], ['Marca', c => c.marca], ['Fabricante', c => c.fabricante], ['Tamanho', c => c.tamanho],
    ['Jogador', c => c.jogador], ['Número', c => c.numero], ['Versão', c => MM.VERSOES[c.versao] || ''], ['Conservação', c => MM.ESTADOS[c.estado] || ''],
    ['Preço de compra (R$)', c => Number(c.preco) || 0], ['Valor estimado (R$)', c => Number(c.valor) || 0], ['Data de aquisição', c => MM.dataBR(c.data)],
    ['Quantidade', c => Number(c.qtd) || 1], ['Observações', c => c.obs],
  ];
  const colunasDesejos = [
    ['Clube/Seleção', d => d.clube], ['Tipo', d => MM.TIPOS[d.tipo] || ''], ['País', d => d.pais], ['Temporada', d => d.temporada],
    ['Modelo', d => MM.MODELOS[d.modelo] || ''], ['Marca', d => d.marca], ['Prioridade', d => MM.PRIORIDADES[d.prioridade] || ''],
    ['Preço máximo (R$)', d => Number(d.precoMax) || 0], ['Observações', d => d.obs],
  ];
  const linhas = (lista, cols) => lista.map(x => cols.map(([, f]) => f(x) ?? ''));
  const cab = cols => cols.map(c => c[0]);

  function csvTexto(lista, cols) {
    const cel = v => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const num = v => typeof v === 'number' ? String(v).replace('.', ',') : v;
    return '\ufeff' + [cab(cols), ...linhas(lista, cols)].map(r => r.map(v => cel(num(v))).join(';')).join('\r\n');
  }
  function csv(escopo = 'colecao') {
    const c = MM.db.cache;
    if (escopo === 'desejos') MM.baixar(new Blob([csvTexto(c.desejos, colunasDesejos)], {type: 'text/csv;charset=utf-8'}), nomeArq('meu-manto-desejos', 'csv'));
    else MM.baixar(new Blob([csvTexto(c.camisas, colunasColecao)], {type: 'text/csv;charset=utf-8'}), nomeArq('meu-manto-colecao', 'csv'));
  }

  function excel() {
    const c = MM.db.cache, wb = XLSX.utils.book_new();
    const folha = (lista, cols, larg) => {
      const ws = XLSX.utils.aoa_to_sheet([cab(cols), ...linhas(lista, cols)]);
      ws['!cols'] = larg.map(w => ({wch: w})); return ws;
    };
    XLSX.utils.book_append_sheet(wb, folha(c.camisas, colunasColecao, [26,10,14,12,18,14,14,10,18,8,18,18,18,18,16,10,40]), 'Coleção');
    XLSX.utils.book_append_sheet(wb, folha(c.desejos, colunasDesejos, [26,10,14,12,18,14,12,16,40]), 'Lista de desejos');
    const r = MM.resumo(c.camisas);
    const ws3 = XLSX.utils.aoa_to_sheet([['Indicador', 'Valor'], ['Total de camisas', r.total], ['Clubes', r.clubes], ['Seleções', r.selecoes],
      ['Valor investido (R$)', r.investido], ['Valor estimado (R$)', r.estimado], ['Gerado em', MM.dataBR(MM.hoje())]]);
    ws3['!cols'] = [{wch: 26}, {wch: 20}];
    XLSX.utils.book_append_sheet(wb, ws3, 'Resumo');
    XLSX.writeFile(wb, nomeArq('meu-manto', 'xlsx'));
  }

  function pdf() {
    const {jsPDF} = window.jspdf, c = MM.db.cache, doc = new jsPDF({orientation: 'landscape', unit: 'pt', format: 'a4'});
    const r = MM.resumo(c.camisas), W = doc.internal.pageSize.getWidth();
    doc.setFillColor(11, 31, 23); doc.rect(0, 0, W, 78, 'F');
    doc.setTextColor(245, 197, 66); doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.text('MEU MANTO', 40, 46);
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
    doc.text(`Relatório da coleção · ${MM.dataBR(MM.hoje())}`, 40, 64);
    doc.setFontSize(11);
    doc.text(`${MM.num(r.total)} camisas  ·  ${r.clubes} clubes  ·  ${r.selecoes} seleções`, W - 40, 40, {align: 'right'});
    doc.text(`Investido: ${MM.brl(r.investido)}   Estimado: ${MM.brl(r.estimado)}`, W - 40, 60, {align: 'right'});
    const lista = [...c.camisas].sort((a, b) => MM.cmp(a.clube, b.clube) || MM.cmp(b.temporada, a.temporada));
    const corpo = lista.map(x => ['', x.clube, x.temporada, MM.MODELOS[x.modelo] || '', x.marca, x.tamanho, MM.VERSOES[x.versao] || '', MM.ESTADOS[x.estado] || '', x.qtd || 1, MM.brl(x.preco), MM.brl(x.valor), MM.dataBR(x.data)]);
    doc.autoTable({
      startY: 94, head: [['Foto', 'Clube / Seleção', 'Temporada', 'Modelo', 'Marca', 'Tam.', 'Versão', 'Conservação', 'Qtd', 'Compra', 'Estimado', 'Adquirida']], body: corpo,
      styles: {fontSize: 8.5, cellPadding: 4, valign: 'middle', minCellHeight: 34}, headStyles: {fillColor: [16, 77, 52], textColor: 255},
      alternateRowStyles: {fillColor: [244, 247, 245]}, columnStyles: {0: {cellWidth: 36}, 8: {halign: 'center'}, 9: {halign: 'right'}, 10: {halign: 'right'}},
      didDrawCell: d => {
        if (d.section === 'body' && d.column.index === 0) {
          const it = lista[d.row.index]; const t = it && MM.db.foto(it.fotoFrente, 'thumb');
          if (t) { try { doc.addImage(t, 'JPEG', d.cell.x + 4, d.cell.y + 3, 28, 28); } catch (e) {} }
        }
      },
      didDrawPage: () => { const n = doc.internal.getNumberOfPages(); doc.setFontSize(8); doc.setTextColor(120); doc.text(`Meu Manto · página ${n}`, W - 40, doc.internal.pageSize.getHeight() - 16, {align: 'right'}); },
    });
    if (c.desejos.length) {
      doc.addPage();
      doc.setTextColor(16, 77, 52); doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.text('Lista de desejos', 40, 50);
      doc.autoTable({startY: 66, head: [['Clube / Seleção', 'Temporada', 'Modelo', 'Marca', 'Prioridade', 'Preço máximo']],
        body: c.desejos.map(d => [d.clube, d.temporada, MM.MODELOS[d.modelo] || '', d.marca, MM.PRIORIDADES[d.prioridade] || '', MM.brl(d.precoMax)]),
        styles: {fontSize: 9}, headStyles: {fillColor: [16, 77, 52]}, columnStyles: {5: {halign: 'right'}}});
    }
    doc.save(nomeArq('meu-manto', 'pdf'));
  }

  function backup() {
    const blob = new Blob([JSON.stringify(MM.db.exportarBackup())], {type: 'application/json'});
    MM.baixar(blob, nomeArq('meu-manto-backup', 'json'));
  }
  return {csv, excel, pdf, backup};
})();
