# Changelog

## 06-12-2026

### Backend CMS en Cloudflare + Panel `/admin` en vivo (`worker/`, `src/ContentContext.jsx`, `src/Admin.jsx`, páginas públicas)
- **API CMS Serverless en Cloudflare Workers + D1 + R2 (`worker/`)**:
  - Agregados `worker/cloudflare.config.ts`, `worker/schema.sql`, `worker/src/index.js` y `worker/README.md` con base **D1 (`miapaprika-cms`)** para almacenar las 5 secciones (`site`, `home`, `commissions`, `portfolio`, `terms`) más historial automático de hasta 20 snapshots por sección (`section_history`), y bucket **R2 (`miapaprika`)** con subida directa hasta 50 MB y **subida multiparte en chunks de 10 MiB hasta 1 GB** (`/api/admin/upload/multipart/*`) para videos pesados.
  - Autenticación de administrador (`POST /api/auth/login` + `GET /api/auth/verify`) mediante comparación segura SHA-256/`timingSafeEqual` contra `ADMIN_PASSWORD` y JWT HMAC-SHA256 con CORS configurable para **Vercel** (`ALLOWED_ORIGINS` + previews `*.vercel.app`).
- **Contexto global con fallback instantáneo (`src/ContentContext.jsx`, `src/Consts.js`, `.env.example`)**:
  - Creado `SiteContentProvider` + `useSiteContent()` que consume `${VITE_CMS_API_URL}/api/content` al cargar el sitio en Vercel haciendo deep-merge sobre `consts.defaultCmsSections()` para cero pantalla en blanco ni regresiones si la API no está configurada o tarda en responder.
- **Todas las secciones conectadas al CMS (`src/Home.jsx`, `src/Commissions.jsx`, `src/Portfolio.jsx`, `src/Terms.jsx`, `src/shared.jsx`, `src/App.jsx`)**:
  - Hero, Estado de Comisiones, Testimonios, My Work, precios y tiers de VTuber Models / Illustrations, galería y clientes de Portfolio, Términos y Condiciones, enlaces sociales, correo de contacto y footer ahora leen del contenido vivo sin romper sus diseños ni animaciones originales.
- **Panel visual `/admin` y vista previa `/admin/preview` (`src/Admin.jsx`, `src/AdminPreview.jsx`, `src/cmsClient.js`, `src/ContentContext.jsx`, `src/App.jsx`)**:
  - Rutas lazy `/admin` y `/admin/preview` (0 KB extra para visitantes normales) en español claro sin tecnicismos para editar textos, precios, tiers, add-ons, clientes por año, redes, estado abierto/cerrado, términos y subir arte/videos directos a R2.
  - Fechas automáticas al guardar (`Page updated DD-MM-YYYY` en portada y `Last price update DD/MM/YYYY` en comisiones).
  - Vista previa interactiva antes de publicar en `/admin/preview` accesible desde **Vista previa** (botón con ícono de ojo), con cambio entre Inicio/Comisiones/Portfolio/Términos y publicación directa sin perder cambios pendientes, más **Cerrar sesión** redirigiendo al inicio (`/`).

---

## 29-11-2026

### Comisiones & Portfolio — Zoom Libre + Sub-vistas en Lightbox y Estimador por Precio Máximo (`src/shared.jsx`, `src/Consts.js`, `src/Commissions.jsx`)
- **Zoom dinámico `Fullbody / Halfbody` en el showcase de `Vtuber Models` (`src/Commissions.jsx`)**: al cambiar entre **Fullbody** y **Halfbody** en cualquiera de las pestañas (`Art only`, `Rig only`, `Art + Rig`), el retrato de muestra anima el encuadre (`scale(1)` vs `scale(1.82)` desde cintura hacia arriba con etiqueta `Fullbody View` / `Halfbody Crop`).
- **Rediseño de Favicon (`public/favicon.svg`)**: reemplazada la `M` bloqueada anterior por la llama espectral cian inspirada en el fuego de la cabeza de Mia con lenguas en S, núcleo blanco incandescente, chispas flotantes y aura borgoña-celeste difuminada.
- **Redes sociales del Hero en grilla `4×2` para mobile (`src/Home.jsx`, `src/shared.jsx`)**: cambiados los iconos sociales (`SocialLinks`) a una grilla simétrica de 2 filas (`4` arriba / `4` abajo) dentro de un contenedor `rounded-2xl` en pantallas chicas (`< 640px`), evitando el salto desparejo dentro de la cápsula `rounded-full` de escritorio.
- **Nuevo visor interactivo (`ImageLightbox`) sin recorte estrecho en escritorio**:
  - Eliminado el contenedor `<button overflow-hidden>` que recortaba el zoom de personajes altos en una franja vertical angosta y reemplazado por un escenario a pantalla completa con **arrastre (`drag-to-pan`)**, **zoom con rueda del ratón (`scroll wheel`)**, **clic/doble clic** y escala continua hasta **`500%`** (`100%`–`500%`, atajos `+`, `-`, `0`).
  - **Botones de encuadre rápido (`Full` · `Halfbody` · `Portrait` en modelos verticales; `Fit` · `2×` · `3.2×` en horizontales)** para enfocar de inmediato el cuerpo completo, medio cuerpo o el rostro/detalle en alta resolución desde PC o celular.
- **Unificación visual y estimador por rango máximo en todo `Commissions` (`OptionCardGrid`, `QuickEstimateDrawer`, `ArtOnlyPanel`, `RigOnlyPanel`, `ArtRigPanel`, `Illustrations`)**:
  - **Cálculo con precios máximos de add-ons e ilustraciones**: al sumar add-ons con rango (`Extra expressions`, `Animations`, `Pet`, `Extra outfit`, `Extra hairstyle`, etc.) o elegir alcance en **`Illustrations`** (`$600+` / `$300+` / `$200+`), el estimador toma el **tope máximo del rango** (`Up to $X USD+`) y lo envía prellenado hacia `#contact`.
  - **`Art only`**: 2 tarjetas interactivas grandes (**Full-Body Model `$3,000 USD`** / **Half-Body Model `$1,700 USD`**), desglose de entregas PSD y calculadora desplegable de add-ons.
  - **`Rig only`**: **3 Tiers seleccionables** (`Tier 1 Starter` `$1,500/$1,000`, `Tier 2 Balanced` `$2,500/$1,600`, `Tier 3 Complete` `$3,500/$2,300`) con switch **Fullbody / Halfbody**, calculadora de estimado en vivo y add-ons desplegables (`Extra Expressions`, `Animations`, `Hand variation`, `Pet`, `Extra outfit`, `Extra Hairstyle`, `Animal Ears Physics`, `Animal Tail Physics`, `Horns`, `Tongue Out`, `VBridger`, nota `Others: Up to discussion` y aclaración de Halfbody).
  - **`Art + Rig`**: combina los planes de `Art Only` + `Rig Only` por alcance (**Fullbody / Halfbody** con descripción diferenciada) y **3 Tiers** sumados automáticamente (`Tier 1`: `$4,500 USD` Fullbody / `$2,700 USD` Halfbody; `Tier 2`: `$5,500 USD` / `$3,300 USD`; `Tier 3`: `$6,500 USD` / `$4,000 USD`), más calculadora con add-ons combinados y desglose exacto hacia `#contact`.
  - **`Illustrations`**: 3 tarjetas interactivas en la estética oscura borgoña (`Full-Body $300 - 600+ USD`, `Half-Body $150 - 300+ USD` *Popular*, `Portrait $70 - 200+ USD`) sincronizadas con el zoom animado del óvalo, más contador de `Extra character` (`+$90+` / `+$70+` / `+$45+`) y estimado máximo en vivo.
- **Autocompletado completo desde todas las secciones hacia `#contact`**: al tocar **Contact** en `Art only`, `Rig only`, `Art + Rig` o `Illustrations`, scrollea al formulario y prellena `Commission type`, `Budget`, el cartel `Selected Option` con chips y el detalle estructurado antes de `"Message Details:"` sin pisar texto propio del usuario.
- **Soporte de correo HTML custom vía `EmailJS` (`docs/emailjs-template.html`, `docs/emailjs-setup.md`, `src/Consts.js`, `src/shared.jsx`, `.env.example`)**:
  - Diseñada plantilla HTML editorial (`docs/emailjs-template.html`) con cabecera oscura borgoña (`#26080d`/`#5c1a23`), logo oficial `main-logo.webp`, sello chibi `chibi-mia.webp`, tarjeta de resumen (`Client`, `Commission Type`, `Estimated Budget`, `Selected Package`), bloque `Message & Specifications`, aviso de copia de verificación (`CC` automático al cliente y `Reply-To`) y cero textos de terceros.
  - Integrado el envío vía **EmailJS REST API** cuando están definidas `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` y `VITE_EMAILJS_PUBLIC_KEY`, manteniendo `FormSubmit` (`23bf91a458650a340519b69507677168`) y **`Open in Gmail`** como respaldo automático si aún no se cargaron las claves.

---

## 27-11-2026

### Portfolio y Clientes (`src/Portfolio.jsx`, `src/Consts.js`, `src/index.css`)
- **Nuevos clientes en alta calidad (`Caldaira` y `Kibbie`)**: agregados al bucket R2 `miapaprika` desde sus originales en formato `.webp` (`900×1172` / `1800×2343` HD para Caldaira y `900×1728` / `1800×3455` HD para Kibbie) como 1.ª y 2.ª en la lista (`51` modelos en total); renombrado `Zayaorejas` a **`Zaya`** manteniendo `zayaorejas.webp` en R2.
- **Categorías desplegables por año**: agrupados los `51` clientes en acordeones accesibles por año (`2026` y `2025` abiertos por defecto con opción de cerrarse; `2024`–`2021` colapsados), con `ImageLightbox` mostrando `"Nombre — Año"`.
- **Efecto hover celeste flúor en escritorio**: actualizada la silueta desplazada y el resplandor de hover en las tarjetas (`.client-card-shadow` y `.client-card-btn:hover`) al tono celeste flúor (`#e0f4ff` / `#7dd3fc` / `#38bdf8`) consistente con `Navigation` y `SectionDots`, más ajuste fino del `clip-path` en hover.

### General, Accesibilidad, Tipografía y SEO (`index.html`, `src/index.css`, `src/Home.jsx`, `src/Commissions.jsx`, `src/Portfolio.jsx`, `src/Terms.jsx`, `src/shared.jsx`, `src/Consts.js`)
- **Scroll snap solo en mobile**: movido `html.deck-snap` dentro de `@media (max-width: 767px)` y cambiados `snap-start`/`snap-end` a `max-md:snap-start`/`max-md:snap-end` para dejar scroll libre en escritorio y mantener el snap vertical en mobile (`< 768px`).
- **Tipografía, SEO y accesibilidad**: unificadas las fuentes en 2 familias (`Cormorant Garamond` y `Raleway`, removiendo `Roboto` y `Outfit`), agregadas meta tags `og:*` y `twitter:card`, enlace `Skip to content` hacia `#main-content`, regla base de foco visible (`:where(...):focus-visible` + `focus-visible:outline-solid`), botones y controles móviles normalizados a `>= 44px`, `<label htmlFor>` en `FileUpload` y `<option>` legibles dentro de `<select>`.
- **Dimensiones, contraste y contenido al día**: declarados `width`/`height` explícitos en las 51 tarjetas (`CLIENT_DIMENSIONS`), galería, fondos y decorativos (`noDim: 0` en las 4 rutas); subido el tope de `#hero` a `960px` para pantallas `768×1024`; oscurecido `"Closed"` (`#3b070c`) en `#status` para superar `4.5:1` de contraste; encabezado dinámico de estado (`Currently Closed`/`Currently Open`), footer actualizado a `© 2026 Mia Paprika`, enlace de Discord actualizado a `https://discord.com/users/764920341494759425` y sección `CommunityReviews` oculta automáticamente mientras `REVIEWS` esté vacío sin testimonios reales.

---

## 25-11-2026

### General y Navegación (`src/shared.jsx`, `src/index.css`, `src/App.jsx`, `vite.config.js`)
- **Barra de navegación fija (`Navigation`)**: ahora es sticky (`60px` en mobile, `76px` en `md+`) con menú hamburguesa en mobile, logo sobresaliendo en escritorio, ruta activa resaltada en cian (`#9be0ff` / `#7dd3fc`) y botones unificados como `Contact`.
- **Navegación lateral por secciones (`SectionDots`) y scroll snap**: agregada en escritorio (`md+`) para `Home` y `Commissions`, junto con `html.deck-snap` (`scroll-snap-type: y mandatory`) y `snap-start`/`snap-end` activos tanto en desktop como en mobile; textos, tabs y botones centrados en mobile (`< 768px`) en `Hero`, `#status`, `VtuberModels`, `Illustrations`, `ReviewCard` y banner de `Terms`.
- **Página `Commissions` (`src/Commissions.jsx`)**: reducido el aire superior e intermedio en `#vtuber-models` (`items-start md:items-center`, `pt-3.5`, `gap-2` y altura natural por pestaña activa en mobile para evitar el hueco extra sobre el botón `Contact`) y en `#illustrations` (`pt-5 md:pt-7`, `mb-4 md:mb-6` y `gap-5` en mobile) para que título, precios/imagen y botón entren cómodos en la vista mobile y escritorio.
- **Auditoría UI y Tailwind CSS v4 (`web-design-guidelines`, `design-taste-frontend`, `tailwindcss-intellisense`)**: corregido typo `"Comissions"` → `"Commissions"` en `Navigation`; resuelto conflicto CSS (`block` + `flex`) en `ImageLightbox`; normalizadas **342** clases utilitarias a su forma canónica de Tailwind v4 (`max-w-360`, `px-*`, `gap-*`, `scrollbar-none`, `bg-linear-to-t`, `wrap-break-word`, etc.); agregado `<meta name="theme-color">`, `color-scheme: dark`, `touch-action: manipulation` y reglas de `prefers-reduced-motion` (incluido el video de `Hero`); foco visible (`focus-visible:ring`) en campos del formulario, `autoComplete`/`spellCheck` y `aria-live="polite"`; retorno de foco y `overscroll-contain` en `ImageLightbox`; `loading="lazy"` en tarjetas de `Portfolio` e ilustraciones de `Commissions`; áreas táctiles `>= 24px` en paginación de `Gallery`; y reemplazo de `transition-all` por propiedades explícitas.
- **Scroll, SEO, Accesibilidad y Rendimiento (`index.html`, `vite.config.js`, `App.jsx`, `Home.jsx`, `Commissions.jsx`, `Portfolio.jsx`, `Terms.jsx`, `shared.jsx`, `Consts.js`)**:
  - Agregada `<meta name="description">`, carga diferida de Google Fonts, `preconnect` sin CORS y `<link rel="preload" as="image" fetchpriority="high">` de `hero-background.webp` inyectados dinámicamente en build desde `VITE_MEDIA_URL`.
  - Lazy-loading por ruta (`Commissions`, `Portfolio`, `Terms`) en `App.jsx`, carga diferida del video de fondo en `Hero` (`load` + idle en escritorio; primera interacción en móvil), fondos de `ContactCTA` diferidos vía `IntersectionObserver`, `fetchPriority="high"` en Hero, `loading="lazy"` y dimensiones explícitas (`width`/`height`) en `MyWork`, `ReviewCard` e imágenes clave.
  - Correcciones de accesibilidad (`100` objetivo): landmark `<main>` en las 4 vistas, `<label>` asociado a `textarea` e `<input type="file">`, etiqueta `sr-only` en reseñas de estrellas, áreas táctiles `>= 24px` en controles móviles y mayor contraste WCAG AA (`#595959`) en textos auxiliares del formulario.
- **Protección de imágenes y medios**: bloqueado el menú contextual (`contextmenu`) y el arrastre (`dragstart`) sobre `img`, `video` y `a` en `src/App.jsx`, además de reglas CSS (`-webkit-user-drag: none`, `user-select: none`, `-webkit-touch-callout: none`) en `src/index.css`.
- **Footer y CTA (`Footer`, `ContactCTA`)**: pie de página simplificado dejando únicamente redes sociales, registro (`© 2025 Mia Paprika`) y enlace a términos y condiciones (eliminando enlaces de navegación redundantes con el header fijo); ilustración chibi (`chibiMia`) mostrada también en mobile dentro de `ContactCTA`.
- **Redes sociales (`SocialLinks`)**: reemplazado PayPal por **VGen** (`https://vgen.co/MiaPaprika`) usando el isotipo SVG oficial extraído de `vgen.co/img/logo-dark.svg`, y agregado enlace de correo (`mailto:miapaprikacontact@gmail.com`).
- **Contenedor de constantes y Cloudflare R2 (`src/Consts.js`, `.env.example`)**: centralizadas todas las constantes estáticas (precios, secciones, redes, tipos de comisión, reseñas, galería, obras, clientes y términos) expuestas mediante funciones en `consts`; todas las imágenes y videos (`159` archivos) fueron subidos al bucket R2 `miapaprika` y conectados exclusivamente vía `consts.media()` / `VITE_MEDIA_URL` (con CORS `GET`/`HEAD` configurado), eliminando `src/assets/` del repositorio.
- **Red local (`vite.config.js`)**: habilitado `host: true` para `server` y `preview`.
- **Favicon personalizado (`public/favicon.svg`)**: reemplazado el ícono por defecto de Vite por un isotipo SVG de marca con monograma serif `M`, destellos celeste/dorado y fondo bordo.

### Inicio (`src/Home.jsx`, `src/shared.jsx`)
- **Fecha de actualización**: actualizada de `09-08-2025` a `25-11-2026` (`Page updated 25-11-2026`).
- **Hero editorial con video de fondo en loop**: reemplazada la ilustración estática anterior por `showcase-1.mp4` con máscara radial y halftone encima, degradado de legibilidad en el tercio izquierdo, eyebrow (*Live2D Artist & Character Illustrator*), divisor ornamental, botones de acción (`View Commissions` / `Explore Portfolio`) y dock translúcido para `SocialLinks`.
- **Status (`#status`)**: convertida la nueva ilustración `status-tombstone.png` a `figma/status-tombstone.webp` (`1220×960`, ~116 KiB) en R2 eliminando el `.png` original; composición editorial con badge dinámico de estado (`Waitlist & Form Status` / `Commissions Open`), `StatusOrnament`, tarjeta translúcida con CTA `Contact` y lápida adaptativa (`dvh`) que entra en una sola vista desde `390×844` y `1280×620` hasta escritorio amplio, centrando etiquetas y `Open`/`Closed` desde `consts.status()`.
- **Comunidad (`CommunityReviews`) y `MyWork` (`src/shared.jsx`)**: unificada la sección de reseñas sobre textura marmolada clara con tarjetas translúcidas y halo en avatares, ocupando una vista limpia sin cortes en escritorio; agregada cabecera editorial con divisor en `MyWork` y tarjetas bento con bordes sutiles y zoom suave al hover.

### Galería, Portfolio y Visor (`src/shared.jsx`, `src/Portfolio.jsx`)
- **Sección `MyWork`**:
  - Mobile: carrusel horizontal deslizable (1 retrato o 2 paisajes apilados por slide).
  - Escritorio (`md+` / `lg+`): grilla bento de 3 columnas (`2` retratos altos + `2` paisajes apilados) con transición escalonada por columnas (`animateWorkColumns` con Web Animations API), flechas reubicadas hacia el interior para no chocar con `SectionDots` y altura ajustada para evitar recortes excesivos.
  - Integrada también dentro de la página `Portfolio`.
- **Página `Portfolio` y reseñas (`src/Portfolio.jsx`)**:
  - `Gallery` rediseñada como escenario oscuro editorial en bordo (`#gallery`) con cabecera centrada, visor `16:9` ajustado a `100dvh - 285px` para entrar completo con la barra inferior de `6` miniaturas incluso en notebooks bajas (`1280×620`), contador en vivo, controles `Prev`/`Next` y pista *Expand* sobre ilustraciones.
  - Sección `Clients` renovada sobre textura marmolada clara con cabecera editorial (*Commission Archive · 49 Models*), tarjetas inclinadas proporcionales a `2` columnas en mobile (`scale-65` sobre geometría `240×207`), encuadre recalibrado en miniaturas específicas (`CryoLadyx`, `Fabitoh`, `Halo`, `Itsfirekeeperqa`, `Remmychu`, `Träce`, `Muimina`, `LunarElsa`), efecto hover solo en escritorio (`@media (min-width: 768px) and (hover: hover)`) con marco sombra bordo desplazado detrás y *pop-out* superior del personaje sobre el encuadre (`clip-path` interpolado + `scale`), muestra inicial curada de `15` modelos expandible a los `49` completos y visor `ImageLightbox` integrado.
  - Agregado `SectionDots` en escritorio (`Showcase`, `Clients`, `My Work`, `Contact`) con `snap={false}` para navegar rápido entre secciones sin trabar el scroll libre sobre el archivo largo de clientes.
  - Removida la sección `CommunityReviews` de `Portfolio` y `Commissions` para dejarla exclusivamente en `Home`.
- **Visor modal reutilizable (`ImageLightbox`)**:
  - Extraído en `src/shared.jsx` y conectado a las imágenes de `MyWork`, `Portfolio` `Gallery` y `Clients`.
  - Al hacer clic izquierdo sobre cualquier ilustración, se abre completa (`object-contain`), con zoom al clic y paneo con el cursor, flechas / teclado (`ArrowLeft`, `ArrowRight`) y cierre con `Escape`, botón `X` o clic fuera de la imagen.

### Comisiones (`src/Commissions.jsx`)
- **Vtuber Models (rediseño editorial)**:
  - Cabecera con eyebrow (*Live2D Artwork & Rigging*) y divisor ornamental sobre la textura marmolada.
  - Pestañas y detalle encapsulados en tarjeta translúcida (`bg-white/80`) con chips destacados para los tiers principales (`Fullbody`/`Halfbody` o paquete `Art + Rig`), extras en 2 columnas con viñetas romboidales y pie unificado con botón `Contact` + fecha `Last price update 25/11/2026`.
  - Visor derecho (`comm-mia-full.webp`) mejorado con iluminación radial bordo, pista *Expand* conectada a `ImageLightbox` y placa tipo pill para el crédito (`Provided by...`).
- **Illustrations (rediseño editorial)**:
  - Fondo bordo radial alineado con el visor de `Portfolio`, cabecera centrada con divisor ornamental, marco ovalado con halo sutil y tarjeta translúcida oscura con pestañas (`Full-Body`, `Half-Body`, `Portrait`), precios en filas destacadas (`label` / monto en `#9be0ff`) y botón `Contact`.
  - Mantiene el encuadre en una sola vista tanto en escritorio como en mobile (`artStyle` al 230% sin pixelado).
- **Navegación**: agregados `SectionDots` por sección.

### Términos y Condiciones (`src/Terms.jsx`)
- **Hero de pantalla completa en escritorio**: ampliada la primera vista de `#terms-hero` a `md:min-h-[calc(100dvh-76px)]` (en mobile ya ocupa `calc(100dvh-60px)`), centrada con divisor ornamental, tarjeta translúcida para el *Important Disclaimer* y botón ancla `#terms-content` hacia las secciones.
- **Rediseño editorial de cláusulas y Tabla de Contenidos**: tarjetas translúcidas numeradas (`01`–`12`) sobre el fondo marmolado con énfasis visual en *Final Agreement*, viñetas romboidales uniformes y sub-listas indentadas con borde izquierdo (reemplazando el glifo `❥`), enlaces en `#5c1a23` con foco visible, tarjeta sticky de contenidos numerada en escritorio con accesos rápidos (*Back to top* / *Contact form*) y acordeón `<details>` refinado en mobile con `scroll-mt-4 md:scroll-mt-6` alineado a `scroll-padding-top`.
