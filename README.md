# ERP Meseta · Ventas: ejemplo de pruebas automatizadas

Ejemplo de los apuntes de **Desarrollo de Interfaces** (2.º DAM). Un módulo de Ventas con:

| Carpeta | Contenido |
|---|---|
| `backend/` | API REST de pedidos (Spring Boot 3, Java 21). |
| `web/` | Frontal web (HTML, CSS y JavaScript) servido por Nginx. |
| `app/` | App Flutter de pedidos y sus pruebas (`flutter test`). |
| `e2e/` | Pruebas de API y extremo a extremo con **Playwright**. |
| `rendimiento/` | Plan de carga de **JMeter**, umbrales de aceptación y script que los comprueba. |
| `seguridad/` | Reglas de **ZAP** con la justificación de cada decisión. |
| `lighthouse/` | Auditoría de rendimiento y accesibilidad del frontal con **Lighthouse CI**. |
| `scripts/` | `pruebas-local.sh` (todo en local) y `resumen.mjs` (informe consolidado). |
| `.github/workflows/pruebas.yml` | Ejecuta todo en **GitHub Actions** y publica el informe. |

Ninguna de las herramientas tiene coste. El workflow usa runners `ubuntu-latest`, gratuitos sin límite en
repositorios públicos.

## Arrancar la aplicación

```bash
docker compose up -d --build --wait
```

- Frontal web: <http://localhost:8081>
- API y Swagger UI: <http://localhost:8082/swagger-ui.html>
- App Flutter: `cd app && flutter run -d macos` (o `-d chrome`, `-d windows`, `-d linux`).

## Ejecutar las pruebas

```bash
./scripts/pruebas-local.sh            # todas, y abre informes/index.html al terminar
cd e2e && npx playwright test         # solo Playwright
cd app && flutter test --coverage     # solo Flutter
```

## Historia del repositorio

El primer commit es la versión 1.0 **con defectos reales** que las pruebas detectan. Cada commit
siguiente corrige uno de ellos y añade, si hace falta, la prueba de regresión:

```bash
git log --oneline
git checkout <commit>   # para ver el estado de los informes en ese punto
```
