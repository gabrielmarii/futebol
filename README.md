# Meu Manto

Aplicativo web (PWA) em português para colecionadores de camisas de futebol. Sem build e sem servidor: abra `index.html` por um servidor estático (ex.: `python3 -m http.server`) e use.

- Painel, cadastro com fotos (frente/costas), galeria com busca, filtros e ordenação, detalhes, duplicar/editar/excluir
- Lista de desejos com transferência para a coleção
- Estatísticas (evolução, gastos mensais/anuais, rankings, distribuições)
- Dados em IndexedDB (permanente), rascunhos salvos automaticamente
- Backup/restauração (.json) e exportação Excel, CSV e PDF
- Tema claro/escuro, responsivo, instalável no celular

Bibliotecas incluídas em `js/vendor`: SheetJS (xlsx), jsPDF e jsPDF-AutoTable.
