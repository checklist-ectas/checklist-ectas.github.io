/* Leitura das listas de materiais da engenharia ECTAS (modelo padrão LME / LMH) a partir do PDF.
   Usa o pdf.js (pdfjsLib). Devolve o cabeçalho (cliente, obra, código do projeto, revisão), os itens
   e a cor de cada linha conforme a legenda do próprio PDF (novo, alterado, excluído, a definir). */
(function (raiz) {
  "use strict";
  const semAc = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  const ehNum = t => /^\d+([.,]\d+)?$/.test(String(t).trim());
  const LEGENDA = [["novo", /ITENS NOVOS/], ["alterado", /ITENS ALTERADOS/], ["excluido", /ITENS EXCLU/], ["definir", /ITENS A DEFINIR/]];

  // matriz 2D [a b c d e f]
  const mult = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const aplica = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

  // retângulos preenchidos da página, com a cor (0..255) e a posição em coordenadas do PDF (y para cima)
  async function retangulos(pag, pdfjs) {
    const ol = await pag.getOperatorList(), O = pdfjs.OPS, out = [];
    let ctm = [1, 0, 0, 1, 0, 0], cor = [0, 0, 0], pilha = [], caminho = [];
    const corDe = a => { const v = Array.from(a.length === 1 && typeof a[0] === "string" ? [] : a);
      if (typeof a === "string" || (a.length === 1 && typeof a[0] === "string")) { const h = String(a[0] || a).replace("#", ""); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
      return v.slice(0, 3).map(x => x <= 1 && v.every(y => y <= 1) ? Math.round(x * 255) : Math.round(x)); };
    for (let i = 0; i < ol.fnArray.length; i++) {
      const f = ol.fnArray[i], a = ol.argsArray[i];
      if (f === O.save) pilha.push([ctm, cor]);
      else if (f === O.restore) { const p = pilha.pop(); if (p) { ctm = p[0]; cor = p[1]; } }
      else if (f === O.transform) ctm = mult(ctm, a);
      else if (f === O.setFillRGBColor) cor = corDe(a);
      else if (f === O.setFillGray) cor = [0, 0, 0].map(() => Math.round(a[0] * 255));
      else if (f === O.constructPath) {
        const ops = a[0], args = a[1]; let k = 0;
        for (const op of ops) {
          if (op === O.rectangle) { const [x, y, w, h] = args.slice(k, k + 4); k += 4;
            const p1 = aplica(ctm, x, y), p2 = aplica(ctm, x + w, y + h);
            caminho.push({ x0: Math.min(p1[0], p2[0]), x1: Math.max(p1[0], p2[0]), y0: Math.min(p1[1], p2[1]), y1: Math.max(p1[1], p2[1]) }); }
          else if (op === O.moveTo || op === O.lineTo) { const p = aplica(ctm, args[k], args[k + 1]); k += 2; caminho.push({ pt: p }); }
          else if (op === O.curveTo) k += 6; else if (op === O.curveTo2 || op === O.curveTo3) k += 4;
        }
      }
      else if (f === O.fill || f === O.eoFill || f === O.fillStroke || f === O.eoFillStroke) {
        // retângulo direto ou polígono de 4 pontos (o Excel costuma desenhar as células assim)
        const pts = caminho.filter(c => c.pt).map(c => c.pt);
        caminho.filter(c => !c.pt).forEach(r => out.push({ ...r, cor }));
        if (pts.length >= 4) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); out.push({ x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), cor }); }
        caminho = [];
      }
      else if (f === O.endPath || f === O.stroke || f === O.closeStroke) caminho = [];
    }
    return out.filter(r => r.x1 - r.x0 > 2 && r.y1 - r.y0 > 2);
  }

  // textos da página agrupados em linhas (mesmo y)
  async function linhasDaPagina(pag) {
    const tc = await pag.getTextContent(), itens = [];
    for (const t of tc.items) { const s = String(t.str || "").trim(); if (!s) continue;
      itens.push({ s, x: t.transform[4], y: t.transform[5], w: t.width || 0 }); }
    itens.sort((a, b) => b.y - a.y || a.x - b.x);
    const linhas = [];
    for (const it of itens) { const l = linhas.find(l => Math.abs(l.y - it.y) < 2.5); if (l) l.itens.push(it); else linhas.push({ y: it.y, itens: [it] }); }
    linhas.forEach(l => l.itens.sort((a, b) => a.x - b.x));
    return linhas;
  }

  // colunas a partir do cabeçalho da tabela (ITEM | PROSYST/CÓDIGO | DESCRIÇÃO | FABRICANTE / MARCA | REFERÊNCIA | QTDE ... | UN)
  function acharCabecalho(linhas) {
    for (let i = 0; i < linhas.length; i++) {
      const txt = linhas[i].itens.map(t => semAc(t.s));
      if (txt[0] === "ITEM" && txt.some(t => /^DESCRI/.test(t))) {
        const ehCab = l => l.itens.every(t => /^(ITEM|PROSYST|CODIGO|DESCRI|FABRICANTE|MARCA|REFER|QTDE|ORIGINAL|ARREDOND|UN|UNIDADE)/.test(semAc(t.s)));
        const viz = linhas.filter(l => Math.abs(l.y - linhas[i].y) < 14 && (l === linhas[i] || ehCab(l)));   // cabeçalho pode ter duas linhas (QTDE / ORIGINAL)
        const todos = viz.flatMap(l => l.itens), cols = [], qt = [];
        for (const it of todos) {
          const t = semAc(it.s), cx = it.x + it.w / 2;
          let k = null;
          if (t === "ITEM") k = "n"; else if (t === "PROSYST" || /^CODIGO/.test(t)) k = "cod"; else if (/^DESCRI/.test(t)) k = "desc";
          else if (t === "FABRICANTE" || /^MARCA/.test(t)) k = "fab"; else if (/^REFER/.test(t)) k = "ref";
          else if (/^UN/.test(t)) k = "un";
          else if (/^QTDE|^ORIGINAL|^ARREDOND/.test(t)) { let g = qt.find(g => Math.abs(g.cx - cx) < 22); if (!g) qt.push(g = { cx, t: "" }); g.t += " " + t; continue; }
          if (k && !cols.some(c => c.k === k)) cols.push({ k, cx });
        }
        qt.sort((a, b) => a.cx - b.cx);
        if (qt.length === 1) cols.push({ k: "qtd", cx: qt[0].cx });
        else qt.forEach(g => cols.push({ k: /ARREDOND/.test(g.t) ? "qtd" : /ORIGINAL/.test(g.t) ? "orig" : "qtd", cx: g.cx }));
        cols.sort((a, b) => a.cx - b.cx);
        return { y: Math.min(...viz.map(l => l.y)), cols };
      }
    }
    return null;
  }
  // células de uma linha: Nº do item e código à esquerda, a descrição (o primeiro texto com letras) e,
  // à direita dela, cada texto na coluna de centro mais próximo
  function celulas(cols, itens) {
    const cel = {}, add = (k, v) => { cel[k] = cel[k] ? cel[k] + " " + v : v; };
    const dir = cols.filter(c => !["n", "cod", "desc"].includes(c.k));
    let i = 0;
    if (itens[i] && /^\d{1,4}$/.test(itens[i].s)) add("n", itens[i++].s);
    if (cols.some(c => c.k === "cod") && itens[i] && /^\d{1,8}$/.test(itens[i].s)) add("cod", itens[i++].s);
    if (itens[i]) { const d = itens[i++]; add("desc", d.s);
      const lim = dir.length ? dir[0].cx - 30 : Infinity;   // continuação da descrição na mesma linha
      while (itens[i] && itens[i].x + itens[i].w / 2 < lim && itens[i].x < d.x + d.w + 40 && /[A-Za-z]/.test(itens[i].s)) add("desc", itens[i++].s); }
    for (; i < itens.length; i++) { const it = itens[i], cx = it.x + it.w / 2; let m = null, d = Infinity;
      for (const c of dir) { const dd = Math.abs(c.cx - cx); if (dd < d) { d = dd; m = c; } }
      if (m) add(m.k, it.s); }
    return cel;
  }
  function valorRotulo(linhas, re) {
    for (const l of linhas) { const i = l.itens.findIndex(t => re.test(semAc(t.s)));
      if (i >= 0) { const r = l.itens.slice(i + 1).find(t => !/:$/.test(t.s.trim())); if (r) return r.s.trim(); } }
    return "";
  }

  async function lerLista(dados, nomeArquivo) {
    const pdfjs = raiz.pdfjsLib;
    const doc = await pdfjs.getDocument({ data: dados, isEvalSupported: false }).promise;
    const itens = [], avisos = [];
    let cab = null, legenda = [], info = {}, titulo = "";
    for (let p = 1; p <= doc.numPages; p++) {
      const pag = await doc.getPage(p);
      const linhas = await linhasDaPagina(pag), rets = await retangulos(pag, pdfjs);
      if (p === 1) {
        info = { cliente: valorRotulo(linhas, /^CLIENTE:?$/), obra: valorRotulo(linhas, /^OBRA:?$/), projeto: valorRotulo(linhas, /^CODIGO PROJETO:?$/),
          revisao: valorRotulo(linhas, /^REVISAO ATUAL:?$/), engenheiro: valorRotulo(linhas, /^ENG\.? ?(RESPONSAVEL|PROJETO):?$/) };
        const todos = linhas.flatMap(l => l.itens), t = todos.find(t => /^LISTA INFRA|^LISTA DE MATERIAL /.test(semAc(t.s))) || todos.find(t => /^LISTA (DE )?MATERIA/.test(semAc(t.s)));
        titulo = t ? t.s.trim() : "";
      }
      // legenda de cores: quadradinho colorido à esquerda do texto "ITENS NOVOS" etc.
      for (const l of linhas) for (const t of l.itens) { const s = semAc(t.s);
        for (const [k, re] of LEGENDA) if (re.test(s) && !legenda.some(x => x.k === k)) {
          const q = rets.filter(r => r.x1 <= t.x + 2 && r.y0 - 3 <= t.y && r.y1 + 3 >= t.y && !(r.cor[0] > 245 && r.cor[1] > 245 && r.cor[2] > 245))
            .sort((a, b) => b.x1 - a.x1)[0];
          if (q) legenda.push({ k, cor: q.cor });
        } }
      const c = acharCabecalho(linhas); if (c) cab = c;
      if (!cab) continue;
      const corpo = linhas.filter(l => !c || l.y < c.y - 1);
      for (const l of corpo) {
        const cel = celulas(cab.cols, l.itens);
        if (!cel.n || !/^\d{1,4}$/.test(cel.n.trim()) || !cel.desc) continue;
        if (cel.cod && !/^\d{1,8}$/.test(cel.cod.trim())) continue;
        const limpo = v => { v = String(v || "").trim(); return /^-+$/.test(v) ? "" : v; };
        const item = { n: cel.n.trim(), cod: limpo(cel.cod), desc: limpo(cel.desc), fab: limpo(cel.fab), ref: limpo(cel.ref),
          qtd: limpo(cel.qtd), orig: limpo(cel.orig), un: limpo(cel.un), pag: p, cor: "" };
        if (item.orig && item.qtd && item.orig === item.qtd) item.orig = "";
        // cor da linha: retângulo preenchido que cobre a linha na coluna da descrição
        const dx = (cab.cols.find(x => x.k === "desc") || cab.cols[0]).cx;
        const fundo = rets.filter(r => r.y0 - 1 <= l.y && r.y1 + 1 >= l.y + 3 && r.x0 <= dx && r.x1 >= dx && r.y1 - r.y0 < 40);
        for (const r of fundo) { const lg = legenda.find(g => g.cor.every((v, i) => Math.abs(v - r.cor[i]) <= 12)); if (lg) item.cor = lg.k; }
        if (!item.qtd) avisos.push({ n: item.n, msg: "sem quantidade" });
        else if (!ehNum(item.qtd)) avisos.push({ n: item.n, msg: `quantidade lida como “${item.qtd}”` });
        if (!item.un) avisos.push({ n: item.n, msg: "sem unidade" });
        itens.push(item);
      }
    }
    const nm = semAc(nomeArquivo || "");
    const tipo = /LME/.test(nm) || /ELETRIC/.test(semAc(titulo)) ? "LME" : /LMH/.test(nm) || /HIDRAUL/.test(semAc(titulo)) ? "LMH" : "";
    // itens repetidos ou fora de ordem
    const vistos = {}; itens.forEach(i => { if (vistos[i.n]) avisos.push({ n: i.n, msg: "número de item repetido" }); vistos[i.n] = 1; });
    return { tipo, titulo, info, itens, avisos, legenda: legenda.map(l => l.k), paginas: doc.numPages };
  }
  raiz.LerListaPdf = lerLista;
  if (typeof module !== "undefined") module.exports = lerLista;
})(typeof window !== "undefined" ? window : globalThis);
