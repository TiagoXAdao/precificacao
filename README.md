# Precificação · North Buffet

Calculadora de precificação de eventos do Grupo North Eventos. É uma página estática (`index.html`), publicada pelo GitHub Pages.

## Salvamento

Cada alteração fica salva no navegador e no Supabase, na tabela `precificação`. Cada pessoa tem as próprias fichas, identificadas por um código secreto gerado no primeiro acesso. Em **Ajuda > Copiar meu link**, a pessoa copia um link para abrir as mesmas fichas em outro navegador. Quem tiver o link pode ver e alterar essas fichas.

A estrutura do banco está em `supabase/precificacao.sql`. A chave que aparece no `index.html` é a chave pública do Supabase: a tabela não pode ser lida diretamente com ela.

## Exportação

Na tela Pacotes, **Exportar PDF** e **Exportar Excel** geram a ficha do pacote com a logomarca (`exportar.js`). As bibliotecas usadas, jsPDF 4.2.1 e ExcelJS 4.4.0, ambas com licença MIT, ficam em `vendor/`.
