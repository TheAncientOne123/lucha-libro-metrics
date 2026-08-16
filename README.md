# Lucha Libro Metrics

Plataforma privada para publicar historias cortas, recopilar retroalimentación estructurada y exportar datasets listos para pandas, estadística y futuros análisis con ML o LLM.

## Requisitos

- Node.js 20.9 o posterior (probado con Node 24)
- npm
- Docker Desktop con Docker Compose

## Instalación

1. Copia `.env.example` a `.env` y cambia las contraseñas de seed.
2. Instala dependencias:

```bash
npm install
```

En PowerShell con ejecución de scripts restringida usa `npm.cmd` y `npx.cmd` en lugar de `npm` y `npx`.

3. Inicia PostgreSQL:

```bash
docker compose up -d db
```

4. Aplica migraciones y genera el cliente:

```bash
npm run db:generate
npm run db:deploy
```

5. Carga datos de prueba:

```bash
npm run db:seed
```

El seed exige `SEED_ADMIN_PASSWORD` y `SEED_READER_PASSWORD` de al menos 12 caracteres. Recrea los datos de desarrollo, crea `admin`, cinco lectores, seis historias y evaluaciones ficticias. No reutilices esas claves en producción.

6. Inicia el proyecto:

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión PostgreSQL principal de Prisma |
| `DATABASE_URL_TEST` | Base aislada para pruebas de integración |
| `NEXT_PUBLIC_APP_URL` | URL pública de desarrollo/despliegue |
| `SESSION_COOKIE_NAME` | Nombre de la cookie opaca de sesión |
| `SEED_ADMIN_USERNAME` | Username del administrador creado por seed |
| `SEED_ADMIN_PASSWORD` | Contraseña de desarrollo del administrador |
| `SEED_READER_PASSWORD` | Contraseña común de los lectores ficticios |

## Administrador y seguridad

No existe autorregistro. El administrador inicial se crea exclusivamente mediante el seed y puede crear las demás cuentas desde `/admin/users/new`. Las contraseñas se procesan con Argon2id; nunca se muestran ni exportan. Las sesiones guardan únicamente el SHA-256 de un token aleatorio, expiran en siete días y se invalidan al desactivar una cuenta o restablecer su contraseña.

Al crear o revisar una historia, la persona que proporcionó las palabras debe seleccionarse entre los lectores registrados escribiendo `@username`. La revisión conserva su UUID como clave foránea; una desactivación posterior no rompe el historial.

La autorización se comprueba en layouts, Server Actions, servicios y Route Handlers. React representa las historias como texto plano; no se admite HTML arbitrario.

## Migraciones

Durante desarrollo, después de modificar `prisma/schema.prisma`:

```bash
npm run db:migrate -- --name descripcion_del_cambio
```

En despliegue:

```bash
npm run db:deploy
```

La migración inicial también crea restricciones SQL de ratings/tiempo y la secuencia monotónica `story_code_seq` para códigos `HIS-*` no reutilizables.

## Pruebas y verificaciones

```bash
npm run lint
npm run typecheck
npm test
```

Para integración, prepara la base de pruebas y ejecuta:

```powershell
$env:DATABASE_URL=$env:DATABASE_URL_TEST
npx.cmd prisma migrate deploy
npm.cmd run test:integration
```

Para el E2E, restaura primero el seed de desarrollo. Playwright lee `SEED_ADMIN_USERNAME` y `SEED_ADMIN_PASSWORD` desde `.env`:

```bash
npx playwright install chromium
npm run test:e2e
```

El E2E recorre login administrativo, creación de lector e historia, publicación, evaluación del lector, protección de rutas, analytics y descarga del CSV combinado.

## Estructura

```text
src/app/          rutas, layouts, Server Actions y exportaciones
src/components/   formularios, navegación, tarjetas y gráficas
src/lib/          auth, validación, métricas, CSV y servicios de dominio
prisma/           schema, migraciones y seed determinista
tests/unit/       cálculos, validación y CSV
tests/integration servicios contra PostgreSQL real
tests/e2e/        flujo MVP en navegador
```

## Datos y exportaciones

El administrador puede descargar `stories.csv`, `users.csv`, `feedback.csv`, `reactions.csv` y `story-feedback-dataset.csv`. El dataset combinado usa una fila por evaluación, incorpora la revisión exacta que leyó cada persona y expone las reacciones en columnas one-hot. Fechas en UTC ISO-8601, IDs UUID estables y nombres de columna `snake_case`.

Los promedios nunca sustituyen las observaciones individuales. SELF_ASSESSMENT y LLM_ANALYSIS no se implementan aún; podrán relacionarse posteriormente mediante el `storyCode` inmutable.
