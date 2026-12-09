#!/usr/bin/env bash
# Ejecuta todas las pruebas en local contra el compose y genera informes/index.html.
# Requisitos: Docker, Node 20+, Flutter, JMeter y lcov (genhtml).
# Uso: ./scripts/pruebas-local.sh          (desde la raíz del repositorio)
set -u
cd "$(dirname "$0")/.."
RAIZ="$PWD"
rm -rf informes && mkdir -p informes/{playwright,flutter,jmeter,zap,lighthouse}

echo "▶ Arrancando la aplicación con Docker Compose"
docker compose up -d --build --wait

echo "▶ Playwright"
(cd e2e && npm ci --silent && npx playwright test)

echo "▶ Flutter Test"
(cd app && flutter test --coverage --coverage-path ../informes/flutter/lcov.info \
     --file-reporter json:../informes/flutter/resultados.json
 dart pub global run junitreport:tojunit --base "$PWD/" \
     --input ../informes/flutter/resultados.json --output ../informes/flutter/junit.xml
 genhtml -q ../informes/flutter/lcov.info -o ../informes/flutter/cobertura)

echo "▶ JMeter"
(cd rendimiento && jmeter -n -t ventas.jmx -Jusuarios=50 -Jduracion=60 \
     -l ../informes/jmeter/resultados.jtl -e -o ../informes/jmeter/panel -j ../informes/jmeter/jmeter.log \
 && node comprobar-umbrales.mjs ../informes/jmeter)

echo "▶ ZAP"
docker run --rm --add-host=host.docker.internal:host-gateway -v "$RAIZ/seguridad:/zap/wrk/:rw" -v "$RAIZ/informes/zap:/zap/wrk/informes:rw" \
  ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:8081 -c zap-reglas.tsv \
  -r informes/zap-web.html -J informes/zap-web.json -I
docker run --rm --add-host=host.docker.internal:host-gateway -v "$RAIZ/seguridad:/zap/wrk/:rw" -v "$RAIZ/informes/zap:/zap/wrk/informes:rw" \
  ghcr.io/zaproxy/zaproxy:stable zap-api-scan.py -t http://host.docker.internal:8082/v3/api-docs -f openapi -c zap-reglas.tsv \
  -r informes/zap-api.html -J informes/zap-api.json -I

echo "▶ Lighthouse"
(cd lighthouse && npm ci --silent && npx lhci autorun)

node scripts/resumen.mjs informes
echo "Informe: $RAIZ/informes/index.html"
