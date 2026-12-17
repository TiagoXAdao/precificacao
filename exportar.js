// Exportação da ficha do pacote em PDF e Excel. Carregado só quando a pessoa exporta.
(() => {
  const C = { dark: '141518', gold: 'C9A227', goldDeep: '9A760B', goldSoft: 'F7EED3', ink: '17181A', ink2: '4A4C52', mute: '7B7E84', line: 'E4E4E0', soft: 'F5F5F3', ok: '15803D', warn: 'C2410C', bad: 'DC2626', white: 'FFFFFF' };
  const loaded = {};
  const script = src => loaded[src] ||= new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => { delete loaded[src]; s.remove(); fail(new Error('Falha ao carregar ' + src)) };
    document.head.appendChild(s);
  });
  const logo = async () => {
    const r = await fetch('logo.png'); if (!r.ok) throw new Error('Logomarca indisponível');
    return new Uint8Array(await r.arrayBuffer());
  };
  const fileName = (d, ext) => 'Precificação - ' + (d.nome.replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').trim() || 'Pacote') + '.' + ext;
  const download = (blob, name) => {
    const a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  };
  const ok = v => Number.isFinite(v);
  const num = (v, dec) => v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const money = (v, dec = 2) => ok(v) ? (v < 0 ? '- ' : '') + 'R$ ' + num(Math.abs(v), dec) : '-';
  const pct = v => ok(v) ? (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%' : '-';
  const statusTxt = { ok: 'Na meta', warn: 'Abaixo da meta', bad: 'Prejuízo' };

  async function pdf(d) {
    const [img] = await Promise.all([logo(), script('vendor/jspdf.umd.min.js')]);
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const W = 210, H = 297, M = 16, R = W - M;
    // a fonte do PDF só tem caracteres latinos
    const t = s => String(s).replace(/[−–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/ /g, ' ').replace(/[^\x20-\x7e¡-ÿ]/g, '');
    const text = (s, x, y, size, color, style = 'normal', align = 'left') => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor('#' + color); doc.text(t(s), x, y, { align }) };
    const box = (x, y, w, h, color, r = 0) => { doc.setFillColor('#' + color); r ? doc.roundedRect(x, y, w, h, r, r, 'F') : doc.rect(x, y, w, h, 'F') };
    const fit = (s, w, size, style) => { doc.setFont('helvetica', style); doc.setFontSize(size); s = t(s); if (doc.getTextWidth(s) <= w) return s; while (s && doc.getTextWidth(s + '...') > w) s = s.slice(0, -1); return s + '...' };

    doc.setProperties({ title: t('Precificação - ' + d.nome), author: 'Grupo North Eventos' });
    box(0, 0, W, 42, C.dark); box(0, 42, W, 1.2, C.gold);
    doc.addImage(img, 'PNG', M, 6, 47.4, 30, undefined, 'FAST');
    text('Precificação', R, 19, 18, C.white, 'bold', 'right');
    text('Ficha do pacote', R, 25.5, 10, 'D9B54A', 'normal', 'right');
    text(d.data, R, 31, 9, 'B9BBC1', 'normal', 'right');

    let y = 57;
    const col = C[d.status], st = statusTxt[d.status];
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); const bw = doc.getTextWidth(st) + 8;
    text(fit(d.nome, R - M - bw - 6, 20, 'bold'), M, y, 20, C.ink, 'bold');
    box(R - bw, y - 6, bw, 7.5, col, 3.7); text(st, R - bw / 2, y - 1.1, 9, C.white, 'bold', 'center');
    text((d.convidados > 0 ? num(d.convidados, 0) + ' convidados' : 'Convidados não informados') + '  ·  Faturamento médio do mês: ' + money(d.fat, 0), M, y + 6.5, 9.5, C.mute);

    y += 13;
    const perG = v => d.convidados > 0 ? money(v / d.convidados) + ' por convidado' : '';
    const cards = [['Preço de venda', money(d.preco), perG(d.preco), C.ink], ['Margem sobre o preço', pct(d.margem), 'Meta de ' + pct(d.meta), col], ['Lucro', money(d.lucro), perG(d.lucro), d.lucro < 0 ? C.bad : C.ink],
      ['Custos diretos', money(d.totalCustos), perG(d.totalCustos), C.ink], ['Preço mínimo, sem lucro', money(d.minimo), 'Abaixo disso, prejuízo', C.ink], ['Preço para a meta', money(d.precoMeta), 'Para ' + pct(d.meta) + ' de margem', C.goldDeep]];
    const gap = 4, cw = (R - M - 2 * gap) / 3, ch = 22;
    cards.forEach((c, i) => {
      const x = M + (i % 3) * (cw + gap), cy = y + Math.floor(i / 3) * (ch + gap);
      box(x, cy, cw, ch, i === 5 ? C.goldSoft : C.soft, 2.5);
      text(c[0], x + 4, cy + 6, 8.5, C.mute); text(c[1], x + 4, cy + 13, 14, c[3], 'bold'); if (c[2]) text(c[2], x + 4, cy + 18.3, 8, C.ink2);
    });
    y += 2 * ch + gap + 7;
    // linhas mais baixas quando isso basta para caber em uma página
    const linhas = d.custos.length + d.percentuais.length, rh = Math.max(5.2, Math.min(7, (H - 20 - y - 2 * (8 + 8.5 + 5) - 10) / linhas)), by = rh / 2 + 1.3;

    const room = h => { if (y + h > H - 20) { doc.addPage(); box(0, 0, W, 5, C.dark); box(0, 5, W, .8, C.gold); y = 17 } };
    const cv = R - 30;
    const table = (title, rows, total, depois = 0) => {
      const head = () => { box(M, y, R - M, 8, C.dark, 1.5); text(title, M + 4, y + 5.4, 9.5, 'E9C46A', 'bold'); text('Valor', cv, y + 5.4, 8.5, C.white, 'bold', 'right'); text('% do preço', R - 4, y + 5.4, 8.5, C.white, 'bold', 'right'); y += 8 };
      room(30); head();
      rows.forEach((r, i) => {
        // a última linha nunca se separa do total
        const before = doc.getNumberOfPages(); room(i === rows.length - 1 ? rh + 8.5 + depois : rh); if (doc.getNumberOfPages() > before) head();
        text(fit(r[0], cv - M - 40, 9.5, 'normal'), M + 4, y + by, 9.5, C.ink); text(money(r[1]), cv, y + by, 9.5, C.ink, 'normal', 'right'); text(pct(r[2]), R - 4, y + by, 9.5, C.ink2, 'normal', 'right');
        doc.setDrawColor('#' + C.line); doc.setLineWidth(.2); doc.line(M, y + rh, R, y + rh); y += rh;
      });
      if (!rows.length) room(8.5 + depois);
      box(M, y, R - M, 8.5, C.goldSoft);
      text(total[0], M + 4, y + 5.7, 9.5, C.ink, 'bold'); text(money(total[1]), cv, y + 5.7, 9.5, C.ink, 'bold', 'right'); text(pct(total[2]), R - 4, y + 5.7, 9.5, C.ink, 'bold', 'right');
      y += 13.5;
    };
    const share = v => d.preco > 0 ? v / d.preco : NaN;
    table('Custos diretos', d.custos.map(c => [c[0], c[1], share(c[1])]), ['Total de custos diretos', d.totalCustos, share(d.totalCustos)]);
    table('Percentuais sobre o preço', d.percentuais.map(c => [c[0], d.preco * c[1], c[1]]), ['Total dos percentuais', d.preco * d.soma, d.soma], 15);
    y -= 1.5; box(M, y, R - M, 10, d.lucro < 0 ? C.bad : C.gold, 2.5);
    const lc = d.lucro < 0 ? C.white : '1A1405';
    text(d.lucro < 0 ? 'Prejuízo do pacote' : 'Lucro do pacote', M + 4, y + 6.5, 11, lc, 'bold'); text(money(d.lucro), cv, y + 6.5, 11, lc, 'bold', 'right'); text(pct(d.margem), R - 4, y + 6.5, 11, lc, 'bold', 'right');

    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setDrawColor('#' + C.gold); doc.setLineWidth(.3); doc.line(M, H - 13, R, H - 13); text('Grupo North Eventos · North Buffet', M, H - 8.5, 8, C.mute); text(`Página ${i} de ${n}`, R, H - 8.5, 8, C.mute, 'normal', 'right') }
    download(doc.output('blob'), fileName(d, 'pdf'));
  }

  async function excel(d) {
    const [img] = await Promise.all([logo(), script('vendor/exceljs.min.js')]);
    const wb = new window.ExcelJS.Workbook(); wb.creator = 'Grupo North Eventos'; wb.calcProperties.fullCalcOnLoad = true;
    const ws = wb.addWorksheet('Ficha do pacote', { views: [{ showGridLines: false }], pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: d.custos.length + d.percentuais.length <= 34 ? 1 : 0, horizontalCentered: true } });
    ws.columns = [{ width: 3 }, { width: 38 }, { width: 24 }, { width: 24 }, { width: 3 }];
    const BRL = '"R$" #,##0.00;[Red]-"R$" #,##0.00', PCT = '0.00%';
    const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + c } });
    const put = (ref, value, o = {}) => {
      const c = ws.getCell(ref); c.value = value;
      c.font = { name: 'Calibri', size: o.size || 11, bold: !!o.bold, color: { argb: 'FF' + (o.color || C.ink) } };
      c.alignment = { vertical: 'middle', horizontal: o.align || 'left', indent: o.indent ?? (o.align === 'center' ? 0 : 1) };
      if (o.fill) c.fill = fill(o.fill); if (o.fmt) c.numFmt = o.fmt;
      if (o.line) c.border = { bottom: { style: 'thin', color: { argb: 'FF' + C.line } } };
      return c;
    };
    // erro de divisão vira "-"
    const f = (formula, result) => ({ formula: `IFERROR(${formula},"-")`, result: ok(result) ? result : '-' });
    const band = (r, color, cols = 'ABCDE') => [...cols].forEach(c => { ws.getCell(c + r).fill = fill(color) });

    for (let r = 1; r <= 5; r++) { band(r, C.dark); ws.getRow(r).height = 21 }
    band(6, C.gold); ws.getRow(6).height = 4;
    put('D2', 'Precificação', { size: 20, bold: true, color: C.white, align: 'right', fill: C.dark });
    put('D3', 'Ficha do pacote', { color: 'D9B54A', align: 'right', fill: C.dark });
    put('D4', d.data, { size: 10, color: 'B9BBC1', align: 'right', fill: C.dark });
    ws.addImage(wb.addImage({ buffer: img, extension: 'png' }), { tl: { col: 1.05, row: 0.35 }, ext: { width: 190, height: 120 }, editAs: 'oneCell' });

    const nc = d.custos.length, np = d.percentuais.length;
    const hc = 16, c0 = hc + 1, tc = c0 + nc, hp = tc + 2, p0 = hp + 1, tp = p0 + np, rl = tp + 2, hb = rl + 2;
    const preco = '$B$12', meta = `$C$${hb + 1}`, rnd = `$C$${hb + 2}`, conv = `$C$${hb + 3}`;

    ws.mergeCells('B8:C8'); ws.getRow(8).height = 28;
    put('B8', d.nome, { size: 20, bold: true });
    put('D8', { formula: `IF(D${rl}="-","-",IF(D${rl}<0,"Prejuízo",IF(D${rl}+0.0005<${meta},"Abaixo da meta","Na meta")))`, result: statusTxt[d.status] }, { bold: true, color: C.white, align: 'center', fill: C[d.status] });
    ws.mergeCells('B9:D9');
    put('B9', 'Mude o preço ou os custos: lucro, margem e preço para a meta são recalculados.', { size: 10, color: C.mute });

    // a cor acompanha o resultado quando a planilha é alterada
    const cores = (ref, estilo) => ws.addConditionalFormatting({ ref, rules: [[`$D$8="Na meta"`, C.ok], [`$D$8="Abaixo da meta"`, C.warn], [`$D$8="Prejuízo"`, C.bad]].map(([x, c], i) => ({ type: 'expression', priority: i + 1, formulae: [x], style: estilo(c) })) });
    cores('D8', c => ({ fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF' + c } } }));
    cores('C12', c => ({ font: { color: { argb: 'FF' + c } } }));

    const card = (col, r, label, value, o = {}) => {
      const bg = o.bg || C.soft;
      put(col + r, label, { size: 10, color: C.mute, fill: bg }); put(col + (r + 1), value, { size: 15, bold: true, color: o.color, fill: bg, fmt: o.fmt || BRL });
      ws.getRow(r).height = 19; ws.getRow(r + 1).height = 26;
    };
    card('B', 11, 'Preço de venda', d.preco);
    card('C', 11, 'Margem sobre o preço', { formula: `D${rl}`, result: ok(d.margem) ? d.margem : '-' }, { fmt: PCT, color: C[d.status] });
    card('D', 11, 'Lucro', { formula: `C${rl}`, result: d.lucro });
    card('B', 13, 'Custos diretos', { formula: `C${tc}`, result: d.totalCustos });
    card('C', 13, 'Preço mínimo, sem lucro', f(`IF(D${tp}<1,C${tc}/(1-D${tp}),NA())`, d.minimo));
    card('D', 13, 'Preço para a meta', f(`IF(D${tp}+${meta}<1,ROUNDUP(ROUND(C${tc}/(1-D${tp}-${meta})/${rnd},6),0)*${rnd},NA())`, d.precoMeta), { bg: C.goldSoft, color: C.goldDeep });

    const head = (r, a, b = 'Valor', c = '% do preço') => { put('B' + r, a, { bold: true, color: 'E9C46A', fill: C.dark }); put('C' + r, b, { bold: true, color: C.white, fill: C.dark, align: 'right' }); put('D' + r, c, { bold: true, color: C.white, fill: C.dark, align: 'right' }); ws.getRow(r).height = 22 };
    const row = (r, a, b, c, o = {}) => { put('B' + r, a, { line: true, ...o }); put('C' + r, b, { line: true, align: 'right', fmt: BRL, ...o }); put('D' + r, c, { line: true, align: 'right', fmt: PCT, ...o }); ws.getRow(r).height = o.height || 19 };
    const share = v => d.preco > 0 ? v / d.preco : NaN, total = { bold: true, fill: C.goldSoft, line: false, height: 22 };
    head(hc, 'Custos diretos');
    d.custos.forEach((c, i) => row(c0 + i, c[0], c[1], f(`C${c0 + i}/${preco}`, share(c[1]))));
    row(tc, 'Total de custos diretos', nc ? { formula: `SUM(C${c0}:C${tc - 1})`, result: d.totalCustos } : 0, f(`C${tc}/${preco}`, share(d.totalCustos)), total);
    head(hp, 'Percentuais sobre o preço');
    d.percentuais.forEach((c, i) => row(p0 + i, c[0], { formula: `${preco}*D${p0 + i}`, result: d.preco * c[1] }, c[1]));
    row(tp, 'Total dos percentuais', { formula: `${preco}*D${tp}`, result: d.preco * d.soma }, np ? { formula: `SUM(D${p0}:D${tp - 1})`, result: d.soma } : 0, total);
    const neg = d.lucro < 0;
    row(rl, 'Lucro do pacote', { formula: `${preco}-C${tc}-C${tp}`, result: d.lucro }, f(`C${rl}/${preco}`, d.margem), { bold: true, size: 13, fill: neg ? C.bad : C.gold, color: neg ? C.white : '1A1405', line: false, height: 28 });
    ws.getCell('C' + rl).numFmt = '"R$" #,##0.00;-"R$" #,##0.00';
    head(hb, 'Parâmetros usados', '', '');
    [['Meta de margem', d.meta, PCT], ['Arredondar preço sugerido para', d.arred, BRL], ['Convidados', d.convidados > 0 ? d.convidados : 'Não informado', '#,##0'], ['Faturamento médio do mês', d.fat, BRL]].forEach((x, i) => { row(hb + 1 + i, x[0], x[1], '', {}); ws.getCell('C' + (hb + 1 + i)).numFmt = x[2] });
    row(hb + 5, 'Preço por convidado', f(`${preco}/${conv}`, d.convidados > 0 ? d.preco / d.convidados : NaN), '');
    ws.mergeCells(`B${hb + 7}:D${hb + 7}`); put('B' + (hb + 7), 'Grupo North Eventos · North Buffet', { size: 9, color: C.mute, align: 'center' });
    ws.pageSetup.printArea = `A1:E${hb + 7}`;

    download(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName(d, 'xlsx'));
  }
  window.Exportar = { pdf, excel };
})();
