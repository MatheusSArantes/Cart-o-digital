#!/usr/bin/env node
/*
 * gerar-imagens.js: gera as imagens do cartão digital. Só desenha imagens: nunca altera index.html nem
 * contato.vcf (de index.html ele apenas lê as cores).
 *
 * Uso:
 *   node ferramentas/gerar-imagens.js --site <pasta do site> --wallpapers <pasta de saída> \
 *     --name "<nome completo>" --subtitle "<cargo · empresa>" --initials "<XX>" --url "<url do site>" \
 *     [--photo <arquivo jpg>]
 *
 * Exemplo, rodando na raiz do repositório (que é a própria pasta do site):
 *   node ferramentas/gerar-imagens.js --site . --wallpapers ../fundos-de-tela \
 *     --name "Matheus Sodré Arantes" --subtitle "Ouronova" --initials "MA" \
 *     --url "https://matheussarantes.github.io/Cart-o-digital/" --photo foto.jpg
 *
 * Na pasta --site:
 *   og.png                prévia do link no WhatsApp e nas redes (1200 x 630); com --photo, a foto em círculo é o destaque
 *   apple-touch-icon.png  ícone da tela de início do iPhone (180 x 180, opaco, com o monograma)
 *   favicon.svg           ícone da aba com o monograma, legível em abas claras e escuras
 *   qr.svg                QR code do --url (correção H, margem de 4 módulos, #111111 sobre #ffffff, com o "on it." preto no centro)
 * Na pasta --wallpapers (criada se não existir; precisa ficar fora do site para não ser publicada):
 *   fundo-de-tela-iphone.png   1179 x 2556
 *   fundo-de-tela-android.png  1080 x 2400
 *   São fundos para a tela de bloqueio, sem foto: o QR ocupa uns 62% da largura e fica entre 45% e 80% da
 *   altura, longe do relógio (no alto) e dos botões do sistema (embaixo).
 *
 * --photo é opcional: uma foto quadrada (JPEG ou PNG) com o rosto no centro. Sem ela, o og.png usa o monograma.
 * As cores vêm dos tokens de index.html; as fontes vêm de fonts/*.woff2 e entram como data: URL (o Chromium
 * bloqueia @font-face carregado de file://).
 *
 * Requisitos: Node 18 ou mais novo; Playwright com Chromium (npm install -g playwright e depois
 * npx playwright install chromium); Python 3 com segno (pip install segno).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync, execSync } = require('child_process');

/* Textos fixos das imagens (pt-BR) */
const ROTULO_OG = 'Cartão digital';
const FRASE_FUNDO = 'Aponte a câmera e salve meu contato';

/* Cores de reserva, iguais às de index.html, usadas se a leitura dos tokens falhar */
const CORES_PADRAO = {
  claro: { papel: '#f6f2ea', tinta: '#1c1a17', 'tinta-2': '#4a453e', 'tinta-3': '#6d675d', acento: '#1f5c57',
    'sobre-acento': '#f7f4ee', anel: 'rgba(31,92,87,.75)', 'anel-2': 'rgba(31,92,87,.3)', fio: 'rgba(28,26,23,.12)' },
  escuro: { papel: '#1c1a17', tinta: '#f2ede4', 'tinta-2': '#cdc6b9', 'tinta-3': '#a49d90', acento: '#86c5bc',
    'sobre-acento': '#0f1f1d', anel: 'rgba(134,197,188,.75)', 'anel-2': 'rgba(134,197,188,.3)', fio: 'rgba(242,237,228,.12)' },
};
const SANS = '"Fonte do Cartao",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
const TITULO = '"Fonte do Cartao",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

const OPCOES = { '--site': 'site', '--wallpapers': 'wallpapers', '--name': 'name', '--subtitle': 'subtitle',
  '--initials': 'initials', '--url': 'url', '--photo': 'photo' };
const OBRIGATORIAS = ['site', 'wallpapers', 'name', 'subtitle', 'initials', 'url'];
const USO = 'Uso: node gerar-imagens.js --site <pasta do site> --wallpapers <pasta de saída> --name "<nome completo>" ' +
  '--subtitle "<cargo · empresa>" --initials "<XX>" --url "<url do site>" [--photo <arquivo jpg>]';

function falhar(msg) {
  console.error('Erro: ' + msg);
  process.exit(1);
}

function lerArgumentos(argv) {
  if (argv.includes('--help') || argv.includes('-h')) { console.log(USO); process.exit(0); }
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    let chave = argv[i], valor;
    const igual = chave.indexOf('=');
    if (chave.startsWith('--') && igual > 0) { valor = chave.slice(igual + 1); chave = chave.slice(0, igual); } else valor = argv[++i];
    if (!(chave in OPCOES)) falhar(`opção desconhecida "${chave}".\n${USO}`);
    if (valor === undefined || /^--[a-z]/.test(valor)) falhar(`faltou o valor de ${chave}.\n${USO}`);
    a[OPCOES[chave]] = String(valor).trim();
  }
  for (const k of OBRIGATORIAS) if (!a[k]) falhar(`faltou --${k}.\n${USO}`);

  let url;
  try { url = new URL(a.url); } catch (e) { falhar(`--url inválida: "${a.url}"`); }
  if (!/^https?:$/.test(url.protocol)) falhar('--url precisa começar com https:// ou http://');

  a.initials = a.initials.replace(/\s+/g, '').toLocaleUpperCase('pt-BR');
  if (!a.initials || [...a.initials].length > 3) falhar('--initials deve ter de 1 a 3 letras (ex.: "MA")');

  a.site = path.resolve(a.site);
  a.wallpapers = path.resolve(a.wallpapers);
  if (!fs.existsSync(path.join(a.site, 'index.html'))) falhar(`não há index.html em ${a.site}; --site deve ser a pasta do site`);
  const rel = path.relative(a.site, a.wallpapers);
  if (!rel || (!rel.startsWith('..') && !path.isAbsolute(rel))) {
    falhar('--wallpapers precisa ficar fora da pasta do site, para os fundos de tela não serem publicados');
  }

  if (a.photo !== undefined) {
    if (!a.photo) falhar('faltou o arquivo de --photo');
    const arquivo = path.resolve(a.photo);
    let bytes;
    try { bytes = fs.readFileSync(arquivo); } catch (e) { falhar(`não foi possível ler a foto ${arquivo}`); }
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const tipo = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg' : bytes.subarray(0, 8).equals(png) ? 'image/png' : null;
    if (!tipo) falhar('--photo precisa ser uma imagem JPEG (ou PNG)');
    a.photo = { arquivo, dataUrl: `data:${tipo};base64,${bytes.toString('base64')}` };
  }
  return a;
}

/* Cor com transparência: aceita #rgb, #rrggbb ou rgba(...) */
function comAlfa(cor, alfa) {
  let m = /^#([0-9a-f]{3})$/i.exec(cor);
  if (m) cor = '#' + m[1].split('').map((h) => h + h).join('');
  m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(cor);
  if (m) return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${alfa})`;
  m = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(cor);
  return m ? `rgba(${m[1]},${m[2]},${m[3]},${alfa})` : cor;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Lê os tokens de cor (--papel, --acento...) dos blocos :root claro e escuro de index.html */
function lerCores(siteDir) {
  const cores = { claro: { ...CORES_PADRAO.claro }, escuro: { ...CORES_PADRAO.escuro } };
  const html = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
  /* O <style> principal é o que define :root (há outro, curto, dentro de <noscript>) */
  const estilos = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  const estilo = estilos.find((e) => /:root\s*\{/.test(e)) || '';
  const claro = estilo.match(/:root\s*\{([^}]*)\}/);
  /* Tema escuro do celular: :root ou :root:not([data-tema="claro"]) dentro de prefers-color-scheme: dark */
  const escuro = estilo.match(/prefers-color-scheme\s*:\s*dark\s*\)\s*\{\s*:root(?::not\([^)]*\))?\s*\{([^}]*)\}/);
  const tokens = (bloco, alvo) => {
    const re = /--([\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))/g;
    let m;
    while ((m = re.exec(bloco))) if (m[1] in alvo) alvo[m[1]] = m[2];
  };
  if (claro) tokens(claro[1], cores.claro); else console.warn('Aviso: tokens do tema claro não encontrados; usando as cores padrão.');
  if (escuro) tokens(escuro[1], cores.escuro); else console.warn('Aviso: tokens do tema escuro não encontrados; usando as cores padrão.');
  return cores;
}

/* Embute as fontes de fonts/ como data: URL (o Chromium bloqueia @font-face via file://) */
function lerFontes(siteDir) {
  const dir = path.join(siteDir, 'fonts');
  let arquivos = [];
  try { arquivos = fs.readdirSync(dir).filter((f) => /\.woff2$/i.test(f)).sort(); } catch (e) { /* sem pasta */ }
  const italico = arquivos.find((f) => /italic/i.test(f));
  const normal = arquivos.find((f) => !/italic/i.test(f));
  if (!normal) console.warn('Aviso: nenhuma fonte .woff2 em fonts/; as imagens usarão a fonte do sistema.');
  /* Fonte variável: um arquivo cobre os pesos de 200 a 800 */
  const face = (arq, estilo) => arq ? `@font-face{font-family:"Fonte do Cartao";font-style:${estilo};font-weight:200 800;` +
    `src:url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, arq)).toString('base64')}) format("woff2")}` : '';
  return face(normal, 'normal') + (italico ? face(italico, 'italic') : '');
}

/* QR code com segno: devolve a matriz; o qr.svg e os fundos de tela são desenhados a partir dela (svgDoQr).
   Correção H (recupera até 30% do código): dá folga para a logo "on it." no centro. */
function gerarQr(url) {
  const codigo = [
    'import json, sys, segno',
    "qr = segno.make_qr(sys.argv[1], error='h', boost_error=False)",
    "print(json.dumps({'versao': qr.version, 'erro': qr.error, 'matriz': [[1 if c else 0 for c in linha] for linha in qr.matrix]}))",
  ].join('\n');
  for (const [cmd, extra] of [['python3', []], ['python', []], ['py', ['-3']]]) {
    const r = spawnSync(cmd, [...extra, '-c', codigo, url], { encoding: 'utf8' });
    if (r.error && r.error.code === 'ENOENT') continue;
    if (r.status !== 0) {
      if (/No module named .?segno/.test(r.stderr || '')) falhar('o módulo segno não está instalado. Rode: pip install segno');
      if (/Python was not found|não foi encontrado/i.test(r.stderr || '')) continue;
      falhar(`segno falhou:\n${r.stderr || r.error}`);
    }
    const qr = JSON.parse(r.stdout);
    if (String(qr.erro).toUpperCase() !== 'H') falhar(`o QR saiu com correção ${qr.erro}, não H`);
    return qr;
  }
  falhar('Python 3 não encontrado. Instale o Python 3 e depois rode: pip install segno');
}

/* Lê o contorno do "on it." (on-it-mascara.svg, viewBox 0 0 370 370) para o centro do QR */
function lerLogoOn(siteDir) {
  try {
    const svg = fs.readFileSync(path.join(siteDir, 'on-it-mascara.svg'), 'utf8');
    const m = svg.match(/<path[^>]*\sd="([^"]+)"/);
    if (m && /viewBox="0 0 370 370"/.test(svg)) return m[1];
  } catch (e) { /* sem arquivo */ }
  console.warn('Aviso: on-it-mascara.svg não encontrado ou fora do formato esperado; o QR sai sem a logo no centro.');
  return null;
}

/* Desenha o QR em SVG a partir da matriz: módulos #111111 sobre branco, margem de 4 módulos e, com a logo, o "on it."
   preto colado por cima, no centro, com letras brancas sólidas, uma borda branca de 0,3 módulo e cerca de 41% do lado
   do código (18% da área com a borda).
   Testado com zxing e OpenCV, com desfoque, giro, perspectiva, JPEG e pouco contraste: o zxing leu 100% até 44% do
   lado (19% da área); a partir de uns 46% (21% da área) o QR para de ler. 41% deixa uma folga para reflexo e tremor. */
function svgDoQr(matriz, logo, tamanhoPx) {
  const m = matriz.length, n = m + 8;
  let d = '';
  matriz.forEach((linha, y) => {
    for (let x = 0; x < linha.length;) {
      if (!linha[x]) { x++; continue; }
      let f = x; while (f < linha.length && linha[f]) f++;
      d += `M${x + 4} ${y + 4}h${f - x}v1h${x - f}z`;
      x = f;
    }
  });
  let centro = '';
  if (logo) {
    const W = m * 0.415, z = n / 2 - W / 2;  /* largura da logo em módulos, centrada; nunca cobre os padrões de canto */
    const b = 0.3, r = 0.129 * W;             /* borda branca bem fina (0,3 módulo), seguindo o canto arredondado */
    centro = `<rect x="${(z - b).toFixed(4)}" y="${(z - b).toFixed(4)}" width="${(W + 2 * b).toFixed(4)}" height="${(W + 2 * b).toFixed(4)}" rx="${(r + b).toFixed(4)}" fill="#ffffff"/>` +
      `<g transform="translate(${z.toFixed(4)} ${z.toFixed(4)}) scale(${(W / 370).toFixed(6)})">` +
      `<rect x="14" y="14" width="342" height="342" rx="40" fill="#ffffff"/>` +      /* letras brancas e sólidas */
      `<path fill="#0d0d0d" fill-rule="evenodd" d="${logo}"/></g>`;
  }
  const tam = tamanhoPx ? ` width="${tamanhoPx}" height="${tamanhoPx}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}"${tam}><rect width="${n}" height="${n}" fill="#ffffff"/>` +
    `<path fill="#111111" shape-rendering="crispEdges" d="${d}"/>${centro}</svg>`;
}

function carregarPlaywright() {
  try { return require('playwright'); } catch (e) { /* tenta a instalação global */ }
  try {
    const global = execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return require(path.join(global, 'playwright'));
  } catch (e) { /* segue */ }
  falhar('Playwright não encontrado. Rode: npm install -g playwright e depois npx playwright install chromium');
}

/* Roda no navegador: desenha as iniciais na fonte do site e contorna o desenho (marching squares + Douglas-Peucker),
   para o favicon.svg e o ícone terem o monograma como vetor, sem depender de fonte instalada. */
async function contornarNoNavegador({ texto, familia, espacamentoEm, peso = 400 }) {
  const T = 640;
  const fonte = `${peso} ${T}px ${familia}`;
  await document.fonts.load(fonte, texto);
  const medidor = document.createElement('canvas').getContext('2d');
  medidor.font = fonte;
  medidor.letterSpacing = (espacamentoEm * T).toFixed(1) + 'px';
  const m = medidor.measureText(texto);
  const pad = Math.ceil(T * 0.3);
  const W = Math.ceil(m.width + Math.abs(m.actualBoundingBoxLeft)) + 2 * pad;
  const H = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 2 * pad;
  const tela = document.createElement('canvas');
  tela.width = W; tela.height = H;
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.font = fonte; ctx.letterSpacing = medidor.letterSpacing; ctx.fillStyle = '#000';
  ctx.fillText(texto, pad, pad + m.actualBoundingBoxAscent);
  const rgba = ctx.getImageData(0, 0, W, H).data;
  const alfa = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) alfa[i] = rgba[i * 4 + 3] / 255;
  const v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : alfa[y * W + x]);
  const L = 0.5, pontos = new Map(), vizinhos = new Map();
  const ligar = (a, b) => {
    if (!vizinhos.has(a)) vizinhos.set(a, []);
    if (!vizinhos.has(b)) vizinhos.set(b, []);
    vizinhos.get(a).push(b); vizinhos.get(b).push(a);
  };
  for (let y = -1; y < H; y++) {
    for (let x = -1; x < W; x++) {
      const tl = v(x, y), tr = v(x + 1, y), br = v(x + 1, y + 1), bl = v(x, y + 1);
      const caso = (tl > L ? 8 : 0) | (tr > L ? 4 : 0) | (br > L ? 2 : 0) | (bl > L ? 1 : 0);
      if (caso === 0 || caso === 15) continue;
      const C = 'h' + x + ',' + y, B = 'h' + x + ',' + (y + 1), E = 'v' + x + ',' + y, D = 'v' + (x + 1) + ',' + y;
      const ponto = (k) => {
        if (pontos.has(k)) return;
        if (k === C) pontos.set(k, [x + (L - tl) / (tr - tl), y]);
        else if (k === B) pontos.set(k, [x + (L - bl) / (br - bl), y + 1]);
        else if (k === E) pontos.set(k, [x, y + (L - tl) / (bl - tl)]);
        else pontos.set(k, [x + 1, y + (L - tr) / (br - tr)]);
      };
      const centro = (tl + tr + br + bl) / 4 > L;
      const seg = {
        1: [[E, B]], 14: [[E, B]], 2: [[B, D]], 13: [[B, D]], 3: [[E, D]], 12: [[E, D]], 4: [[C, D]], 11: [[C, D]],
        6: [[C, B]], 9: [[C, B]], 7: [[E, C]], 8: [[E, C]],
        5: centro ? [[E, C], [B, D]] : [[C, D], [E, B]],
        10: centro ? [[C, D], [E, B]] : [[E, C], [B, D]],
      }[caso];
      for (const [a, b] of seg) { ponto(a); ponto(b); ligar(a, b); }
    }
  }
  const visto = new Set(), contornos = [];
  for (const inicio of vizinhos.keys()) {
    if (visto.has(inicio)) continue;
    const laco = [];
    let anterior = null, atual = inicio;
    for (;;) {
      visto.add(atual); laco.push(pontos.get(atual));
      const [n1, n2] = vizinhos.get(atual);
      const proximo = n1 !== anterior ? n1 : n2;
      anterior = atual; atual = proximo;
      if (atual === inicio || visto.has(atual)) break;
    }
    if (laco.length > 4) contornos.push(laco);
  }
  const rdp = (pts, eps) => {
    const manter = new Uint8Array(pts.length);
    manter[0] = manter[pts.length - 1] = 1;
    const pilha = [[0, pts.length - 1]];
    while (pilha.length) {
      const [i, j] = pilha.pop();
      const [x1, y1] = pts[i], [x2, y2] = pts[j];
      const dx = x2 - x1, dy = y2 - y1, comp = Math.hypot(dx, dy);
      let dMax = 0, k = -1;
      for (let n = i + 1; n < j; n++) {
        const [x0, y0] = pts[n];
        const d = comp ? Math.abs(dy * x0 - dx * y0 + x2 * y1 - y2 * x1) / comp : Math.hypot(x0 - x1, y0 - y1);
        if (d > dMax) { dMax = d; k = n; }
      }
      if (dMax > eps) { manter[k] = 1; pilha.push([i, k], [k, j]); }
    }
    return pts.filter((_, n) => manter[n]);
  };
  return contornos.map((laco) => {
    let longe = 0, dMax = -1;
    laco.forEach(([x, y], n) => { const d = Math.hypot(x - laco[0][0], y - laco[0][1]); if (d > dMax) { dMax = d; longe = n; } });
    const a = rdp(laco.slice(0, longe + 1), 0.35), b = rdp(laco.slice(longe).concat([laco[0]]), 0.35);
    return a.slice(0, -1).concat(b.slice(0, -1));
  });
}

/* Encaixa os contornos numa caixa (largura e altura máximas), centralizados em (cx, cy) */
function caminho(contornos, { maxL, maxA, cx, cy }) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of contornos) for (const [x, y] of c) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const s = Math.min(maxL / (x1 - x0), maxA / (y1 - y0));
  const ox = cx - ((x0 + x1) / 2) * s, oy = cy - ((y0 + y1) / 2) * s;
  const n = (v) => String(+v.toFixed(2));
  return contornos.map((c) => 'M' + c.map(([x, y]) => n(x * s + ox) + ' ' + n(y * s + oy)).join('L') + 'Z').join('');
}

function pagina(fontes, css, corpo, script = '') {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>${fontes}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow:hidden}
body{-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
${css}</style></head><body>${corpo}<script>${script}</script></body></html>`;
}

/* Grão de papel igual ao do site (feTurbulence), com cor e intensidade como parâmetros */
function grao(rgb, alfa, deslocamento) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} 0 0 0 ${alfa} ${deslocamento}'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* Script de página: espera fontes e imagens e escolhe o maior tamanho em que o nome cabe em maxL,
   primeiro numa linha e, se não couber, em duas (antes da última palavra ou na quebra mais equilibrada) */
const SCRIPT_AJUSTE = `
window.fontesProntas = function () {
  return Promise.all(['400 40px "Fonte do Cartao"', '500 40px "Fonte do Cartao"', '600 40px "Fonte do Cartao"', '700 40px "Fonte do Cartao"']
    .map(function (f) { return document.fonts.load(f).catch(function () {}); })).then(function () { return document.fonts.ready; });
};
window.imagensProntas = function () {
  return Promise.all(Array.prototype.map.call(document.images, function (im) { return im.decode().catch(function () {}); }));
};
window.ajustarNome = function (el, nome, o) {
  var p = nome.split(/\\s+/), duas = [];
  if (p.length > 1) {
    duas.push([p.slice(0, -1).join(' '), p[p.length - 1]]);
    var melhor = null;
    for (var k = 1; k < p.length; k++) {
      var a = p.slice(0, k).join(' '), b = p.slice(k).join(' '), d = Math.max(a.length, b.length);
      if (!melhor || d < melhor.d) melhor = { d: d, l: [a, b] };
    }
    duas.push(melhor.l);
  }
  function cabe(linhas, t) {
    el.style.fontSize = t + 'px';
    el.textContent = '';
    linhas.forEach(function (s) { var e = document.createElement('span'); e.textContent = s; el.appendChild(e); });
    return Array.prototype.every.call(el.children, function (s) { return s.getBoundingClientRect().width <= o.maxL; });
  }
  var t, i;
  for (t = o.umaLinha[0]; t >= o.umaLinha[1]; t--) if (cabe([nome], t)) return { tamanho: t, linhas: 1 };
  if (o.duasLinhas) for (t = o.duasLinhas[0]; t >= o.duasLinhas[1]; t--) for (i = 0; i < duas.length; i++) if (cabe(duas[i], t)) return { tamanho: t, linhas: 2 };
  cabe([nome], o.umaLinha[1]);
  return { tamanho: o.umaLinha[1], linhas: 1, estourou: true };
};`;

/* og.png: com foto, a foto num selo de anel duplo (como no site) é o destaque; sem foto, o monograma.
   Composição centralizada: se o WhatsApp recortar um quadrado do meio, a foto continua inteira.
   Papel liso, sem grão nem degradê: o ruído triplicaria o tamanho do PNG (o limite prático é 300 KB). */
function htmlOg({ fontes, c, nome, subtitulo, monograma, foto }) {
  const partes = subtitulo.split(/\s*·\s*/).map(esc).join(' <span class="sep">·</span> ');
  const css = `
body{width:1200px;height:630px;background:${c.papel}}
.og{position:relative;width:1200px;height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${c.tinta};
  background:${c.papel}}
.og::after{content:"";position:absolute;inset:26px;border:1.5px solid ${c.fio};border-radius:26px}
.rotulo{font:600 22px/1 ${SANS};letter-spacing:.24em;text-transform:uppercase;color:${c['tinta-3']};padding-left:.24em}
.selo{flex:none;width:250px;height:250px;margin-top:26px;padding:13px;border-radius:50%;box-shadow:inset 0 0 0 2.5px ${c.anel}}
.selo img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;background:#000;box-shadow:0 0 0 2.5px ${c['anel-2']}}
.mono{flex:none;width:104px;height:104px;margin-top:30px;border-radius:50%;
  box-shadow:inset 0 0 0 1.6px ${c.anel},inset 0 0 0 6.5px ${c.papel},inset 0 0 0 8px ${c['anel-2']}}
.mono svg{display:block;width:104px;height:104px}
.nome{margin-top:28px;font:700 100px/1.08 ${TITULO};letter-spacing:-.025em}
.nome span{display:block;width:max-content;margin:0 auto}
.sub{margin-top:${foto ? 16 : 22}px;font:500 ${foto ? 46 : 42}px/1.3 ${SANS};color:${c['tinta-2']};letter-spacing:.005em}
.sep{color:${c.acento};padding:0 .12em}`;
  const destaque = foto
    ? `<div class="selo"><img src="${foto.dataUrl}" alt=""></div>`
    : `<div class="mono"><svg viewBox="0 0 104 104" aria-hidden="true"><path fill="${c.acento}" fill-rule="evenodd" d="${monograma}"/></svg></div>`;
  const corpo = `<div class="og"><p class="rotulo">${esc(ROTULO_OG)}</p>${destaque}<h1 class="nome"></h1><p class="sub">${partes}</p></div>`;
  const ajuste = foto ? { umaLinha: [112, 64], duasLinhas: [60, 44], maxL: 1000 } : { umaLinha: [112, 90], duasLinhas: [112, 64], maxL: 660 };
  const script = SCRIPT_AJUSTE + `Promise.all([fontesProntas(), imagensProntas()]).then(function () {` +
    `window.__nome = ajustarNome(document.querySelector('.nome'), ${JSON.stringify(nome)}, ${JSON.stringify(ajuste)});` +
    `var im = document.querySelector('.selo img'); window.__foto = im ? { l: im.naturalWidth, a: im.naturalHeight, exibida: im.getBoundingClientRect().width } : null;` +
    `var o = document.querySelector('.og').getBoundingClientRect(), r = document.querySelector('.rotulo').getBoundingClientRect(), s = document.querySelector('.sub').getBoundingClientRect();` +
    `window.__cabe = r.top >= o.top + 40 && s.bottom <= o.bottom - 40; window.__pronto = true; });`;
  return pagina(fontes, css, corpo, script);
}

function htmlIcone({ fontes, c, monograma }) {
  const css = `
body{width:180px;height:180px;background:${c.acento}}
.ic{position:relative;width:180px;height:180px;background:radial-gradient(130% 90% at 50% 0%,rgba(255,255,255,.12),transparent 60%),${c.acento}}
.anel{position:absolute;left:24px;top:24px;width:132px;height:132px;border-radius:50%;
  box-shadow:inset 0 0 0 1.6px ${comAlfa(c['sobre-acento'], 0.7)},inset 0 0 0 7px ${c.acento},inset 0 0 0 8.4px ${comAlfa(c['sobre-acento'], 0.3)}}
svg{position:absolute;inset:0;width:180px;height:180px}`;
  const corpo = `<div class="ic"><div class="anel"></div><svg viewBox="0 0 180 180" aria-hidden="true"><path fill="${c['sobre-acento']}" fill-rule="evenodd" d="${monograma}"/></svg></div>`;
  return pagina(fontes, css, corpo, 'window.__pronto = true;');
}

/* Fundo de tela da tela de bloqueio (sem foto): nome, QR num bloco branco, frase e endereço */
function htmlFundo({ fontes, c, nome, url, matriz, logo, larguraPx, alturaPx }) {
  const D = 3; /* densidade de pixels do celular: a página é desenhada em px CSS como num aparelho real */
  const W = larguraPx / D, H = alturaPx / D;
  const n = matriz.length + 8; /* módulos, com a margem branca de 4 de cada lado */
  const modulo = Math.floor((0.63 * larguraPx) / n); /* px reais por módulo, inteiro para bordas nítidas */
  const ladoPx = modulo * n;
  const topoPx = Math.round(0.625 * alturaPx - ladoPx / 2); /* centro do QR em 62,5% da altura */
  const lado = ladoPx / D, topo = topoPx / D, esquerda = Math.round((larguraPx - ladoPx) / 2) / D;
  const exibicao = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const raio = (modulo * 2.5) / D;
  const css = `
body{width:${W}px;height:${H}px;background:${c.papel}}
.fundo{position:relative;width:${W}px;height:${H}px;color:${c.tinta};text-align:center;
  background:${grao([1, 0.95, 0.88], 0.1, -0.05)},radial-gradient(70% 42% at 50% 60%,rgba(255,255,255,.05),transparent 70%),${c.papel}}
.nome{position:absolute;left:0;right:0;bottom:${H - topo + 26}px;font:700 30px/1.1 ${TITULO};letter-spacing:-.025em}
.nome span{display:block;width:max-content;margin:0 auto}
.nome span+span{margin-top:.04em}
.qr{position:absolute;left:${esquerda}px;top:${topo}px;width:${lado}px;height:${lado}px;border-radius:${raio}px;background:#fff;overflow:hidden;
  box-shadow:0 0 0 1px rgba(255,255,255,.08),0 24px 60px -24px rgba(0,0,0,.9)}
.qr svg{display:block;width:${lado}px;height:${lado}px}
.anel{position:absolute;left:${esquerda - 9}px;top:${topo - 9}px;width:${lado + 18}px;height:${lado + 18}px;border-radius:${raio + 9}px;
  border:1px solid ${c['anel-2']}}
.frase{position:absolute;left:0;right:0;top:${topo + lado + 30}px;font:500 17px/1.3 ${SANS};color:${c['tinta-2']}}
.url{position:absolute;left:0;right:0;top:${topo + lado + 64}px;font:500 11.5px/1.3 ${SANS};letter-spacing:.08em;color:${c['tinta-3']}}`;
  const corpo = `<div class="fundo"><h1 class="nome"></h1><div class="anel"></div>
<div class="qr">${svgDoQr(matriz, logo)}</div>
<p class="frase">${esc(FRASE_FUNDO)}</p><p class="url">${esc(exibicao)}</p></div>`;
  const ajuste = { umaLinha: [30, 22], duasLinhas: [26, 20], maxL: Math.round(W * 0.84) };
  const script = SCRIPT_AJUSTE + `fontesProntas().then(function () {` +
    `var el = document.querySelector('.nome'); window.__nome = ajustarNome(el, ${JSON.stringify(nome)}, ${JSON.stringify(ajuste)});` +
    `window.__topoTexto = el.getBoundingClientRect().top / ${H}; window.__baseTexto = document.querySelector('.url').getBoundingClientRect().bottom / ${H};` +
    `window.__pronto = true; });`;
  return { html: pagina(fontes, css, corpo, script), D, W, H, modulo, ladoPx, topoPx };
}

function htmlFavicon(c, monograma) {
  const cl = c.claro, es = c.escuro;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>.f{fill:${cl.acento}}.l{fill:${cl['sobre-acento']};stroke:${cl['sobre-acento']};stroke-width:.8;stroke-linejoin:round}` +
    `@media (prefers-color-scheme:dark){.f{fill:${es.acento}}.l{fill:${es['sobre-acento']};stroke:${es['sobre-acento']}}}</style>` +
    `<rect class="f" width="64" height="64" rx="15"/><path class="l" fill-rule="evenodd" d="${monograma}"/></svg>\n`;
}

async function fotografar(navegador, { html, largura, altura, escala = 1, saida }) {
  const pag = await navegador.newPage({ viewport: { width: largura, height: altura }, deviceScaleFactor: escala });
  const erros = [];
  pag.on('pageerror', (e) => erros.push(e.message));
  await pag.setContent(html, { waitUntil: 'load' });
  await pag.waitForFunction(() => window.__pronto === true, null, { timeout: 20000 });
  const info = await pag.evaluate(() => ({
    fonte: document.fonts.check('700 40px "Fonte do Cartao"'),
    nome: window.__nome, foto: window.__foto, cabe: window.__cabe,
    topoTexto: window.__topoTexto, baseTexto: window.__baseTexto,
  }));
  await pag.screenshot({ path: saida, type: 'png' });
  await pag.close();
  if (erros.length) falhar(`erro ao desenhar ${path.basename(saida)}: ${erros.join('; ')}`);
  if (info.nome && info.nome.estourou) console.warn(`Aviso: em ${path.basename(saida)} o nome ficou mais largo que o espaço previsto.`);
  return info;
}

async function principal() {
  const a = lerArgumentos(process.argv.slice(2));
  const cores = lerCores(a.site);
  const fontes = lerFontes(a.site);
  fs.mkdirSync(a.wallpapers, { recursive: true });
  const { chromium } = carregarPlaywright();

  const qr = gerarQr(a.url);
  const logoOn = lerLogoOn(a.site);
  fs.writeFileSync(path.join(a.site, 'qr.svg'), svgDoQr(qr.matriz, logoOn, (qr.matriz.length + 8) * 8) + '\n');
  const navegador = await chromium.launch();
  try {
    /* Monograma em vetor, contornado da fonte do site */
    const pag = await navegador.newPage();
    await pag.setContent(pagina(fontes, '', '<p style="font-family:' + TITULO.replace(/"/g, '&quot;') + '">' + esc(a.initials) + '</p>'));
    const contornos = await pag.evaluate(contornarNoNavegador, { texto: a.initials, familia: TITULO, espacamentoEm: 0.02, peso: 700 });
    const fonteOk = await pag.evaluate(() => document.fonts.check('700 40px "Fonte do Cartao"'));
    await pag.close();
    if (!contornos.length) falhar('não foi possível desenhar as iniciais');
    if (!fonteOk) console.warn('Aviso: a fonte do site não carregou; o monograma usou a fonte do sistema.');

    fs.writeFileSync(path.join(a.site, 'favicon.svg'), htmlFavicon(cores, caminho(contornos, { maxL: 49, maxA: 30, cx: 32, cy: 32 })));

    await fotografar(navegador, {
      html: htmlIcone({ fontes, c: cores.claro, monograma: caminho(contornos, { maxL: 84, maxA: 46, cx: 90, cy: 90 }) }),
      largura: 180, altura: 180, saida: path.join(a.site, 'apple-touch-icon.png'),
    });

    const og = await fotografar(navegador, {
      html: htmlOg({ fontes, c: cores.claro, nome: a.name, subtitulo: a.subtitle, foto: a.photo,
        monograma: caminho(contornos, { maxL: 56, maxA: 31, cx: 52, cy: 52 }) }),
      largura: 1200, altura: 630, saida: path.join(a.site, 'og.png'),
    });
    if (!og.cabe) console.warn('Aviso: em og.png o texto ficou perto demais da borda; encurte o nome ou o subtítulo.');
    if (og.foto) {
      if (Math.abs(og.foto.l - og.foto.a) > 2) console.warn(`Aviso: a foto tem ${og.foto.l} x ${og.foto.a} px; ela foi recortada no centro. Prefira uma foto quadrada.`);
      if (Math.min(og.foto.l, og.foto.a) < og.foto.exibida) console.warn(`Aviso: a foto tem só ${Math.min(og.foto.l, og.foto.a)} px; no og.png ela aparece com ${Math.round(og.foto.exibida)} px e pode ficar borrada.`);
    }

    for (const [arquivo, largura, altura] of [['fundo-de-tela-iphone.png', 1179, 2556], ['fundo-de-tela-android.png', 1080, 2400]]) {
      const f = htmlFundo({ fontes, c: cores.escuro, nome: a.name, url: a.url, matriz: qr.matriz, logo: logoOn, larguraPx: largura, alturaPx: altura });
      const info = await fotografar(navegador, { html: f.html, largura: f.W, altura: f.H, escala: f.D, saida: path.join(a.wallpapers, arquivo) });
      if (info.topoTexto < 0.35) console.warn(`Aviso: em ${arquivo} o nome começa em ${(info.topoTexto * 100).toFixed(1)}% da altura e pode ficar sob o relógio.`);
      if (info.baseTexto > 0.9) console.warn(`Aviso: em ${arquivo} o texto desce até ${(info.baseTexto * 100).toFixed(1)}% da altura e pode ficar sob os botões.`);
      console.log(`${arquivo}: QR com ${f.ladoPx} px (${((f.ladoPx / largura) * 100).toFixed(1)}% da largura, ${f.modulo} px por módulo), ` +
        `de ${((f.topoPx / altura) * 100).toFixed(1)}% a ${(((f.topoPx + f.ladoPx) / altura) * 100).toFixed(1)}% da altura; ` +
        `texto de ${(info.topoTexto * 100).toFixed(1)}% a ${(info.baseTexto * 100).toFixed(1)}%`);
    }
  } finally {
    await navegador.close();
  }

  const tam = (p) => `${(fs.statSync(p).size / 1024).toFixed(1)} KB`;
  console.log(`QR: versão ${qr.versao}, correção ${String(qr.erro).toUpperCase()}, ${a.url}`);
  for (const f of ['og.png', 'apple-touch-icon.png', 'favicon.svg', 'qr.svg']) console.log(`${path.join(a.site, f)}  ${tam(path.join(a.site, f))}`);
  for (const f of ['fundo-de-tela-iphone.png', 'fundo-de-tela-android.png']) console.log(`${path.join(a.wallpapers, f)}  ${tam(path.join(a.wallpapers, f))}`);
  if (fs.statSync(path.join(a.site, 'og.png')).size > 300 * 1024) console.warn('Aviso: og.png passou de 300 KB; o WhatsApp pode não mostrar a prévia.');
}

principal().catch((e) => falhar(e && e.stack ? e.stack : String(e)));
