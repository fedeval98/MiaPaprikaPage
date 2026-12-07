# Mia Paprika CMS Backend (Cloudflare Worker + D1 + R2)

API REST liviana para editar todas las secciones del sitio en vivo desde `/admin` (Vercel frontend -> Cloudflare Worker backend), con base de datos **D1** (incluyendo historial de últimas 20 versiones por sección) y subida directa de imágenes/videos al bucket **R2 `miapaprika`**.

## Endpoints
- `GET /api/health` — estado del Worker, D1 y R2.
- `GET /api/content` — contenido público agrupado (`site`, `home`, `commissions`, `portfolio`, `terms`).
- `POST /api/auth/login` — valida `ADMIN_PASSWORD` y devuelve JWT firmado (7 días).
- `GET /api/auth/verify` — valida token Bearer actual.
- `PUT /api/admin/content` — guardado masivo o inicialización completa de todas las secciones.
- `PUT /api/admin/content/:section` — guarda una sección (`site` | `home` | `commissions` | `portfolio` | `terms`) y registra snapshot en `section_history`.
- `GET /api/admin/history/:section` — lista los últimos 15 snapshots para restaurar con 1 clic.
- `POST /api/admin/upload` — sube imagen/video directo en 1 request (`.webp`, `.png`, `.jpg`, `.gif`, `.avif`, `.svg`, `.mp4`, `.webm`, `.mov`, hasta 50 MB) a **R2 `miapaprika`**.
- `POST /api/admin/upload/multipart/start` / `PUT /api/admin/upload/multipart/part` / `POST /api/admin/upload/multipart/complete` / `POST /api/admin/upload/multipart/abort` — subida multiparte por chunks de 10 MiB para videos/archivos pesados de hasta **1 GB** en **R2 `miapaprika`**.
- `DELETE /api/admin/media` — elimina un archivo por `key` en R2.

## Variables & Bindings necesarios
- **D1 Binding**: `DB` -> database `miapaprika-cms` (ejecutar `worker/schema.sql`).
- **R2 Binding**: `MEDIA` -> bucket `miapaprika`.
- **Secrets** (no commitear):
  - `ADMIN_PASSWORD` — contraseña para ingresar a `/admin`.
  - `SESSION_SECRET` — string aleatorio largo para firmar tokens JWT.
- **Vars**:
  - `MEDIA_PUBLIC_URL` — `https://pub-ab127bd808a04af0b937365274f34fba.r2.dev`
  - `ALLOWED_ORIGINS` — `http://localhost:*,http://127.0.0.1:*,https://*.vercel.app` (o el dominio propio final).
