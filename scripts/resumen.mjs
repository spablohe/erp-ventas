// Informe de pruebas consolidado.
//
// Lee los resultados que deja cada herramienta en <carpeta>/<herramienta>/ y genera:
//   - <carpeta>/index.html: portada con el estado de cada prueba y enlaces a los informes detallados
//   - <carpeta>/resumen.md:  la misma información en Markdown (se añade al resumen del workflow)
//
// Uso: node scripts/resumen.mjs informes
import { readFileSync, writeFileSync, existsSync, appendFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2] ?? 'informes';
const leer = (...p) => { const f = join(dir, ...p); return existsSync(f) ? readFileSync(f, 'utf8') : null; };

// ---------- JUnit (Playwright y Flutter) ----------
function junit(xml) {
  if (!xml) return null;
  let tests = 0, fallos = 0, omitidas = 0;
  for (const m of xml.matchAll(/<testsuite\b([^>]*)>/g)) {
    const a = (n) => Number((m[1].match(new RegExp(`\\b${n}="(\\d+)"`)) ?? [0, 0])[1]);
    tests += a('tests'); fallos += a('failures') + a('errors'); omitidas += a('skipped');
  }
  const fallidas = [];
  for (const m of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    if (!/<(failure|error)\b/.test(m[2] ?? '')) continue;
    const nombre = (m[1].match(/\bname="([^"]*)"/) ?? [, '?'])[1];
    fallidas.push(nombre.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<'));
  }
  return { tests, fallos, omitidas, fallidas };
}

// ---------- Cobertura (lcov) ----------
function cobertura(lcov) {
  if (!lcov) return null;
  let lf = 0, lh = 0;
  for (const m of lcov.matchAll(/^LF:(\d+)$/gm)) lf += Number(m[1]);
  for (const m of lcov.matchAll(/^LH:(\d+)$/gm)) lh += Number(m[1]);
  return lf ? (100 * lh) / lf : null;
}

// ---------- ZAP ----------
function zap(json) {
  if (!json) return null;
  const r = { Alto: 0, Medio: 0, Bajo: 0, Informativo: 0 };
  const nombres = { 3: 'Alto', 2: 'Medio', 1: 'Bajo', 0: 'Informativo' };
  for (const s of JSON.parse(json).site ?? []) for (const a of s.alerts) r[nombres[a.riskcode]]++;
  return r;
}

// ---------- Lighthouse ----------
function lighthouse(json) {
  if (!json) return null;
  return JSON.parse(json).filter((r) => r.isRepresentativeRun).map((r) => ({
    url: new URL(r.url).pathname, html: r.htmlPath.split('/').pop(), ...r.summary,
  }));
}

// ---------- Recogida ----------
const pw = junit(leer('playwright', 'junit.xml'));
const fl = junit(leer('flutter', 'junit.xml'));
const cov = cobertura(leer('flutter', 'lcov.info'));
const jm = leer('jmeter', 'resultado.md');
const zw = zap(leer('zap', 'zap-web.json'));
const za = zap(leer('zap', 'zap-api.json'));
const lh = lighthouse(leer('lighthouse', 'manifest.json'));

const UMBRAL_COBERTURA = 80;
const UMBRALES_LH = { performance: 0.9, accessibility: 0.95, 'best-practices': 0.9 };
const ok = (b) => (b ? '✅' : '❌');
const estadoJm = jm ? !jm.includes('❌ no cumple') : null;
const zapOk = (z) => z && z.Alto === 0 && z.Medio === 0;

const filas = [
  ['Pruebas E2E y de API', 'Playwright', pw && pw.fallos === 0,
    pw ? `${pw.tests - pw.fallos - pw.omitidas} de ${pw.tests} superadas` : 'sin resultados', 'playwright/html/index.html'],
  ['Pruebas unitarias y de widgets', 'Flutter Test', fl && fl.fallos === 0,
    fl ? `${fl.tests - fl.fallos - fl.omitidas} de ${fl.tests} superadas` : 'sin resultados', 'flutter/cobertura/index.html'],
  ['Cobertura de la app', 'Flutter Test + lcov', cov !== null && cov >= UMBRAL_COBERTURA,
    cov !== null ? `${cov.toFixed(1)} % de líneas (mínimo ${UMBRAL_COBERTURA} %)` : 'sin resultados', 'flutter/cobertura/index.html'],
  ['Carga y estrés', 'JMeter', estadoJm, jm ? (estadoJm ? 'cumple los umbrales' : 'no cumple los umbrales') : 'sin resultados', 'jmeter/panel/index.html'],
  ['Seguridad del frontal', 'ZAP (baseline)', zapOk(zw),
    zw ? `${zw.Alto} altas · ${zw.Medio} medias · ${zw.Bajo} bajas` : 'sin resultados', 'zap/zap-web.html'],
  ['Seguridad de la API', 'ZAP (API)', zapOk(za),
    za ? `${za.Alto} altas · ${za.Medio} medias · ${za.Bajo} bajas` : 'sin resultados', 'zap/zap-api.html'],
  ...(lh ?? []).map((r) => {
    const bien = Object.entries(UMBRALES_LH).every(([k, v]) => r[k] >= v);
    return [`Calidad web ${r.url}`, 'Lighthouse', bien,
      `rendimiento ${Math.round(r.performance * 100)} · accesibilidad ${Math.round(r.accessibility * 100)} · buenas prácticas ${Math.round(r['best-practices'] * 100)}`,
      `lighthouse/${r.html}`];
  }),
];
const todoOk = filas.every((f) => f[2]);

// ---------- Markdown ----------
const md = [
  `## Informe de pruebas: ${todoOk ? '✅ todo correcto' : '❌ hay pruebas que no se cumplen'}`, '',
  '| Prueba | Herramienta | Estado | Resultado |', '|---|---|:---:|---|',
  ...filas.map(([p, h, e, r]) => `| ${p} | ${h} | ${e === null ? '—' : ok(e)} | ${r} |`), '',
  ...(pw?.fallidas.length ? ['**Pruebas de Playwright que fallan**', '', ...pw.fallidas.map((n) => `- ${n}`), ''] : []),
  ...(fl?.fallidas.length ? ['**Pruebas de Flutter que fallan**', '', ...fl.fallidas.map((n) => `- ${n}`), ''] : []),
  jm ?? '',
].join('\n');
writeFileSync(join(dir, 'resumen.md'), md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
console.log(md);

// ---------- HTML ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const commit = process.env.GITHUB_SHA ? process.env.GITHUB_SHA.slice(0, 7) : 'local';
const fecha = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
const lista = (titulo, nombres) => nombres?.length
  ? `<h2>${titulo}</h2><ul>${nombres.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '';
const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Informe de pruebas · ERP Meseta</title>
<style>
 body{font-family:system-ui,sans-serif;max-width:1000px;margin:2rem auto;padding:0 1rem;color:#2b2b2b}
 h1{color:#00769a;margin-bottom:.2rem} .meta{color:#6b7280;margin-top:0}
 .estado{display:inline-block;padding:.3rem .8rem;border-radius:999px;font-weight:600;
   background:${todoOk ? '#e3efc0' : '#fde8e8'};color:${todoOk ? '#3f4d00' : '#8a1c1c'}}
 table{width:100%;border-collapse:collapse;margin-top:1rem} th,td{text-align:left;padding:.5rem;border-bottom:1px solid #e5e7eb}
 th{background:#00769a;color:#fff} td.e{text-align:center;font-size:1.2rem} a{color:#00769a}
</style></head><body>
<h1>Informe de pruebas</h1>
<p class="meta">ERP Meseta · módulo de Ventas · commit ${esc(commit)} · ${esc(fecha)}</p>
<p class="estado">${todoOk ? 'Todas las pruebas cumplen sus criterios' : 'Hay pruebas que no cumplen sus criterios'}</p>
<table><thead><tr><th>Prueba</th><th>Herramienta</th><th>Estado</th><th>Resultado</th><th>Informe</th></tr></thead><tbody>
${filas.map(([p, h, e, r, enlace]) => `<tr><td>${esc(p)}</td><td>${esc(h)}</td><td class="e">${e === null ? '—' : ok(e)}</td>
<td>${esc(r)}</td><td>${existsSync(join(dir, enlace)) ? `<a href="${enlace}">abrir</a>` : '—'}</td></tr>`).join('\n')}
</tbody></table>
${lista('Pruebas de Playwright que fallan', pw?.fallidas)}
${lista('Pruebas de Flutter que fallan', fl?.fallidas)}
</body></html>`;
writeFileSync(join(dir, 'index.html'), html);
process.exit(0);
