# Configurar EmailJS con Gmail (Plantilla HTML Custom de Mia Paprika)

Para dejar de usar la tabla genérica de FormSubmit y enviar correos HTML con el logo y colores de Mia Paprika directo desde `miapaprikacontact@gmail.com` (sin servidor ni dominio propio):

1. **Crear cuenta gratuita en [EmailJS](https://www.emailjs.com/)** (plan Free: 200 envíos/mes).
2. **Conectar Gmail**:
   - Ir a **Email Services → Add New Service → Gmail**.
   - Conectar con `miapaprikacontact@gmail.com` y copiar el **Service ID** (`service_...`).
3. **Crear el Template HTML custom**:
   - Ir a **Email Templates → Create New Template → Edit Content (Code / Source `<>`)**.
   - Pegar todo el HTML de `docs/emailjs-template.html`.
   - En la configuración derecha del template completar:
     - **Subject**: `{{subject}}`
     - **To Email**: `{{to_email}}`
     - **Cc**: `{{client_email}}`
     - **Reply To**: `{{client_email}}`
     - **From Name**: `Mia Paprika Commissions`
   - Guardar y copiar el **Template ID** (`template_...`).
4. **Copiar Public Key**:
   - Ir a **Account → General → Public Key** y copiar la clave.
5. **Agregar las 3 variables en `.env.local` (y en Cloudflare Pages / hosting al deployar)**:
   ```env
   VITE_EMAILJS_SERVICE_ID=service_xxxxxxx
   VITE_EMAILJS_TEMPLATE_ID=template_xxxxxxx
   VITE_EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxxx
   ```
   En cuanto esas 3 variables están cargadas en el build, el formulario cambia automáticamente de FormSubmit a **EmailJS** usando el diseño HTML custom.
