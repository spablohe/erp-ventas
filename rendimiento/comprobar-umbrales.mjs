// Compara el informe de JMeter (statistics.json del panel HTML) con los umbrales
// de umbrales.json. Escribe una tabla en Markdown y termina con código 1 si
// algún criterio no se cumple, para que el workflow de GitHub Actions falle.
//
// Uso: node comprobar-umbrales.mjs <carpeta> [umbrales.json]   (lee <carpeta>/panel/statistics.json)
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const carpeta = process.argv[2] ?? 'informes/jmeter';
const fichUmbrales = process.argv[3] ?? join(dirname(fileURLToPath(import.meta.url)), 'umbrales.json');
const stats = JSON.parse(readFileSync(join(carpeta, 'panel', 'statistics.json'), 'utf8'));
const umbrales = JSON.parse(readFileSync(fichUmbrales, 'utf8'));

const filas = [];
let fallos = 0;
const comprobar = (nombre, s, u) => {
  const p95 = s.pct2ResTime, err = s.errorPct;
  const okP95 = p95 <= u.p95_ms, okErr = err <= u.errores_pct;
  const okRend = u.rendimiento_min_pet_s === undefined || s.throughput >= u.rendimiento_min_pet_s;
  if (!(okP95 && okErr && okRend)) fallos++;
  filas.push(`| ${nombre} | ${s.sampleCount} | ${Math.round(p95)} ms ${okP95 ? '✅' : '❌'} (≤ ${u.p95_ms}) | ` +
    `${err.toFixed(2)} % ${okErr ? '✅' : '❌'} (≤ ${u.errores_pct}) | ${s.throughput.toFixed(1)} pet/s${okRend ? '' : ' ❌'} |`);
};
for (const [nombre, u] of Object.entries(umbrales.porPeticion)) {
  if (stats[nombre]) comprobar(nombre, stats[nombre], u);
  else { fallos++; filas.push(`| ${nombre} | — | no se ha ejecutado ❌ | | |`); }
}
comprobar('**Total**', stats.Total, umbrales.total);

const md = [
  `### Rendimiento (JMeter): ${fallos ? '❌ no cumple los criterios' : '✅ cumple los criterios'}`, '',
  '| Petición | Muestras | p95 | Errores | Rendimiento |', '|---|---:|---|---|---:|', ...filas, '',
].join('\n');
console.log(md);
writeFileSync(join(carpeta, 'resultado.md'), md);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n');
process.exit(fallos ? 1 : 0);
