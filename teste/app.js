/* Checklist de Pré-Instalação ECTAS - app de campo · VERSÃO DE TESTE
   Login do Diário de Obra, verificação final por partes ("Tudo conforme"), N/A e conferência
   das listas de materiais da engenharia. Dados separados do app oficial (chaves "ckt-").
   Funciona sem internet: tudo fica salvo no celular e é enviado à central
   (Google Apps Script, ver central-Code.gs.txt) assim que houver conexão. */
"use strict";
const CENTRAL = window.CENTRAL || { url: "" };
const DIARIO = window.DIARIO || { url: "", chave: "" };
const STATUS = ["Pendente", "Em andamento", "Concluído", "Não aplicável"];
const ROTULO = { "Pendente": "Pendente", "Em andamento": "Em andamento", "Concluído": "Concluído", "Não aplicável": "Não se aplica" };
const PARTES = ["Cliente", "ECTAS", "Terceiro"];
const SITUACOES = ["Em pré-instalação", "Mobilizada", "Instalação concluída", "Suspensa", "Cancelada"];
const ITENS_PADRAO = [["CIV-01", "Civil", "Bases para os tanques (cotas de nível conforme Guia Civil)", "Mobilização", "Guia Civil"], ["CIV-02", "Civil", "Base para os filtros pressurizados conforme Guia Civil", "Mobilização", "Guia Civil"], ["CIV-03", "Civil", "Base dos sopradores", "Mobilização", "Guia Civil"], ["CIV-04", "Civil", "Base das bombas", "Mobilização", "Guia Civil"], ["CIV-05", "Civil", "Base do painel elétrico", "Mobilização", "Guia Civil"], ["CIV-06", "Civil", "Base para a válvula automática dentro da casa de operação", "Mobilização", "Guia Civil"], ["CIV-07", "Civil", "Construção da casa de operação", "Mobilização", "Guia Civil"], ["CIV-08", "Civil", "Suportes de tubulações", "Montagem", "Guia Civil"], ["CIV-09", "Civil", "Concretagem da calha Parshall", "Montagem", "Guia Civil"], ["CIV-10", "Civil", "Bases de escadas", "Montagem", "Guia Civil"], ["CIV-11", "Civil", "Escada do distribuidor de vazão", "Montagem", "Guia Civil"], ["CIV-12", "Civil", "Bacia de contenção dos químicos", "Start-up", "Guia Civil"], ["CIV-13", "Civil", "Demais itens descritos no Guia Civil (detalhar nas observações)", "Montagem", "Guia Civil"], ["ELE-01", "Elétrica", "Disponibilidade de energia elétrica para a equipe de instalação", "Mobilização", ""], ["ELE-02", "Elétrica", "Caixas de passagem elétrica e dutos corrugados enterrados executados", "Montagem", "Projeto elétrico"], ["ELE-03", "Elétrica", "Alimentação elétrica para o painel de comando conforme projeto", "Testes", "Projeto elétrico"], ["MAT-01", "Materiais", "Materiais das listas disponíveis no local", "Mobilização", "Listas de materiais"], ["MAT-02", "Materiais", "Compra do meio filtrante para os filtros", "Montagem", "Lista de materiais"], ["MAT-03", "Materiais", "Itens dos filtros: crepinas superior e inferior e demais conexões", "Montagem", "Lista de materiais"], ["MON-01", "Montagem", "Posicionamento dos tanques", "Mobilização", ""], ["TES-01", "Testes", "Disponibilidade de água para testes (preferencialmente com caminhão-pipa)", "Testes", ""], ["STA-01", "Start-up", "Insumos para start-up", "Start-up", ""], ["SEG-01", "Segurança", "Integração de segurança e documentação de acesso da equipe liberadas", "Mobilização", "Exigências do cliente / NRs"], ["CIV-14", "Civil", "Acesso ao local liberado para caminhão e guindaste", "Mobilização", ""], ["CIV-15", "Civil", "Área para armazenamento de materiais e apoio da equipe", "Mobilização", ""], ["CIV-16", "Civil", "Tubulação de chegada do efluente bruto até o ponto de interligação", "Start-up", "Projeto hidráulico"], ["CIV-17", "Civil", "Ponto de lançamento do efluente tratado executado", "Start-up", "Projeto hidráulico"], ["PLA-01", "Planejamento", "Analise de projetos executivos e 3D", "Mobilização", "Projeto hidráulico"], ["PLA-02", "Planejamento", "Definição de equipe para obra", "Mobilização", ""], ["PLA-03", "Planejamento", "Confirmação do envio dos documentos com RH", "Mobilização", ""], ["PLA-04", "Planejamento", "Solicitação de carro ECTAS ou locação", "Mobilização", ""], ["PLA-05", "Planejamento", "Solicitação de hotel", "Mobilização", ""], ["PLA-06", "Planejamento", "Solicitação de passagem aérea (se aplicável)", "Mobilização", ""], ["PLA-07", "Planejamento", "Solicitação da diária", "Mobilização", ""], ["PLA-08", "Planejamento", "Reunião com a equipe de instalação", "Mobilização", ""], ["PLA-09", "Planejamento", "Reunião de alinhamento com cliente", "Mobilização", ""], ["PLA-10", "Planejamento", "Projetos impressos e placas de identificação", "Mobilização", ""], ["PLA-11", "Planejamento", "Criação do grupo no WhatsApp com as informações da obra", "Mobilização", ""], ["PLA-12", "Planejamento", "Conferencia das ferramentas e equipamentos", "Mobilização", ""]].map(r => ({ codigo: r[0], categoria: r[1], item: r[2], etapa: r[3], referencia: r[4], ativo: true }));

/* ---------- estado salvo no celular ---------- */
const ler = (k, pad) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? pad : v; } catch (e) { return pad; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast("Memória do celular cheia. Sincronize e libere espaço."); } };
let E = ler("ckt-estado", { obras: {}, itens: null, ultimaSync: null, planilha: "" });   // última cópia da central
let P = ler("ckt-pend", { obras: {}, itens: {}, mat: {} }); if (!P.mat) P.mat = {};                                        // alterações ainda não enviadas
let C = ler("ckt-config", { token: "", autor: "" });
let LK = ler("ckt-obras-link", {});                                                      // obras recebidas por link do supervisor
const salvarLK = () => gravar("ckt-obras-link", LK);
const salvarE = () => gravar("ckt-estado", E), salvarP = () => gravar("ckt-pend", P), salvarC = () => gravar("ckt-config", C);
const UI = { abrirUnica: true, rota: { v: "lista" }, filtro: "ativas", busca: "", filtroItens: "todos", abertos: new Set(), sinc: false, sincMsg: "", sincErro: false, instalar: null };

/* ---------- fotos (IndexedDB) ---------- */
let dbp = null;
function idb() {
  if (!dbp) dbp = new Promise((ok, no) => { const q = indexedDB.open("checklist-ectas-teste", 1); q.onupgradeneeded = () => q.result.createObjectStore("fotos"); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  return dbp;
}
async function fGet(k) { const d = await idb(); return new Promise(ok => { const r = d.transaction("fotos").objectStore("fotos").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); }
async function fPut(k, v) { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction("fotos", "readwrite"); t.objectStore("fotos").put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); }
async function fDel(k) { const d = await idb(); return new Promise(ok => { const t = d.transaction("fotos", "readwrite"); t.objectStore("fotos").delete(k); t.oncomplete = ok; t.onerror = ok; }); }
async function fPendentes() { const d = await idb(); return new Promise(ok => { const out = []; const c = d.transaction("fotos").objectStore("fotos").openCursor();
  c.onsuccess = () => { const cur = c.result; if (!cur) return ok(out); if (String(cur.key).startsWith("l:") && cur.value && cur.value.pendente) out.push({ key: cur.key, ...cur.value }); cur.continue(); }; c.onerror = () => ok(out); }); }

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const h = (tag, a = {}, ...kids) => { const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) { if (v == null || v === false) continue;
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "text") e.textContent = v; else e.setAttribute(k, v === true ? "" : v); }
  for (const k of kids.flat()) { if (k == null || k === false) continue; e.append(k.nodeType ? k : document.createTextNode(String(k))); }
  return e; };
const hoje = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fmt = d => d ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : "";
const dias = (a, b) => Math.round((new Date(a + "T12:00") - new Date(b + "T12:00")) / 864e5);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
function toast(m) { const t = h("div", { class: "toast", role: "status", text: m }); document.body.append(t); setTimeout(() => t.remove(), 2800); }

/* ---------- regras (as mesmas da planilha) ---------- */
const itensAtivos = o => ((o && o.itens && o.itens.length) ? o.itens : (E.itens && E.itens.length ? E.itens : ITENS_PADRAO)).filter(i => i.ativo !== false);
const reg = (o, c) => (o.checklist || {})[c] || {};
const stOf = (o, c) => reg(o, c).status || "Pendente";
function prazo(r) { const s = r.status || "Pendente";
  if (s === "Não aplicável") return null;
  if (s === "Concluído") { if (!r.prev || !r.concl) return null; return r.concl <= r.prev ? { t: "No prazo", c: "p-ok" } : { t: "Concluído com atraso", c: "p-warn" }; }
  if (!r.prev) return { t: "Sem data prevista", c: "p-na" };
  return r.prev < hoje() ? { t: "Atrasado " + dias(hoje(), r.prev) + "d", c: "p-bad" } : { t: "Prazo " + fmt(r.prev), c: "p-na" }; }
function resumo(o) { let apl = 0, conc = 0, pendMob = 0, atras = 0;
  for (const it of itensAtivos(o)) { const r = reg(o, it.codigo), s = r.status || "Pendente";
    if (s !== "Não aplicável") apl++; if (s === "Concluído") conc++;
    if (it.etapa === "Mobilização" && s !== "Concluído" && s !== "Não aplicável") pendMob++;
    if (s !== "Concluído" && s !== "Não aplicável" && r.prev && r.prev < hoje()) atras++; }
  const lib = o.dataRealMob ? { t: "MOBILIZADA", c: "p-mob" } : pendMob === 0 ? { t: "LIBERADA", c: "p-ok" } : { t: "NÃO LIBERADA", c: "p-bad" };
  return { apl, conc, pendMob, atras, pct: apl ? conc / apl : 0, lib }; }

/* obra como o celular a vê: cópia da central + alterações locais ainda não enviadas */
function obraView(id) {
  const base = E.obras[id] || (!CENTRAL.url && LK[id] && LK[id]._cod === C.token ? LK[id] : null), loc = null;
  if (!base && !loc) return null;
  const o = { ...(base || {}), ...(loc || {}), id, checklist: { ...((base || {}).checklist || {}) } };
  for (const p of Object.values(P.itens)) if (p.obra === id) o.checklist[p.cod] = { ...(o.checklist[p.cod] || {}), ...p.dados };
  return o; }
const minhaLK = () => CENTRAL.url ? [] : Object.keys(LK).filter(id => LK[id]._cod === C.token);
const idsObras = () => [...new Set([...Object.keys(E.obras), ...minhaLK()])];
const nPend = () => Object.keys(P.obras).length + Object.keys(P.itens).length + Object.keys(P.mat || {}).length;

/* ---------- alterações ---------- */
function alterarItem(obra, cod, patch) {
  const ov = obraView(obra);
  if (enviado(ov)) { toast("Checklist já enviado ao supervisor. Só muda se ele devolver para correção."); return; }
  const it = itensAtivos(ov).find(i => i.codigo === cod);
  if (it && travado(ov, it)) { toast("Na correção, só os itens devolvidos pelo supervisor podem ser alterados."); return; }
  const atual = reg(ov, cod);
  const dados = { ...atual, ...patch, em: new Date().toISOString(), por: C.autor || "" };
  if (marcadoRev(atual)) dados.rev = "corrigido";
  P.itens[obra + "|" + cod] = { obra, cod, dados }; salvarP(); render(); agendarSync(); }
function alterarObra(id, dados) {
  P.obras[id] = { ...(P.obras[id] || {}), ...dados, id, em: new Date().toISOString(), por: C.autor || "" }; salvarP(); agendarSync(); }

/* ---------- central ---------- */
async function api(corpo) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 45000);
  try {
    const r = await fetch(CENTRAL.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...corpo, token: C.token }), signal: ctl.signal });
    const j = await r.json();
    if (!j.ok && j.erro === "codigo") { const e = new Error("codigo"); e.codigo = true; throw e; }
    if (!j.ok) throw new Error(j.erro || "erro da central");
    return j;
  } finally { clearTimeout(t); } }
let timerSync = null, deNovo = false;
function agendarSync() { clearTimeout(timerSync); timerSync = setTimeout(sincronizar, 1500); }
function setSync(msg, erro) { UI.sincMsg = msg; UI.sincErro = !!erro; pintarSync(); }
function pintarSync() {
  const el = $("#sync"); if (!el) return; el.className = "sync wrap" + (UI.sincErro ? " erro" : "");
  const n = nPend();
  el.replaceChildren(...[h("span", { text: UI.sincMsg + (CENTRAL.url && n && !UI.sinc ? ` · ${n} a enviar` : "") }),
    CENTRAL.url && !UI.sinc ? h("button", { onclick: () => sincronizar() }, "Sincronizar") : null].filter(Boolean)); }
async function sincronizar() {
  if (!CENTRAL.url) { setSync("Salvo neste celular. Envie o PDF ou o Excel ao supervisor."); return; }
  if (!C.token) return;
  if (UI.sinc) { deNovo = true; return; }
  if (!navigator.onLine) { setSync("Sem internet. As alterações ficam no celular.", true); return; }
  UI.sinc = true; setSync("Sincronizando…");
  try {
    // 1. fotos novas
    for (const f of await fPendentes()) {
      const r = await api({ acao: "foto", obra: f.obra, item: f.cod, b64: f.dataUrl.split(",")[1] });
      await fPut("d:" + r.id, { dataUrl: f.dataUrl }); await fDel(f.key);
      trocarFoto(f.obra, f.cod, f.key, "d:" + r.id);
    }
    // 2. obras
    if (Object.keys(P.obras).length) { P.obras = {}; salvarP(); }   // obras são cadastradas só pelo supervisor
    // 3. itens (fotos ainda não enviadas ficam para a próxima rodada)
    const pi = Object.entries(P.itens).filter(([, v]) => !(v.dados.fotos || []).some(f => f.startsWith("l:")));
    if (pi.length) { await api({ acao: "salvarItens", mudancas: pi.map(([, v]) => v) });
      for (const [k, v] of pi) if (P.itens[k] === v) delete P.itens[k]; salvarP(); }
    // 3b. conferência das listas de materiais
    for (const [uid, conf] of Object.entries(P.mat || {})) {
      try { await api({ acao: "salvarConferencia", uid, conferencia: conf }); } catch (e) { if (e.codigo) throw e; toast(e.message); }
      if (P.mat[uid] === conf) delete P.mat[uid]; salvarP(); }
    // 4. traz tudo da central
    const r = await api({ acao: "carregar" });
    const obras = {}; for (const o of r.obras || []) obras[o.id] = o;
    const novas = Object.keys(obras).filter(id => E.ultimaSync && !E.obras[id]);
    if (novas.length) toast(novas.length === 1 ? "Nova obra para você: " + novas[0] : novas.length + " obras novas para você");
    E = { obras, itens: (r.itens && r.itens.length) ? r.itens : E.itens, ultimaSync: new Date().toISOString(), planilha: r.planilha || "", hoje: r.hoje || "" }; salvarE();
    setSync("Sincronizado às " + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    abrirObraUnica();
  } catch (e) {
    if (e.codigo) { C.token = ""; salvarC(); setSync("Sessão encerrada. Entre de novo com o usuário do Diário de Obra.", true); }
    else setSync("Sem conexão com a central. As alterações ficam no celular.", true);
  } finally { UI.sinc = false; pintarSync(); render(); if (deNovo) { deNovo = false; agendarSync(); } } }
function trocarFoto(obra, cod, de, para) {
  const k = obra + "|" + cod;
  if (P.itens[k]) P.itens[k].dados.fotos = (P.itens[k].dados.fotos || []).map(f => f === de ? para : f);
  else { const r = reg(obraView(obra) || {}, cod); if ((r.fotos || []).includes(de)) P.itens[k] = { obra, cod, dados: { ...r, fotos: r.fotos.map(f => f === de ? para : f) } }; }
  salvarP(); }
addEventListener("online", () => sincronizar());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") sincronizar(); });
setInterval(() => { if (nPend() || (CENTRAL.url && C.token && document.visibilityState === "visible")) sincronizar(); }, 60000);   // obras novas aparecem sozinhas

/* ---------- navegação ---------- */
function lerHash() { const x = decodeURIComponent(location.hash.slice(1));
  if (x.startsWith("obra-")) return { v: "obra", id: x.slice(5) };
  if (x.startsWith("o=")) { try { localStorage.setItem("ckt-link", x.slice(2)); } catch (e) { } history.replaceState(null, "", location.pathname); setTimeout(processarLink, 0); return { v: "lista" }; }
  if (x === "config") return { v: "config" };
  return { v: "lista" }; }
function ir(hash) { if ((location.hash || "#") === "#" + hash) { UI.rota = lerHash(); render(); } else location.hash = hash; scrollTo(0, 0); }
addEventListener("hashchange", () => { UI.rota = lerHash(); render(); scrollTo(0, 0); });

function topo(titulo, sub, voltar, acoes = []) {
  $("#h-titulo").textContent = titulo; $("#h-sub").textContent = sub || "";
  const b = $("#b-voltar"); b.hidden = voltar == null; b.onclick = () => ir(voltar || "");
  $("#logo-box").hidden = voltar != null;
  document.querySelectorAll(".top .acao").forEach(x => x.remove());
  for (const a of acoes) { a.classList.add("acao"); $(".top").append(a); } }

/* ---------- telas ---------- */
let sujo = false;
function render() {
  const ae = document.activeElement;
  if (ae && ae.id !== "busca" && $("#main").contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.type !== "file") { sujo = true; return; }
  sujo = false; $("#fab").replaceChildren(); pintarSync();
  if (!C.token) return telaEntrada();
  const r = UI.rota;
  if (r.v === "obra") return telaObra(r.id);
  if (r.v === "config") return telaConfig();
  return telaLista(); }
document.addEventListener("focusout", () => setTimeout(() => { if (sujo) render(); }, 0));

function telaEntrada() {
  topo("Checklist ECTAS", "Entrar com o usuário do Diário de Obra");
  const msg = h("p", { class: "meta", id: "ent-msg" });
  const f = h("form", { class: "card ent", onsubmit: async e => { e.preventDefault();
      const usuario = $("#e-nome").value.trim().toLowerCase(), senha = $("#e-cod").value;
      if (!usuario || !senha) { msg.textContent = "Digite o usuário e a senha do Diário de Obra."; return; }
      if (!navigator.onLine) { msg.textContent = "Sem internet agora. Conecte-se para entrar."; return; }
      msg.textContent = "Entrando…";
      try {
        const rd = await fetch(DIARIO.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ acao: "login", usuario, senha, chave: DIARIO.chave }) }).then(x => x.json());
        if (!rd.ok) { msg.textContent = rd.erro || "Usuário ou senha incorretos."; return; }
        const r = await fetch(CENTRAL.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ acao: "loginDiario", tokenDiario: rd.token }) }).then(x => x.json());
        if (!r.ok) { msg.textContent = r.erro === "sessao_diario" ? "Não consegui confirmar o login. Tente de novo." : (r.erro || "Não consegui entrar."); return; }
        if (C.usuario !== r.usuario.login) { E = { obras: {}, itens: E.itens, ultimaSync: null, planilha: "" }; salvarE(); }
        const destino = UI.rota.v === "obra" ? "obra-" + UI.rota.id : "";
        C = { token: r.token, autor: r.usuario.nome, usuario: r.usuario.login }; salvarC(); UI.abrirUnica = !destino; ir(destino); sincronizar();
      } catch (err) { msg.textContent = "Sem conexão com a central. Tente de novo."; } } },
    h("h2", { text: "Entrar" }),
    h("p", { class: "meta", text: "Use o mesmo usuário e a mesma senha do Diário de Obra. Você vê só as obras em que é o responsável de campo." }),
    h("label", { class: "f" }, "Usuário", h("input", { id: "e-nome", required: true, autocomplete: "username", autocapitalize: "none", spellcheck: "false", value: C.usuario || "" })),
    h("label", { class: "f" }, "Senha", h("input", { id: "e-cod", type: "password", required: true, autocomplete: "current-password" })),
    h("button", { class: "btn", type: "submit" }, "Entrar"), msg,
    h("p", { class: "meta", style: "margin:0", text: "Esqueceu a senha? Peça ao supervisor para redefinir no Painel do Diário." }));
  $("#main").replaceChildren(f); }

function avisoInstalar() { return null;
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return null;
  try { if (+localStorage.getItem("ckt-instalar-nao") > Date.now()) return null; } catch (e) { }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (!UI.instalar && !ios) return null;
  return h("div", { class: "card instalar" }, h("img", { src: "../icon-192.png", alt: "" }),
    h("div", { class: "grow" }, h("b", { text: "Instale no celular" }), h("div", { class: "meta", text: ios ? "No Safari: Compartilhar > Adicionar à Tela de Início." : "Fica com ícone na tela inicial e funciona sem internet." })),
    UI.instalar ? h("button", { class: "btn", style: "padding:10px 12px", onclick: async () => { UI.instalar.prompt(); await UI.instalar.userChoice; UI.instalar = null; render(); } }, "Instalar") : null,
    h("button", { class: "more", onclick: () => { try { localStorage.setItem("ckt-instalar-nao", Date.now() + 7 * 864e5); } catch (e) { } render(); } }, "Agora não")); }
addEventListener("beforeinstallprompt", e => { e.preventDefault(); UI.instalar = e; render(); });

/* ---------- obras recebidas por link do supervisor ---------- */
const b64u = { de: t => { const s = t.replace(/-/g, "+").replace(/_/g, "/"); return Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0)); } };
async function abrirPacote(pac, codigo) {   // o link da obra vem cifrado com o código pessoal do técnico
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(codigo), "PBKDF2", false, ["deriveKey"]);
  const chave = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64u.de(pac.s), iterations: 150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const txt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64u.de(pac.i) }, chave, b64u.de(pac.c));
  return JSON.parse(new TextDecoder().decode(txt)); }
async function processarLink() {
  let cod = null; try { cod = localStorage.getItem("ckt-link"); } catch (e) { }
  if (!cod || !C.token) return;
  try { localStorage.removeItem("ckt-link"); } catch (e) { }
  let pac; try { pac = JSON.parse(new TextDecoder().decode(b64u.de(cod))); } catch (e) { toast("Link de obra inválido. Peça um novo link ao supervisor."); return; }
  let o; try { o = await abrirPacote(pac, C.token); }
  catch (e) { telaBloqueada(pac.t); return; }
  const id = String(o.id || "").toUpperCase(); if (!/^[A-Z0-9-]+$/.test(id)) { toast("Link de obra inválido."); return; }
  if (Array.isArray(o.itens)) o.itens = o.itens.map(r => ({ codigo: r[0], categoria: r[1], item: r[2], etapa: r[3] || "Mobilização", referencia: r[4] || "", ativo: true }));
  LK[id] = { ...(LK[id] || {}), ...o, id, _cod: C.token };
  if (o.analise === "Devolvido") delete LK[id].enviadoCampo;   // supervisor devolveu para correção
  salvarLK(); toast("Obra " + id + " liberada para você"); ir("obra-" + id); }
function telaBloqueada(tecnico) {
  topo("Checklist de Pré-Instalação", "Obra não liberada", "");
  $("#main").replaceChildren(h("div", { class: "card vazio" }, h("h2", { text: "Esta obra não está liberada para você" }),
    h("p", { text: tecnico ? `Ela foi liberada para ${tecnico}. Se a obra deveria ser sua, peça ao supervisor para trocar o técnico responsável.` : "Peça ao supervisor para liberar a obra para você." }))); }

// Ao entrar, se o técnico tem uma só obra liberada, o checklist dela abre direto.
function obrasAtivas() { return idsObras().map(obraView).filter(o => o && !["Instalação concluída", "Cancelada"].includes(o.situacao)); }
function abrirObraUnica() {
  if (!UI.abrirUnica || !C.token || UI.rota.v !== "lista") return;
  const at = obrasAtivas(); if (!at.length) return;
  UI.abrirUnica = false; if (at.length === 1) ir("obra-" + at[0].id); }
function telaLista() {
  if (UI.abrirUnica && obrasAtivas().length === 1) { abrirObraUnica(); return; }
  topo("Checklist de Pré-Instalação", (C.autor ? C.autor + " · " : "") + "Minhas obras", null,
    [CENTRAL.url ? h("button", { onclick: () => sincronizar() }, UI.sinc ? "Atualizando…" : "Atualizar") : null, h("button", { onclick: () => ir("config") }, "Mais")].filter(Boolean));
  const kids = [avisoInstalar(),
    idsObras().length > 3 ? h("input", { class: "busca", id: "busca", type: "search", placeholder: "Buscar obra, cliente ou cidade", value: UI.busca, oninput: e => { UI.busca = e.target.value; desenharLista(); } }) : null,
    h("div", { id: "lista", style: "display:flex;flex-direction:column;gap:10px" })];
  $("#main").replaceChildren(...kids.filter(Boolean)); desenharLista(); }
function desenharLista() {
  const box = $("#lista"); if (!box) return;
  const q = UI.busca.trim().toLowerCase();
  const todas = idsObras().map(obraView).filter(o => o && !["Instalação concluída", "Cancelada"].includes(o.situacao));
  if (!todas.length) { box.replaceChildren(h("div", { class: "vazio" }, h("h2", { text: "Nenhuma obra para conferir" }),
    h("p", { text: CENTRAL.url ? (E.ultimaSync ? "Nenhuma obra liberada para você no momento. Quando o supervisor vincular uma obra a você, ela aparece aqui." : "Conecte-se à internet para receber as obras cadastradas pelo supervisor.")
      : "As obras são cadastradas pelo supervisor. Toque no link da obra que ele enviar pelo WhatsApp e ela aparece aqui." }))); return; }
  const lista = todas.filter(o => !q || [o.id, o.nome, o.cliente, o.cidade].join(" ").toLowerCase().includes(q))
    .sort((a, b) => (a.previsaoMob || "9999").localeCompare(b.previsaoMob || "9999"));
  box.replaceChildren(...lista.map(o => { const r = resumoCampo(o);
    return h("button", { class: "card obra", onclick: () => ir("obra-" + o.id) },
      h("div", { class: "row" }, h("span", { class: "code", text: o.id }), h("span", { class: "grow" }),
        !planejamento(o).liberada ? h("span", { class: "pill p-na", text: "Aguardando autorização" })
          : (() => { const e = etapaEnvio(o); return e ? h("span", { class: "pill " + e.c, text: e.t }) : h("span", { class: "pill " + (r.vazio ? "p-warn" : "p-mob"), text: r.vazio ? r.vazio + " sem resposta" : "Pronto para enviar" }); })()),
      h("h3", { text: o.nome || "(sem nome)" }), h("div", { class: "meta", text: [o.cliente, o.cidade].filter(Boolean).join(" · ") }),
      h("div", { class: "prog" }, h("i", { style: `width:${Math.round(r.pct * 100)}%` })),
      h("div", { class: "row meta" }, h("span", { text: `${r.resp} de ${r.total} respondidos · ${r.sim} Sim · ${r.nao} Não` + (r.na ? ` · ${r.na} N/A` : "") }), h("span", { class: "grow" }),
        o.previsaoMob ? h("span", { text: "Mobilização " + fmt(o.previsaoMob) }) : null)); })); }

/* Planejamento é do supervisor: o campo só é liberado com todo o planejamento Sim ou Não se aplica */
const semAc = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const ehPlanejamento = it => semAc(it.categoria) === "planejamento";
// O técnico confere só os itens de "Campo": planejamento, itens do cliente para a mobilização e materiais ficam com o supervisor.
const quemConfere = it => { const q = semAc(it.quem);
  if (q === "supervisor" || q === "cliente") return "Supervisor"; if (q === "campo" || q === "tecnico") return "Campo";
  return (ehPlanejamento(it) || semAc(it.etapa || "Mobilização") === "mobilizacao" || semAc(it.categoria) === "materiais") ? "Supervisor" : "Campo"; };
const itensCampo = o => itensAtivos(o).filter(it => quemConfere(it) === "Campo");
function planejamento(o) { const its = itensAtivos(o).filter(ehPlanejamento);
  const ok = its.filter(it => ["Concluído", "Não aplicável"].includes(reg(o, it.codigo).status)).length;
  return { total: its.length, ok, liberada: !!o.liberadoCampo }; }   // liberada só com a autorização enviada pelo supervisor
/* Envio ao supervisor: depois de enviado o checklist fica só para leitura, até o supervisor devolver */
const enviado = o => !!(o && o.enviadoCampo);
const dataHora = t => t ? new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const PARTES_RESOLVE = ["Cliente", "ECTAS", "Terceiro"];
const faltaNoNao = r => resposta(r) !== "nao" ? [] : [!r.parte && "quem resolve", !r.prev && "prazo", !(r.fotos || []).length && "foto"].filter(Boolean);
const marcadoRev = r => r.rev === "corrigir" || r.rev === "corrigido";
const emCorrecao = o => !enviado(o) && o.analise === "Devolvido" && itensCampo(o).some(it => marcadoRev(reg(o, it.codigo)));
const travado = (o, it) => enviado(o) || (emCorrecao(o) && !marcadoRev(reg(o, it.codigo)));
function etapaEnvio(o) {
  if (o.analise === "Aprovado" && enviado(o)) return { t: "Validado pelo supervisor", c: "p-ok" };
  if (enviado(o)) return { t: "Enviado · em análise", c: "p-mob" };
  if (o.analise === "Devolvido") return { t: "Devolvido para correção", c: "p-bad" };
  return null; }
/* Lista de checagem: Sim = "Concluído", Não = "Pendente", N/A = "Não aplicável" (status da planilha), sem resposta = vazio */
const resposta = r => r.status === "Concluído" ? "sim" : r.status === "Não aplicável" ? "na" : r.status ? "nao" : "";
function resumoCampo(o) { let sim = 0, nao = 0, na = 0, total = 0, mob = 0;
  for (const it of itensCampo(o)) { const r = reg(o, it.codigo); total++;
    const v = resposta(r); if (v === "sim") sim++; else if (v === "na") na++; else { if (v === "nao") nao++; if (it.etapa === "Mobilização") mob++; } }
  const resp = sim + nao + na;
  return { sim, nao, na, resp, vazio: total - resp, total, mob, conf: sim, pct: total ? resp / total : 0 }; }

/* ---------- obra: verificação final por partes + listas de materiais ---------- */
const somaDias = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
function alterarVarios(obra, lista) {   // lista: [[cod, patch]]
  const ov = obraView(obra); if (enviado(ov)) { toast("Verificação já enviada ao supervisor."); return; }
  for (const [cod, patch] of lista) { const it = itensAtivos(ov).find(i => i.codigo === cod); if (it && travado(ov, it)) continue;
    const atual = reg(ov, cod), dados = { ...atual, ...patch, em: new Date().toISOString(), por: C.autor || "" };
    if (marcadoRev(atual)) dados.rev = "corrigido";
    P.itens[obra + "|" + cod] = { obra, cod, dados }; }
  salvarP(); render(); agendarSync(); }
const naSugerido = (o, it) => (o.naAuto || {})[it.codigo] || "";

function telaObra(id) {
  const o = obraView(id);
  if (!o) { topo("Obra", "", ""); $("#main").replaceChildren(h("div", { class: "vazio" }, UI.sinc ? h("h2", { text: "Buscando a obra…" }) : h("h2", { text: "Obra não encontrada" }),
    UI.sinc ? null : h("p", { text: "Esta obra não está com você, ou ainda não chegou. Confira com o supervisor." }))); return; }
  topo(o.nome || o.id, o.id, "");
  const listas = (o.listas || []).filter(l => l.enviadaEm);
  if (!UI.abaObra || UI.abaObraDe !== o.id) { UI.abaObra = "verif"; UI.abaObraDe = o.id; }
  const ag = o.agenda || {}, hj = E.hoje || hoje();
  const kids = [];
  if (ag.fim) kids.push(h("div", { class: "notice" + (hj >= ag.fim && !enviado(o) ? " erro" : ""), text: hj >= ag.fim && !enviado(o)
    ? `Último dia na obra pela Agenda (${fmt(ag.fim)}). Faça a verificação final antes de sair.` : `Equipe na obra pela Agenda: ${fmt(ag.ini)} a ${fmt(ag.fim)}.` }));
  if (listas.length) kids.push(h("div", { class: "chips abas", role: "tablist" },
    [["verif", "Verificação final" + (enviado(o) ? " ✓" : "")], ["mat", "Materiais " + listas.filter(l => l.conferidoEm).length + "/" + listas.length]].map(([k, t]) =>
      h("button", { class: "chip", role: "tab", "aria-selected": String(UI.abaObra === k), "aria-pressed": String(UI.abaObra === k), onclick: () => { UI.abaObra = k; render(); scrollTo(0, 0); } }, t))));
  if (UI.abaObra === "mat" && listas.length) { kids.push(...telaMateriais(o, listas)); $("#main").replaceChildren(...kids); return; }
  if (!planejamento(o).liberada) { kids.push(h("div", { class: "card vazio" }, h("h2", { text: "Aguardando a autorização do supervisor" }),
      h("p", { text: "O supervisor ainda está confirmando os itens com o cliente. Quando ele autorizar, a verificação desta obra aparece aqui." }),
      h("button", { class: "btn sec", style: "margin:8px auto 0", onclick: () => sincronizar() }, "Verificar de novo")));
    $("#main").replaceChildren(...kids); return; }
  kids.push(...telaVerificacao(o));
  $("#main").replaceChildren(...kids); }

function telaVerificacao(o) {
  const its = itensCampo(o), cats = [...new Set(its.map(i => i.categoria))], r = resumoCampo(o), est = etapaEnvio(o), corr = emCorrecao(o);
  const out = [];
  if (enviado(o)) out.push(h("div", { class: "notice " + (o.analise === "Aprovado" ? "ok" : ""), text: o.analise === "Aprovado"
    ? `Verificação validada pelo supervisor em ${dataHora(o.analiseEm)}.` + (o.analiseObs ? " Comentário: " + o.analiseObs : "")
    : `Verificação enviada ao supervisor em ${dataHora(o.enviadoCampo)}. Aguardando a análise.` }));
  else if (o.analise === "Devolvido") out.push(h("div", { class: "notice erro", text: "Devolvida para correção" + (o.analiseObs ? ": " + o.analiseObs : ".") + " Só os itens marcados podem ser alterados." }));
  out.push(h("section", { class: "card", style: "display:flex;flex-direction:column;gap:8px" },
    h("div", { class: "row" }, h("div", { class: "meta grow", text: [o.cliente, o.cidade].filter(Boolean).join(" · ") || "Verificação final da instalação" }), est ? h("span", { class: "pill " + est.c, text: est.t }) : null),
    h("div", { class: "prog" }, h("i", { style: `width:${Math.round(r.resp / (r.total || 1) * 100)}%` })),
    h("div", { class: "meta", text: `${r.resp} de ${r.total} conferidos` + (r.nao ? ` · ${r.nao} com problema` : "") + (r.na ? ` · ${r.na} não se aplica` : "") }),
    enviado(o) ? null : h("p", { class: "meta", style: "margin:0", text: "Feita uma vez, ao terminar a instalação. Tudo certo numa parte: um toque em “Tudo conforme”. Marque só o item com problema (!) ou que não se aplica a esta obra (N/A)." })));
  const numero = {}; let n = 0; for (const it of cats.flatMap(c => its.filter(i => i.categoria === c))) numero[it.codigo] = ++n;
  for (const c of cats) {
    const ci = its.filter(i => i.categoria === c), feitos = ci.filter(i => resposta(reg(o, i.codigo))).length;
    const prob = ci.filter(i => resposta(reg(o, i.codigo)) === "nao").length, na = ci.filter(i => resposta(reg(o, i.codigo)) === "na").length;
    const completo = feitos === ci.length, chave = o.id + "|cat|" + c;
    const aberta = UI.abertos.has(chave) || (!completo && !UI.fechadas?.has(chave)) || corr;
    const livres = ci.filter(i => !resposta(reg(o, i.codigo)) && !travado(o, i));
    const card = h("section", { class: "card parte" },
      h("div", { class: "row" }, h("div", { class: "grow" }, h("b", { style: "font-size:16px", text: c + " " }), h("span", { class: "pill p-na", text: ci.length + (ci.length === 1 ? " item" : " itens") }),
          h("div", { class: "meta", text: (completo ? "Conferido" : `${feitos} de ${ci.length} conferidos`) + (prob ? ` · ${prob} com problema` : "") + (na ? ` · ${na} não se aplica` : "") })),
        completo ? h("span", { class: "pill p-ok", text: prob || na ? `✓ ${ci.length - prob - na}` + (na ? ` · N/A ${na}` : "") + (prob ? ` · ! ${prob}` : "") : "✓ Conforme" }) : null));
    if (aberta) for (const it of ci) card.append(linhaItem(o, it, numero[it.codigo]));
    card.append(h("div", { class: "row", style: "gap:8px" },
      enviado(o) ? null : h("button", { class: "btn" + (livres.length ? "" : " sec"), style: "flex:1", disabled: livres.length ? null : true,
        onclick: () => { alterarVarios(o.id, livres.map(i => naSugerido(o, i) ? [i.codigo, { status: "Não aplicável", concl: "", obs: reg(o, i.codigo).obs || naSugerido(o, i) }] : [i.codigo, { status: "Concluído", concl: hoje() }]));
          UI.abertos.delete(chave); (UI.fechadas = UI.fechadas || new Set()).add(chave); } }, livres.length ? "✓ Tudo conforme" : "Conferido"),
      h("button", { class: "btn sec", style: "flex:0 0 auto", onclick: () => { if (aberta) { UI.abertos.delete(chave); (UI.fechadas = UI.fechadas || new Set()).add(chave); } else { UI.abertos.add(chave); UI.fechadas && UI.fechadas.delete(chave); } render(); } }, aberta ? "Fechar" : "Ver itens")));
    out.push(card);
  }
  out.push(...rodapeEnvio(o, its, r, corr));
  out.push(h("button", { class: "btn sec", onclick: () => enviarPdf(o) }, "Compartilhar PDF da verificação"));
  return out; }

function rodapeEnvio(o, its, r, corr) {
  if (enviado(o)) return [];
  const vazios = its.filter(i => !resposta(reg(o, i.codigo))), incompletos = its.filter(i => faltaNoNao(reg(o, i.codigo)).length);
  const aCorrigir = corr ? its.filter(i => reg(o, i.codigo).rev === "corrigir") : [];
  const bloqueio = aCorrigir.length ? `Corrija ${aCorrigir.length} item(ns) devolvido(s) pelo supervisor.` : vazios.length ? `Faltam ${vazios.length} ${vazios.length === 1 ? "item" : "itens"} para enviar.`
    : incompletos.length ? `Complete o problema de ${incompletos.length} item(ns): quem resolve, prazo e foto.` : "";
  const bt = h("button", { class: "btn", style: "min-height:52px", disabled: bloqueio || UI.enviando ? true : null }, UI.enviando ? "Enviando…" : bloqueio || "Enviar verificação ao supervisor");
  bt.onclick = () => { if (!bt.classList.contains("arm")) { bt.classList.add("arm"); bt.textContent = "Toque de novo para confirmar o envio"; setTimeout(() => { if (bt.isConnected) { bt.classList.remove("arm"); bt.textContent = "Enviar verificação ao supervisor"; } }, 4000); return; }
    enviarChecklist(o); };
  return [bt]; }

function linhaItem(o, it, num) {
  const key = o.id + "|" + it.codigo, r = reg(o, it.codigo), v = resposta(r), so = travado(o, it);
  const marcar = novo => { if (novo === v) return alterarItem(o.id, it.codigo, { status: "", concl: "" });
    if (novo === "nao") UI.abertos.add(key);
    alterarItem(o.id, it.codigo, novo === "sim" ? { status: "Concluído", concl: r.concl || hoje() } : novo === "na" ? { status: "Não aplicável", concl: "" } : { status: "Pendente", concl: "", prev: r.prev || somaDias(7) }); };
  const sug = naSugerido(o, it);
  const linha = h("div", { class: "it-linha" + (marcadoRev(r) && !enviado(o) ? " ck-rev" : "") + (v === "na" ? " it-na" : "") },
    h("div", { class: "it-txt" }, h("span", {}, h("b", { class: "ck-n", text: num + ". " }), it.item),
      marcadoRev(r) && (o.analise === "Devolvido" || enviado(o)) ? h("div", { class: "ck-recado" }, h("span", { class: "pill " + (r.rev === "corrigir" ? "p-bad" : "p-ok"), text: r.rev === "corrigir" ? "Corrigir" : "Corrigido" }), r.revObs ? " Supervisor: " + r.revObs : "") : null,
      sug && !v ? h("div", { class: "meta", style: "color:var(--azul);font-weight:600", text: "Sugestão: N/A · " + sug }) : null,
      v === "nao" && !UI.abertos.has(key) ? h("button", { class: "more", onclick: () => { UI.abertos.add(key); render(); } }, "Problema: " + [r.parte || "quem resolve?", r.prev ? "prazo " + fmt(r.prev) : "", (r.fotos || []).length ? r.fotos.length + " foto(s)" : "sem foto"].filter(Boolean).join(" · ") + " ›") : null),
    h("button", { class: "it-b it-ok", disabled: so || null, "aria-pressed": String(v === "sim"), "aria-label": "Conforme", onclick: () => marcar("sim") }, "✓"),
    h("button", { class: "it-b it-na", disabled: so || null, "aria-pressed": String(v === "na"), "aria-label": "Não se aplica", onclick: () => marcar("na") }, "N/A"),
    h("button", { class: "it-b it-prob", disabled: so || null, "aria-pressed": String(v === "nao"), "aria-label": "Problema", onclick: () => marcar("nao") }, "!"));
  if (v === "nao" && UI.abertos.has(key)) linha.append(so ? h("div", { class: "conf-extra meta", text: [r.parte ? "Quem resolve: " + r.parte : "", r.prev ? "Prazo: " + fmt(r.prev) : "", r.obs].filter(Boolean).join(" · ") }) : problema(o, it, r, key));
  return linha; }

// problema em 3 toques: quem resolve, prazo e foto; observação opcional (o teclado do celular tem o microfone para ditar)
function problema(o, it, r, key) {
  const base = (o.id + "-" + it.codigo).replace(/[^A-Za-z0-9-]/g, "");
  const salvar = patch => alterarItem(o.id, it.codigo, patch);
  const chips = (arr, atual, f) => h("div", { class: "pend-partes" }, arr.map(([v, t]) => h("button", { type: "button", class: "chip", "aria-pressed": String(atual === v), onclick: () => f(v) }, t)));
  const prazos = [[somaDias(3), "3 dias"], [somaDias(7), "7 dias"], [somaDias(15), "15 dias"]];
  const fotos = h("div", { class: "fotos" });
  for (const ref of (r.fotos || [])) { const ph = h("div", { class: "ph", text: "carregando…" }); mostrarFoto(ref, ph);
    const x = h("button", { class: "x", type: "button", "aria-label": "Remover foto" }, "✕");
    x.onclick = ev => { ev.stopPropagation(); salvar({ fotos: (r.fotos || []).filter(f => f !== ref) }); if (ref.startsWith("l:")) fDel(ref); };
    ph.append(x); if (ref.startsWith("l:")) ph.append(h("span", { class: "pend", text: "a enviar" })); fotos.append(ph); }
  const fi = h("input", { type: "file", accept: "image/*", capture: "environment", id: "f-" + base, hidden: true, onchange: async e => {
    const arqs = [...e.target.files]; e.target.value = ""; const novas = [];
    for (const f of arqs) { try { const dataUrl = await reduzir(f, o, it); const k = "l:" + uid(); await fPut(k, { dataUrl, obra: o.id, cod: it.codigo, pendente: true }); novas.push(k); } catch (err) { toast("Não foi possível ler a foto."); } }
    if (novas.length) { const atual = reg(obraView(o.id), it.codigo); salvar({ fotos: [...(atual.fotos || []), ...novas] }); } } });
  fotos.append(h("label", { class: "addph", for: "f-" + base }, h("b", { text: "📷" }), "Foto"), fi);
  const outroPrazo = r.prev && !prazos.some(p => p[0] === r.prev);
  return h("div", { class: "conf-extra prob-box" },
    h("div", { class: "f-lbl", text: "Quem resolve" }), chips(PARTES_RESOLVE.map(p => [p, p]), r.parte, v => salvar({ parte: v })),
    h("div", { class: "f-lbl", text: "Até quando" }),
    h("div", { class: "row", style: "gap:6px;flex-wrap:wrap" }, chips(prazos, r.prev, v => salvar({ prev: v })),
      h("input", { type: "date", id: "pz-" + base, value: outroPrazo ? r.prev : "", min: hoje(), style: "max-width:150px", onchange: e => salvar({ prev: e.target.value }) })),
    h("div", { class: "f-lbl", text: "Foto" }), fotos,
    h("label", { class: "f" }, "O que falta? (opcional)", h("textarea", { id: "ob-" + base, placeholder: "Escreva ou toque no microfone do teclado para ditar", onchange: e => salvar({ obs: e.target.value }) }, r.obs || "")),
    h("button", { class: "btn sec", type: "button", onclick: () => { UI.abertos.delete(key); render(); } }, "Salvar problema")); }

/* ---------- listas de materiais: conferência no celular ---------- */
const MOTIVOS = ["Falta", "Sobra", "Avariado"];
const confDe = (l, n) => ({ ...((l.conferencia || {})[n] || {}), ...(((P.mat || {})[l.uid] || {})[n] || {}) });
const itensConferir = l => (l.itens || []).filter(i => i.cor !== "excluido" && i.cor !== "definir");
const numQtd = q => { const x = parseFloat(String(q || "").replace(",", ".")); return isNaN(x) ? 0 : x; };
function marcarMat(l, n, patch) {
  if (l.conferidoEm) { toast("Conferência já enviada ao supervisor."); return; }
  P.mat = P.mat || {}; const atual = confDe(l, n);
  (P.mat[l.uid] = P.mat[l.uid] || {})[n] = { ...atual, ...patch }; salvarP(); render(); agendarSync(); }
function telaMateriais(o, listas) {
  const out = [h("p", { class: "meta", style: "margin:0", text: "Listas da engenharia, lidas do PDF. Confira a quantidade que chegou: ✓ se bate, ≠ se falta, sobra ou chegou avariado." })];
  for (const l of listas) {
    const vale = itensConferir(l), fora = (l.itens || []).length - vale.length;
    const conf = vale.filter(i => confDe(l, i.n).s), div = vale.filter(i => confDe(l, i.n).s === "div");
    const chave = "mat|" + l.uid, aberta = !l.conferidoEm || UI.abertos.has(chave);
    const card = h("section", { class: "card parte" },
      h("div", { class: "row" }, h("div", { class: "grow" }, h("b", { style: "font-size:15px", text: l.titulo || l.arquivo }),
          h("div", { class: "meta", text: [l.tipo, l.revisao ? "rev. " + l.revisao : "", l.conferidoEm ? "conferida em " + dataHora(l.conferidoEm) : `${conf.length} de ${vale.length} itens`, div.length ? `${div.length} divergência(s)` : ""].filter(Boolean).join(" · ") })),
        l.pdf ? h("button", { class: "more", onclick: () => abrirPdfLista(l) }, "PDF ›") : null));
    if (fora) card.append(h("div", { class: "meta", style: "background:var(--surface2);border-radius:8px;padding:6px 9px", text: `${fora} item(ns) fora da conferência: excluído(s) ou a definir pela engenharia.` }));
    if (aberta) for (const i of vale) card.append(linhaMat(l, i));
    if (!l.conferidoEm) {
      const livres = vale.filter(i => !confDe(l, i.n).s);
      card.append(h("button", { class: "btn" + (livres.length ? "" : " sec"), disabled: livres.length ? null : true, onclick: () => {
        P.mat = P.mat || {}; const m = P.mat[l.uid] = P.mat[l.uid] || {}; livres.forEach(i => m[i.n] = { ...confDe(l, i.n), s: "ok" }); salvarP(); render(); agendarSync(); } }, livres.length ? "✓ Todo o resto confere" : "Lista conferida"));
      const bt = h("button", { class: "btn", style: "background:var(--marinho)", disabled: livres.length || UI.enviandoMat ? true : null }, livres.length ? `Faltam ${livres.length} itens` : "Enviar conferência ao supervisor");
      bt.onclick = async () => { if (!bt.classList.contains("arm")) { bt.classList.add("arm"); bt.textContent = "Toque de novo para confirmar"; setTimeout(() => { if (bt.isConnected) { bt.classList.remove("arm"); bt.textContent = "Enviar conferência ao supervisor"; } }, 4000); return; }
        UI.enviandoMat = true; render();
        try { await sincronizar(); await api({ acao: "salvarConferencia", uid: l.uid, conferencia: (P.mat || {})[l.uid] || {}, enviar: true }); delete P.mat[l.uid]; salvarP(); toast("Conferência enviada ao supervisor"); await sincronizar(); }
        catch (e) { toast(e.message && e.message !== "Failed to fetch" ? e.message : "Sem conexão. Tente de novo."); }
        finally { UI.enviandoMat = false; render(); } };
      card.append(bt);
    } else card.append(h("button", { class: "more", onclick: () => { aberta ? UI.abertos.delete(chave) : UI.abertos.add(chave); render(); } }, aberta ? "Fechar itens" : "Ver itens conferidos"));
    out.push(card);
  }
  return out; }
function linhaMat(l, i) {
  const c = confDe(l, i.n), s = c.s || "", so = !!l.conferidoEm, prev = numQtd(i.qtd), rec = c.rec === undefined || c.rec === "" ? prev : numQtd(c.rec);
  const etq = i.cor === "novo" ? h("span", { class: "etq etq-novo", text: "Novo" }) : i.cor === "alterado" ? h("span", { class: "etq etq-alt", text: "Alterado" }) : null;
  const linha = h("div", { class: "it-linha" },
    h("div", { class: "it-txt" }, h("span", {}, etq, i.desc), h("div", { class: "meta", text: [i.n + ". Cód. " + (i.cod || "—"), i.fab, "previsto " + i.qtd + " " + (i.un || "") + (i.orig ? " (calc. " + i.orig + ")" : "")].filter(Boolean).join(" · ") })),
    h("button", { class: "it-b it-ok", disabled: so || null, "aria-pressed": String(s === "ok"), "aria-label": "Confere", onclick: () => marcarMat(l, i.n, { s: s === "ok" ? "" : "ok" }) }, "✓"),
    h("button", { class: "it-b it-prob", disabled: so || null, "aria-pressed": String(s === "div"), "aria-label": "Divergência", onclick: () => marcarMat(l, i.n, s === "div" ? { s: "" } : { s: "div", rec: c.rec === undefined || c.rec === "" ? i.qtd : c.rec, mot: c.mot || "Falta" }) }, "≠"));
  if (s === "div") {
    const mot = c.mot || "Falta";
    const resumo = mot === "Avariado" ? `${rec} de ${prev} chegaram, com avaria` : rec < prev ? `faltam ${+(prev - rec).toFixed(2)} ${i.un || ""}` : rec > prev ? `sobraram ${+(rec - prev).toFixed(2)} ${i.un || ""}` : "quantidade certa";
    linha.append(so ? h("div", { class: "conf-extra meta", text: `${mot}: chegaram ${rec} ${i.un || ""} · ${resumo}` + (c.obs ? " · " + c.obs : "") }) :
      h("div", { class: "conf-extra prob-box" },
        h("div", { class: "row", style: "gap:8px" }, h("span", { class: "grow f-lbl", text: "Chegou" }),
          h("button", { class: "it-b", onclick: () => marcarMat(l, i.n, { rec: String(Math.max(0, rec - 1)) }) }, "−"),
          h("input", { type: "number", inputmode: "decimal", value: String(rec), style: "width:80px;text-align:center", onchange: e => marcarMat(l, i.n, { rec: e.target.value }) }),
          h("button", { class: "it-b", onclick: () => marcarMat(l, i.n, { rec: String(rec + 1) }) }, "+")),
        h("div", { class: "pend-partes" }, MOTIVOS.map(m => h("button", { type: "button", class: "chip", "aria-pressed": String(mot === m), onclick: () => marcarMat(l, i.n, { mot: m }) }, m))),
        h("div", { class: "meta", text: resumo }),
        h("input", { class: "busca", placeholder: "Observação (opcional)", value: c.obs || "", onchange: e => marcarMat(l, i.n, { obs: e.target.value }) })));
  }
  return linha; }
async function abrirPdfLista(l) {
  if (!navigator.onLine) { toast("Sem internet para abrir o PDF."); return; }
  toast("Abrindo o PDF…");
  try { const r = await api({ acao: "verPdfLista", uid: l.uid });
    const bin = atob(r.b64), arr = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
    const url = URL.createObjectURL(new Blob([arr], { type: "application/pdf" })); window.open(url, "_blank"); }
  catch (e) { toast(e.message || "Não consegui abrir o PDF."); } }

async function enviarChecklist(o) {
  if (UI.enviando) return;
  if (!CENTRAL.url) {   // sem central: marca como enviado no celular e gera o Excel da obra para o supervisor importar
    LK[o.id] = { ...(LK[o.id] || {}), enviadoCampo: new Date().toISOString(), enviadoPor: C.autor || "", analise: "" }; salvarLK();
    render(); exportarExcel([o.id]); toast("Checklist marcado como enviado. Mande o Excel ao supervisor."); return; }
  if (!navigator.onLine) { toast("Sem internet. Conecte-se para enviar ao supervisor."); return; }
  UI.enviando = true; render();
  try {
    await sincronizar();   // primeiro manda as respostas que ainda estão no celular
    if (Object.values(P.itens).some(p => p.obra === o.id)) throw new Error("Ainda há respostas ou fotos no celular que não chegaram à central. Tente de novo.");
    await api({ acao: "enviarChecklist", obra: o.id });
    UI.enviando = false; await sincronizar();
    toast("Checklist enviado ao supervisor");
  } catch (e) { toast(e.codigo ? "Senha incorreta. Entre de novo." : (e.message && e.message !== "Failed to fetch" ? e.message : "Sem conexão com a central. Tente de novo.")); }
  finally { UI.enviando = false; render(); } }

let ultimaPos = null;
function posicao() {   // localização do celular na hora da foto (o técnico autoriza uma vez)
  if (ultimaPos && Date.now() - ultimaPos.t < 120000) return Promise.resolve(ultimaPos);
  if (!navigator.geolocation) return Promise.resolve(null);
  return new Promise(ok => { const t = setTimeout(() => ok(null), 9000);
    navigator.geolocation.getCurrentPosition(p => { clearTimeout(t); ultimaPos = { lat: p.coords.latitude, lon: p.coords.longitude, prec: p.coords.accuracy, t: Date.now() }; ok(ultimaPos); },
      () => { clearTimeout(t); ok(null); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); }); }
async function reduzir(file, o, it) {
  const [bmp, pos] = await Promise.all([createImageBitmap(file), posicao()]); const max = 1600, k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext("2d"); g.drawImage(bmp, 0, 0, c.width, c.height);
  // carimbo: obra e item, data e hora, coordenadas
  const agora = new Date(), dt = agora.toLocaleDateString("pt-BR") + " " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const linhas = [(o ? o.id + (o.nome ? " · " + o.nome : "") : "") + (it ? " · " + it.codigo : ""), dt + (C.autor ? " · " + C.autor : ""),
    pos ? `Lat ${pos.lat.toFixed(6)}  Lon ${pos.lon.toFixed(6)}  (±${Math.round(pos.prec)} m)` : "Localização não disponível"].filter(Boolean);
  const fs = Math.max(14, Math.round(c.width / 48)), pad = Math.round(fs * 0.6), alt = linhas.length * fs * 1.3 + pad * 2;
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, c.height - alt, c.width, alt);
  g.fillStyle = "#fff"; g.font = `600 ${fs}px Montserrat, Arial, sans-serif`; g.textBaseline = "top";
  linhas.forEach((l, i) => g.fillText(l, pad, c.height - alt + pad + i * fs * 1.3, c.width - pad * 2));
  return c.toDataURL("image/jpeg", 0.8); }
async function dadosFoto(ref) {
  const loc = await fGet(ref); if (loc && loc.dataUrl) return loc.dataUrl;
  if (ref.startsWith("d:") && CENTRAL.url && navigator.onLine) { try { const r = await api({ acao: "verFoto", id: ref.slice(2) }); const d = "data:image/jpeg;base64," + r.b64; await fPut(ref, { dataUrl: d }); return d; } catch (e) { } }
  return null; }
async function mostrarFoto(ref, ph) {
  const d = await dadosFoto(ref);
  const alvo = ph.firstChild && ph.firstChild.nodeType === 3 ? ph.firstChild : null;
  if (!d) { if (alvo) alvo.textContent = "Foto na central (sem internet)"; return; }
  const img = h("img", { src: d, alt: "Foto de evidência" }); if (alvo) alvo.replaceWith(img); else ph.prepend(img);
  ph.onclick = () => { const lb = h("div", { class: "lightbox", onclick: () => lb.remove() }, h("img", { src: d, alt: "Foto" })); document.body.append(lb); }; }

function telaConfig() {
  topo("Mais opções", C.autor || "", "");
  const kids = [
    h("div", { class: "card" }, h("b", { text: "Técnico" }), h("p", { class: "meta", style: "margin:4px 0 0", text: (C.autor || "") + " · você vê só as obras liberadas para você." })),
    CENTRAL.url ? null : h("button", { class: "btn wa", onclick: () => exportarExcel(null) }, "Exportar minhas obras (Excel)")].filter(Boolean);
  if (CENTRAL.url) kids.push(h("div", { class: "card" }, h("b", { text: "Central" }),
      h("p", { class: "meta", text: E.ultimaSync ? "Última sincronização: " + new Date(E.ultimaSync).toLocaleString("pt-BR") : "Ainda não sincronizou." }),
      h("p", { class: "meta", text: nPend() ? nPend() + " alteração(ões) aguardando envio." : "Nada pendente neste celular." }),
      h("button", { class: "btn sec", onclick: () => sincronizar() }, "Sincronizar agora")));
  else kids.push(h("div", { class: "notice", text: "Os dados ficam salvos neste celular. Envie o PDF ou o Excel ao supervisor." }));
  kids.push(h("button", { class: "btn sec", onclick: () => { if (CENTRAL.url && nPend()) { toast("Sincronize antes de sair: há alterações não enviadas."); return; } C = { token: "", autor: "", usuario: C.usuario || "" }; salvarC(); ir(""); } }, "Sair (trocar de técnico)"));
  kids.push(h("p", { class: "meta", style: "text-align:center", text: "Checklist ECTAS · versão de teste · " + itensAtivos().length + " itens padrão" }));
  $("#main").replaceChildren(...kids); }

/* ---------- compartilhar arquivos ---------- */
async function entregar(blob, nome, texto) {
  const file = new File([blob], nome, { type: blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nome, text: texto }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  const a = h("a", { href: URL.createObjectURL(blob), download: nome }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  toast("Arquivo baixado: " + nome); }

function exportarExcel(ids) {
  if (!window.XLSX) { toast("Aguarde o app terminar de carregar."); return; }
  const d = s => s ? new Date(s + "T12:00:00") : "";
  const O = [["ID Obra", "Obra / Empreendimento", "Cliente", "Cidade/UF", "Modelo / Tipo de ETE", "Responsável ECTAS", "Técnico responsável", "Contato do cliente", "Telefone / E-mail", "Data da verificação", "Previsão de mobilização", "Data real de mobilização", "Situação da obra", "Observações gerais", "Checklist enviado pelo técnico em"]];
  const R = [["ID Obra", "Código item", "Categoria", "Item de verificação", "Etapa limite", "Status", "Parte responsável", "Responsável (nome)", "Data prevista", "Data conclusão", "Evidência (link foto/doc)", "Observações / Pendências", "Última atualização", "Atualizado por"]];
  for (const o of (ids || idsObras()).slice().sort().map(obraView).filter(Boolean)) {
    O.push([o.id, o.nome, o.cliente, o.cidade, o.modelo, o.respEctas, o.tecnico || C.autor, o.contato, o.telefone, d(o.dataVerificacao), d(o.previsaoMob), d(o.dataRealMob), o.situacao, o.obs, o.enviadoCampo ? new Date(o.enviadoCampo) : ""].map(x => x == null ? "" : x));
    for (const it of itensAtivos(o)) { const r = reg(o, it.codigo);
      R.push([o.id, it.codigo, it.categoria, it.item, it.etapa, r.status || "", r.parte || "", r.resp || "", d(r.prev), d(r.concl),
        [r.link, (r.fotos || []).length ? r.fotos.length + " foto(s)" : ""].filter(Boolean).join(" | "), r.obs || "", r.em ? new Date(r.em) : "", r.por || ""]); } }
  const wb = XLSX.utils.book_new();
  const w1 = XLSX.utils.aoa_to_sheet(O, { cellDates: true, dateNF: "dd/mm/yyyy" }), w2 = XLSX.utils.aoa_to_sheet(R, { cellDates: true, dateNF: "dd/mm/yyyy" });
  w1["!cols"] = [12, 32, 24, 16, 22, 20, 20, 20, 22, 13, 13, 13, 18, 40, 18].map(w => ({ wch: w })); w2["!cols"] = [12, 10, 13, 52, 13, 14, 13, 20, 12, 12, 26, 42, 16, 18].map(w => ({ wch: w }));
  XLSX.utils.book_append_sheet(wb, w1, "OBRAS"); XLSX.utils.book_append_sheet(wb, w2, "REGISTRO");
  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx", cellDates: true });
  entregar(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Checklist_ECTAS_${hoje()}.xlsx`, "Checklist de pré-instalação ECTAS"); }

let logoData = null;
async function enviarPdf(o) {
  if (!window.jspdf) { toast("Aguarde o app terminar de carregar."); return; }
  toast("Gerando PDF…");
  if (!logoData) { const b = await (await fetch("../logo.png")).blob(); logoData = await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); }
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const W = 210, M = 12, r = resumo(o); let y = 12;
  const NAVY = [0, 43, 73], CINZA = [96, 96, 96];
  const cab = () => { doc.addImage(logoData, "PNG", M, 8, 34, 9); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(...NAVY);
    doc.text("CHECKLIST DE PRÉ-INSTALAÇÃO", W - M, 12, { align: "right" }); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...CINZA);
    doc.text(o.id + " · " + (o.nome || ""), W - M, 16.5, { align: "right" }); doc.setDrawColor(102, 211, 205); doc.setLineWidth(0.8); doc.line(M, 20, W - M, 20); y = 25; };
  cab();
  doc.setFontSize(9); doc.setTextColor(29, 29, 27);
  const linhasInfo = [["Obra", o.nome], ["Cliente", o.cliente], ["Cidade/UF", o.cidade], ["Modelo", o.modelo], ["Responsável ECTAS", o.respEctas], ["Contato do cliente", [o.contato, o.telefone].filter(Boolean).join(" · ")],
    ["Previsão de mobilização", fmt(o.previsaoMob)], ["Checagem", (() => { const q = resumoCampo(o); return q.sim + " Sim · " + q.nao + " Não · " + q.na + " N/A · " + q.vazio + " sem resposta (de " + q.total + " itens)"; })()]];
  for (const [k, v] of linhasInfo) { if (!v) continue; doc.setFont("helvetica", "bold"); doc.text(k + ":", M, y); doc.setFont("helvetica", "normal");
    const t = doc.splitTextToSize(String(v), W - 2 * M - 42); doc.text(t, M + 42, y); y += 4.6 * t.length; }
  y += 3;
  const cols = [[M, 15, "Cód."], [M + 15, 70, "Item"], [M + 85, 22, "Resposta"], [M + 107, 28, "Responsável"], [M + 135, 18, "Prazo"], [M + 153, W - 2 * M - 153, "Observações"]];
  const cabTab = () => { doc.setFillColor(...NAVY); doc.rect(M, y - 4, W - 2 * M, 6, "F"); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(8);
    for (const c of cols) doc.text(c[2], c[0] + 1, y); y += 4; doc.setTextColor(29, 29, 27); doc.setFont("helvetica", "normal"); };
  cabTab();
  const cor = { "Concluído": [30, 123, 74], "Em andamento": [163, 18, 42], "Pendente": [163, 18, 42], "Não aplicável": [96, 96, 96], "": [138, 90, 0] };
  let catAtual = "";
  const ordem = [...new Set(itensAtivos(o).map(i => i.categoria))];
  for (const it of ordem.flatMap(c => itensAtivos(o).filter(i => i.categoria === c))) {
    const g = reg(o, it.codigo), s = g.status || "";
    const cel = [it.codigo, it.item, g.status === "Concluído" ? "Sim" : g.status === "Não aplicável" ? "Não se aplica" : g.status ? "Não" : "Sem resposta", [g.parte, g.resp].filter(Boolean).join(" - "), g.concl ? "Ok " + fmt(g.concl).slice(0, 5) : g.prev ? fmt(g.prev) : "", g.obs || ""];
    const quebras = cel.map((t, i) => doc.splitTextToSize(String(t), cols[i][1] - 2));
    const alt = Math.max(...quebras.map(q => q.length)) * 3.4 + 2.2;
    if (it.categoria !== catAtual) { if (y + 6 + alt > 285) { doc.addPage(); cab(); cabTab(); }
      catAtual = it.categoria; doc.setFont("helvetica", "bold"); doc.setTextColor(0, 115, 168); doc.text(catAtual.toUpperCase(), M, y + 3); y += 5; doc.setFont("helvetica", "normal"); doc.setTextColor(29, 29, 27); }
    if (y + alt > 285) { doc.addPage(); cab(); cabTab(); }
    quebras.forEach((q, i) => { if (i === 2) { doc.setTextColor(...cor[s]); doc.setFont("helvetica", "bold"); } doc.text(q, cols[i][0] + 1, y + 2.6); doc.setTextColor(29, 29, 27); doc.setFont("helvetica", "normal"); });
    y += alt; doc.setDrawColor(213, 222, 229); doc.setLineWidth(0.2); doc.line(M, y - 1, W - M, y - 1); }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(7); doc.setTextColor(...CINZA);
    doc.text("Gerado em " + new Date().toLocaleString("pt-BR") + (C.autor ? " por " + C.autor : "") + " · ECTAS Saneamento", M, 292); doc.text(i + "/" + n, W - M, 292, { align: "right" }); }
  const pend = itensAtivos(o).filter(it => !["Concluído", "Não aplicável"].includes(stOf(o, it.codigo)));
  const texto = `Checklist de pré-instalação - ${o.id} ${o.nome || ""}\n${resumoCampo(o).sim} Sim · ${resumoCampo(o).nao} Não · ${resumoCampo(o).na} N/A · ${resumoCampo(o).vazio} sem resposta` +
    (r.pendMob ? `\nItens de mobilização ainda sem Sim: ${itensAtivos(o).filter(it => it.etapa === "Mobilização" && pend.includes(it)).map(it => it.codigo).join(", ")}` : "");
  entregar(doc.output("blob"), `Checklist ${o.id} ${hoje()}.pdf`, texto); }

/* abas das partes ficam presas logo abaixo do cabeçalho ao rolar */
const medirTopo = () => document.documentElement.style.setProperty("--topo", ($("#topo") ? $("#topo").offsetHeight : 0) + "px");
if (window.ResizeObserver) new ResizeObserver(medirTopo).observe($("#topo")); addEventListener("resize", medirTopo);
/* ---------- início ---------- */

UI.rota = lerHash(); render(); processarLink();
if (!CENTRAL.url) setSync("Salvo neste celular. Envie o PDF ou o Excel ao supervisor."); else sincronizar();
