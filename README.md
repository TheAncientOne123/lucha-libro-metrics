# Lucha Libro Metrics

Plataforma privada para publicar historias cortas, conversar sobre ellas con un grupo de lectores y exportar datasets listos para pandas y futuros análisis con ML o LLM. Las evaluaciones estructuradas de la primera etapa se conservan como histórico de solo lectura.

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

El seed exige `SEED_ADMIN_PASSWORD` y `SEED_READER_PASSWORD` de al menos 12 caracteres. Recrea los datos de desarrollo, crea `admin`, cinco lectores, seis historias históricas, peticiones, comentarios y evaluaciones ficticias anteriores. No reutilices esas claves en producción.

6. Inicia el proyecto:

```bash
npm run dev
```

Abre [http://localhost:3001](http://localhost:3001).

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `DATABASE_URL` | Conexión PostgreSQL principal de Prisma |
| `DATABASE_URL_TEST` | Base aislada para pruebas de integración |
| `NEXT_PUBLIC_APP_URL` | URL pública de desarrollo/despliegue |
| `SESSION_COOKIE_NAME` | Nombre de la cookie opaca de sesión |
| `ADMIN_NAME` | Nombre usado por el bootstrap no destructivo de producción |
| `ADMIN_USERNAME` | Username usado por el bootstrap no destructivo de producción |
| `ADMIN_PASSWORD` | Contraseña temporal para el bootstrap; no debe persistirse en Vercel |
| `SEED_ADMIN_USERNAME` | Username del administrador creado por seed |
| `SEED_ADMIN_PASSWORD` | Contraseña de desarrollo del administrador |
| `SEED_READER_PASSWORD` | Contraseña común de los lectores ficticios |

## Administrador y seguridad

No existe autorregistro. En una base de producción vacía, crea el primer administrador y el catálogo de reacciones sin borrar datos:

```powershell
$env:ADMIN_NAME = "Administrador"
$env:ADMIN_USERNAME = "admin"
$env:ADMIN_PASSWORD = Read-Host "Contraseña de producción" -MaskInput
npm.cmd run db:create-admin
Remove-Item Env:ADMIN_NAME, Env:ADMIN_USERNAME, Env:ADMIN_PASSWORD
```

El comando se niega a crear una segunda cuenta administrativa y nunca reemplaza una contraseña existente. No uses `db:seed` en producción: ese comando elimina y recrea los datos de desarrollo.

El administrador puede crear las demás cuentas desde `/admin/users/new`. Las contraseñas se procesan con Argon2id; nunca se muestran ni exportan. Las sesiones guardan únicamente el SHA-256 de un token aleatorio, expiran en siete días y se invalidan al desactivar una cuenta o restablecer su contraseña.

Al crear o revisar una historia, la persona que proporcionó el prompt debe seleccionarse entre los lectores registrados escribiendo `@username`. La revisión conserva su UUID como clave foránea; una desactivación posterior no rompe el historial.

Las historias anteriores conservan el formato `Palabra 1 + Palabra 2 + Emoción`. Todas las historias nuevas se crean con `Lugar + Objeto + Emoción`. Cada revisión registra explícitamente su tipo de prompt, por lo que ambos formatos pueden analizarse sin reinterpretar datos antiguos.

Cada lector puede publicar un comentario por historia y editarlo posteriormente. Los comentarios son texto plano, se vinculan con la revisión comentada y son visibles para todos los lectores autenticados. El formulario anterior de ratings y reacciones ya no acepta respuestas nuevas.

Desde `/requests`, un lector puede pedir una historia proponiendo `Lugar + Objeto + Emoción` y consultar el estado de sus peticiones. El administrador recibe las nuevas solicitudes en `/admin/requests`; al convertir una petición en historia, el prompt, el lector proponente y la historia quedan vinculados transaccionalmente. Las vistas de historias identifican al proponente únicamente mediante `@username`; los registros históricos sin vínculo muestran “No registrado”.

Cada lector tiene uno de ocho colores seguros. Puede cambiarlo desde `/profile`, y el color se aplica inmediatamente a todas las tarjetas de historias cuyo prompt proporcionó. Los lectores existentes se distribuyen determinísticamente entre la paleta y las cuentas nuevas reciben el color menos utilizado.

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

Las migraciones crean restricciones SQL de ratings históricos, tiempo, forma del prompt, longitud de comentarios y estados de peticiones, además de la secuencia monotónica `story_code_seq` para códigos `HIS-*` no reutilizables. La migración `20260828000000_place_object_comments` marca las revisiones existentes como históricas sin modificar sus palabras; `20260828010000_story_requests` añade la bandeja relacional de solicitudes y `20260828020000_user_colors` asigna la paleta de lectores sin alterar historias existentes.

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

El E2E recorre creación de lector, selección de color, envío de una petición, conversión de esa petición en historia, publicación, tarjeta coloreada, comentario compartido, analytics y descarga de `comments.csv` y `story-requests.csv`.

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

El administrador puede descargar `stories.csv`, `users.csv`, `comments.csv` y `story-requests.csv`. Los CSV conservan también el color analítico del lector y del proveedor del prompt. Cada fila de peticiones conserva al lector, el prompt, su estado y la historia resultante; cada comentario incorpora el lector, la revisión exacta, el texto de la historia y el prompt correspondiente. Las exportaciones `feedback.csv`, `reactions.csv` y `story-feedback-dataset.csv` permanecen disponibles exclusivamente para los datos históricos del formulario anterior.

Los CSV distinguen `prompt_type`, `place`, `object_word`, `word_1`, `word_2` y `emotion_word`. Usan fechas UTC ISO-8601, IDs UUID estables y nombres de columna `snake_case`.

Los promedios nunca sustituyen las observaciones individuales. SELF_ASSESSMENT y LLM_ANALYSIS no se implementan aún; podrán relacionarse posteriormente mediante el `storyCode` inmutable.
