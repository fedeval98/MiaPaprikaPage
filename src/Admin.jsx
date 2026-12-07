import { useEffect, useId, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  CalendarBlank,
  CheckCircle,
  ClockCounterClockwise,
  CloudArrowUp,
  Eye,
  Plus,
  SignOut,
  Trash,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { resolveSiteMedia, useSiteContent } from "./ContentContext";
import { buildDefaultCmsSections, hydrateFullSections } from "./defaults/allDefaults.js";
import {
  API_OVERRIDE_KEY,
  CMS_TABS,
  TOKEN_STORAGE_KEY,
  apiFetch,
  clearStoredDraftState,
  convertImageToSiteWebp,
  formatLocalDateTime,
  formatTodayDate,
  getStoredItem,
  loadStoredDraftState,
  publishSectionsBatch,
  resolveCmsApiBase,
  saveStoredDraftState,
  setStoredItem,
} from "./cmsClient";

const TABS = CMS_TABS;

const SOCIAL_ICON_KEYS = ["twitch", "discord", "twitter", "youtube", "kofi", "vgen", "pixiv", "email"];

const INPUT_CLASS =
  "w-full rounded-md border border-[#5c1a23]/25 bg-white px-3 py-2 font-raleway text-[14px] text-[#20090c] placeholder:text-[#6f5a5d] focus:border-[#5c1a23] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md border-0 bg-[#5c1a23] hover:bg-[#45141a] disabled:opacity-55 disabled:cursor-not-allowed font-raleway font-semibold text-[13px] text-[#efe8e9] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const BTN_SECONDARY =
  "inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md border border-[#5c1a23]/30 bg-white hover:bg-[#f9eff0] disabled:opacity-55 font-raleway font-semibold text-[13px] text-[#5c1a23] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const BTN_ICON =
  "inline-flex items-center justify-center min-w-11 min-h-11 rounded-md border border-[#5c1a23]/20 bg-white hover:bg-[#f9eff0] text-[#5c1a23] cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const SINGLE_UPLOAD_THRESHOLD = 20 * 1024 * 1024;
const MULTIPART_CHUNK_SIZE = 10 * 1024 * 1024; // 10 MiB uniform chunks (>= R2 5 MiB minimum)

function buildDescriptiveFilename(prefix, originalName) {
  const raw = String(originalName || "upload").trim();
  const dotIdx = raw.lastIndexOf(".");
  const origBase = dotIdx > 0 ? raw.slice(0, dotIdx) : raw;
  const ext = dotIdx > 0 ? raw.slice(dotIdx).toLowerCase().replace(/[^a-z0-9.]/gu, "") : "";
  const slug = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, "-")
      .replace(/^-+|-+$/gu, "");
  const prefixSlug = slug(prefix);
  const origSlug = slug(origBase) || "archivo";
  const combined = prefixSlug && !origSlug.startsWith(prefixSlug) ? `${prefixSlug}-${origSlug}` : origSlug;
  return `${combined.slice(0, 120)}${ext}`;
}

async function uploadMediaToR2(apiBase, token, file, folder, onProgress, filePrefix = "", onStatus, { preserveOriginal = false } = {}) {
  const descriptiveName = buildDescriptiveFilename(filePrefix, file.name);
  const keepOriginal = preserveOriginal || folder === "clients-hd";
  if (!keepOriginal) {
    onStatus?.("Convirtiendo a WebP optimizado...");
  } else {
    onStatus?.("Subiendo en calidad original sin compresión...");
  }
  const prepared = await convertImageToSiteWebp(file, descriptiveName, {
    folder: folder || "uploads",
    filePrefix,
    preserveOriginal: keepOriginal,
  });
  const uploadFile = prepared.file;
  const targetFilename = prepared.filename || descriptiveName;
  onStatus?.("");

  let uploaded;
  if (uploadFile.size <= SINGLE_UPLOAD_THRESHOLD) {
    const formData = new FormData();
    formData.append("file", uploadFile);
    formData.append("filename", targetFilename);
    formData.append("folder", folder || "uploads");
    uploaded = await apiFetch(apiBase, "/api/admin/upload", {
      method: "POST",
      token,
      body: formData,
    });
  } else {
    const start = await apiFetch(apiBase, "/api/admin/upload/multipart/start", {
      method: "POST",
      token,
      body: {
        filename: targetFilename,
        folder: folder || "uploads",
        contentType: uploadFile.type,
        size: uploadFile.size,
      },
    });

    const parts = [];
    const totalParts = Math.ceil(uploadFile.size / MULTIPART_CHUNK_SIZE);
    try {
      for (let index = 0; index < totalParts; index += 1) {
        const partNumber = index + 1;
        const offset = index * MULTIPART_CHUNK_SIZE;
        const chunk = uploadFile.slice(offset, Math.min(uploadFile.size, offset + MULTIPART_CHUNK_SIZE));
        const query = new URLSearchParams({
          key: start.key,
          uploadId: start.uploadId,
          partNumber: String(partNumber),
        });
        const uploadedPart = await apiFetch(apiBase, `/api/admin/upload/multipart/part?${query.toString()}`, {
          method: "PUT",
          token,
          raw: true,
          body: chunk,
        });
        parts.push({ partNumber: uploadedPart.partNumber, etag: uploadedPart.etag });
        onProgress?.(Math.round((partNumber / totalParts) * 100));
      }

      uploaded = await apiFetch(apiBase, "/api/admin/upload/multipart/complete", {
        method: "POST",
        token,
        body: { key: start.key, uploadId: start.uploadId, parts },
      });
    } catch (err) {
      await apiFetch(apiBase, "/api/admin/upload/multipart/abort", {
        method: "POST",
        token,
        body: { key: start.key, uploadId: start.uploadId },
      }).catch(() => {});
      throw err;
    }
  }

  return {
    ...uploaded,
    converted: prepared.converted,
    width: prepared.width,
    height: prepared.height,
    originalBytes: prepared.originalBytes,
    webpBytes: prepared.webpBytes,
  };
}

function FieldWrap({ id, label, hint, children }) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label htmlFor={id} className="font-raleway font-semibold text-[12.5px] text-[#20090c]">
        {label}
      </label>
      {children}
      {hint && <p className="font-raleway text-[11.5px] text-[#5c484b] leading-snug m-0">{hint}</p>}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  type = "text",
  placeholder = "",
  hint = "",
}) {
  const id = useId();
  return (
    <FieldWrap id={id} label={label} hint={hint}>
      {multiline ? (
        <textarea
          id={id}
          rows={rows}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${INPUT_CLASS} resize-y`}
        />
      ) : (
        <input
          id={id}
          type={type}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(e) => onChange(type === "number" ? Number(e.target.value || 0) : e.target.value)}
          className={INPUT_CLASS}
        />
      )}
    </FieldWrap>
  );
}

function AutoDateNotice({ label, currentValue, todayValue }) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <span className="font-raleway font-semibold text-[12.5px] text-[#20090c]">{label}</span>
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#5c1a23]/20 bg-[#f9f4f5] px-3 py-2 font-raleway text-[13px] text-[#20090c]">
        <CalendarBlank size={16} color="#5c1a23" />
        <span className="font-semibold">{currentValue || todayValue}</span>
        <span className="text-[#5c484b] text-[12px]">
          · Automática al guardar ({todayValue})
        </span>
      </div>
    </div>
  );
}

function RepeaterHeader({ title, index, total, onMoveUp, onMoveDown, onRemove }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#5c1a23]/12">
      <span className="font-cormorant font-bold text-[20px] leading-tight text-[#20090c]">{title}</span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          aria-label={`Subir ${title}`}
          className={BTN_ICON}
        >
          <ArrowUp size={16} />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          aria-label={`Bajar ${title}`}
          className={BTN_ICON}
        >
          <ArrowDown size={16} />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Eliminar ${title}`}
          className={`${BTN_ICON} text-[#8f1d27] hover:bg-[#fdecef]`}
        >
          <Trash size={16} />
        </button>
      </div>
    </div>
  );
}

function StringListEditor({ label, items = [], onChange, addLabel = "Agregar línea", placeholder = "" }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex items-center justify-between gap-2">
        <span className="font-raleway font-semibold text-[12.5px] text-[#20090c]">{label}</span>
        <button
          type="button"
          onClick={() => onChange([...list, ""])}
          className="inline-flex items-center gap-1 min-h-9 px-2.5 py-1 rounded border border-[#5c1a23]/25 bg-white hover:bg-[#f9eff0] font-raleway font-semibold text-[12px] text-[#5c1a23] cursor-pointer"
        >
          <Plus size={14} /> {addLabel}
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {list.map((entry, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <input
              type="text"
              aria-label={`${label} elemento ${idx + 1}`}
              value={entry}
              placeholder={placeholder}
              onChange={(e) => {
                const next = [...list];
                next[idx] = e.target.value;
                onChange(next);
              }}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              onClick={() => onChange(moveArrayItem(list, idx, -1))}
              disabled={idx === 0}
              aria-label={`Subir ${label} ${idx + 1}`}
              className={BTN_ICON}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => onChange(moveArrayItem(list, idx, 1))}
              disabled={idx === list.length - 1}
              aria-label={`Bajar ${label} ${idx + 1}`}
              className={BTN_ICON}
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              onClick={() => onChange(list.filter((_, i) => i !== idx))}
              aria-label={`Eliminar ${label} ${idx + 1}`}
              className={`${BTN_ICON} text-[#8f1d27] hover:bg-[#fdecef]`}
            >
              <Trash size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function MediaField({
  label,
  value,
  onChange,
  onUploadMeta,
  folder,
  legacyFolder,
  filePrefix = "",
  apiBase,
  token,
  accept = "image/*,video/mp4,video/webm,video/quicktime",
  kind = "image",
  hint = "",
  preserveOriginal = false,
}) {
  const id = useId();
  const fileId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [uploadStage, setUploadStage] = useState("");
  const [uploadSummary, setUploadSummary] = useState("");
  const [uploadError, setUploadError] = useState("");
  const previewSrc = value ? resolveSiteMedia(value, legacyFolder) : "";

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!apiBase || !token) {
      setUploadError("Iniciá sesión conectado al servidor para poder subir archivos.");
      return;
    }
    setUploading(true);
    setUploadPct(0);
    setUploadStage("");
    setUploadSummary("");
    setUploadError("");
    const keepOriginal = preserveOriginal || folder === "clients-hd";
    try {
      const uploaded = await uploadMediaToR2(
        apiBase,
        token,
        file,
        folder,
        setUploadPct,
        filePrefix || label,
        setUploadStage,
        { preserveOriginal: keepOriginal }
      );
      if (onUploadMeta) {
        onUploadMeta(uploaded);
      } else {
        onChange(uploaded.url || uploaded.key);
      }
      if (uploaded.converted && uploaded.width && uploaded.height) {
        const kb = Math.max(1, Math.round((uploaded.webpBytes || 0) / 1024));
        const origKb = Math.max(1, Math.round((uploaded.originalBytes || 0) / 1024));
        setUploadSummary(`Convertido automáticamente a WebP (${uploaded.width}×${uploaded.height} px · ${kb} KB, antes ${origKb} KB)`);
      } else if (keepOriginal && String(file.type || "").startsWith("image/")) {
        const origKb = Math.max(1, Math.round((file.size || 0) / 1024));
        setUploadSummary(`Subido en formato y calidad original sin compresión (${origKb} KB)`);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "No se pudo subir el archivo.");
    } finally {
      setUploading(false);
      setUploadPct(0);
      setUploadStage("");
    }
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      <label htmlFor={id} className="font-raleway font-semibold text-[12.5px] text-[#20090c]">
        {label}
      </label>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {previewSrc && (
          <div className="shrink-0 w-16 h-16 rounded-md overflow-hidden border border-[#5c1a23]/20 bg-[#20090c]/5 flex items-center justify-center">
            {kind === "video" ? (
              <video src={previewSrc} muted className="w-full h-full object-cover" />
            ) : (
              <img src={previewSrc} alt="" className="w-full h-full object-cover" />
            )}
          </div>
        )}
        <input
          id={id}
          type="text"
          value={value ?? ""}
          placeholder="Enlace https://... o ruta de archivo"
          onChange={(e) => onChange(e.target.value)}
          className={`${INPUT_CLASS} flex-1 min-w-0`}
        />
        <label
          htmlFor={fileId}
          className={`${BTN_SECONDARY} shrink-0 ${uploading ? "opacity-55 pointer-events-none" : ""}`}
        >
          <UploadSimple size={16} />
          <span>{uploading ? (uploadStage || (uploadPct > 0 ? `Subiendo ${uploadPct}%...` : "Subiendo...")) : "Subir archivo"}</span>
          <input id={fileId} type="file" accept={accept} onChange={handleFile} className="sr-only" />
        </label>
      </div>
      {uploadSummary && (
        <p className="font-raleway text-[11.5px] text-[#1f6b3a] m-0">
          {uploadSummary}
        </p>
      )}
      {hint && <p className="font-raleway text-[11.5px] text-[#5c484b] m-0">{hint}</p>}
      {uploadError && (
        <p role="alert" className="font-raleway text-[12px] text-[#8f1d27] m-0">
          {uploadError}
        </p>
      )}
    </div>
  );
}

function SectionCard({ title, description, children }) {
  return (
    <section className="rounded-xl border border-[#5c1a23]/15 bg-white p-4 sm:p-6 shadow-xs flex flex-col gap-4">
      <div className="border-b border-[#5c1a23]/12 pb-3">
        <h2 className="font-cormorant font-bold text-[26px] leading-tight text-[#20090c] m-0">{title}</h2>
        {description && <p className="font-raleway text-[13px] text-[#5c484b] mt-1 mb-0">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function HomeEditor({ data, onChange, apiBase, token }) {
  const hero = data.hero || {};
  const status = data.status || {};
  const reviews = data.reviews || {};
  const myWork = data.myWork || {};

  const setHero = (k, v) => onChange({ ...data, hero: { ...hero, [k]: v } });
  const setStatus = (k, v) => onChange({ ...data, status: { ...status, [k]: v } });
  const setReviews = (k, v) => onChange({ ...data, reviews: { ...reviews, [k]: v } });
  const setMyWork = (k, v) => onChange({ ...data, myWork: { ...myWork, [k]: v } });

  const statusItems = status.items || [];
  const reviewItems = reviews.items || [];

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Portada principal"
        description="Lo primero que ven tus visitas al abrir la web: títulos, descripción, botones y video de fondo."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito en mayúsculas que aparece justo arriba de 'Mia Paprika'."
            value={hero.eyebrow}
            onChange={(v) => setHero("eyebrow", v)}
          />
          <TextField label="Título principal" value={hero.title} onChange={(v) => setHero("title", v)} />
          <TextField
            label="Texto del botón principal"
            hint="Botón claro que lleva a Comisiones."
            value={hero.primaryCtaLabel}
            onChange={(v) => setHero("primaryCtaLabel", v)}
          />
          <TextField
            label="Texto del botón secundario"
            hint="Botón oscuro que lleva al Portfolio."
            value={hero.secondaryCtaLabel}
            onChange={(v) => setHero("secondaryCtaLabel", v)}
          />
          <TextField
            label="Texto destacado de idiomas"
            hint="Frase resaltada en celeste junto a la descripción (ej: English / Spanish = OK!)."
            value={hero.bioHighlight}
            onChange={(v) => setHero("bioHighlight", v)}
          />
          <AutoDateNotice
            label="Cartel de última actualización en portada"
            currentValue={hero.updatedLabel}
            todayValue={`Page updated ${formatTodayDate("-")}`}
          />
        </div>
        <TextField label="Descripción principal" multiline rows={2} value={hero.bio} onChange={(v) => setHero("bio", v)} />
        <div className="grid grid-cols-1 gap-4">
          <MediaField
            label="Imagen de fondo de la portada"
            value={hero.bgImage}
            onChange={(v) => setHero("bgImage", v)}
            folder="figma"
            filePrefix="home-hero-background"
            apiBase={apiBase}
            token={token}
          />
          <MediaField
            label="Video de presentación (fondo animado)"
            value={hero.videoUrl}
            onChange={(v) => setHero("videoUrl", v)}
            folder="videos"
            filePrefix="home-showcase-video"
            apiBase={apiBase}
            token={token}
            kind="video"
            accept="video/mp4,video/webm,video/quicktime"
            hint="Soporta archivos .mp4, .webm o .mov de hasta 1 GB."
          />
          <MediaField
            label="Imagen previa del video (miniatura)"
            value={hero.posterUrl}
            onChange={(v) => setHero("posterUrl", v)}
            folder="videos"
            filePrefix="home-showcase-poster"
            apiBase={apiBase}
            token={token}
            hint="Imagen estática que se ve mientras carga el video o si el visitante prefiere sin animaciones."
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Cartel de Estado (Abierto / Cerrado)"
        description="Activá o desactivá la disponibilidad de cada tipo de comisión en tiempo real."
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {statusItems.map((item, idx) => (
            <div
              key={`status-${idx}`}
              className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3 flex flex-col gap-2"
            >
              <TextField
                label="Categoría"
                value={item.label}
                onChange={(v) => {
                  const next = [...statusItems];
                  next[idx] = { ...item, label: v };
                  setStatus("items", next);
                }}
              />
              <label className="inline-flex items-center gap-2 min-h-10 font-raleway font-semibold text-[13px] text-[#20090c] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(item.open)}
                  onChange={(e) => {
                    const next = [...statusItems];
                    next[idx] = { ...item, open: e.target.checked };
                    setStatus("items", next);
                  }}
                  className="size-4 accent-[#5c1a23]"
                />
                <span>{item.open ? "Abierto para pedidos" : "Cerrado por ahora"}</span>
              </label>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Título del recuadro de estado" value={status.tombstoneTitle} onChange={(v) => setStatus("tombstoneTitle", v)} />
          <TextField label="Tiempo estimado de respuesta" value={status.responseTime} onChange={(v) => setStatus("responseTime", v)} />
          <TextField label="Etiqueta arriba (cuando está Abierto)" value={status.badgeOpen} onChange={(v) => setStatus("badgeOpen", v)} />
          <TextField label="Etiqueta arriba (cuando está Cerrado)" value={status.badgeClosed} onChange={(v) => setStatus("badgeClosed", v)} />
          <TextField label="Título grande (cuando está Abierto)" value={status.headingOpen} onChange={(v) => setStatus("headingOpen", v)} />
          <TextField label="Título grande (cuando está Cerrado)" value={status.headingClosed} onChange={(v) => setStatus("headingClosed", v)} />
        </div>
        <TextField label="Texto explicativo de estado" multiline rows={3} value={status.description} onChange={(v) => setStatus("description", v)} />
      </SectionCard>

      <SectionCard
        title="Galería 'Mi Trabajo' (My Work)"
        description="Imágenes destacadas que rotan en la grilla de Inicio, Comisiones y Portfolio."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito arriba del título."
            value={myWork.eyebrow}
            onChange={(v) => setMyWork("eyebrow", v)}
          />
          <TextField label="Título de la sección" value={myWork.title} onChange={(v) => setMyWork("title", v)} />
        </div>
        <StringListEditor
          label="Ilustraciones verticales (enlaces o nombres)"
          items={myWork.portraits}
          onChange={(v) => setMyWork("portraits", v)}
          addLabel="Agregar vertical"
          placeholder="ayano o https://..."
        />
        <StringListEditor
          label="Ilustraciones horizontales (enlaces o nombres)"
          items={myWork.landscapes}
          onChange={(v) => setMyWork("landscapes", v)}
          addLabel="Agregar horizontal"
          placeholder="asher o https://..."
        />
      </SectionCard>

      <SectionCard
        title="Reseñas de clientes"
        description="Si dejás esta lista vacía, la sección de testimonios se oculta sola en la página."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito arriba del título."
            value={reviews.eyebrow}
            onChange={(v) => setReviews("eyebrow", v)}
          />
          <TextField label="Título de la sección" value={reviews.title} onChange={(v) => setReviews("title", v)} />
        </div>
        {reviewItems.map((rev, idx) => (
          <div key={`review-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-3">
            <RepeaterHeader
              title={rev.name || `Reseña #${idx + 1}`}
              index={idx}
              total={reviewItems.length}
              onMoveUp={() => setReviews("items", moveArrayItem(reviewItems, idx, -1))}
              onMoveDown={() => setReviews("items", moveArrayItem(reviewItems, idx, 1))}
              onRemove={() => setReviews("items", reviewItems.filter((_, i) => i !== idx))}
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <TextField
                label="Nombre del cliente"
                value={rev.name}
                onChange={(v) => {
                  const next = [...reviewItems];
                  next[idx] = { ...rev, name: v };
                  setReviews("items", next);
                }}
              />
              <TextField
                label="Origen (ej: VGEN Review)"
                value={rev.source}
                onChange={(v) => {
                  const next = [...reviewItems];
                  next[idx] = { ...rev, source: v };
                  setReviews("items", next);
                }}
              />
              <TextField
                label="Estrellas (1 a 5)"
                type="number"
                value={rev.stars ?? 5}
                onChange={(v) => {
                  const next = [...reviewItems];
                  next[idx] = { ...rev, stars: Math.max(1, Math.min(5, Number(v) || 5)) };
                  setReviews("items", next);
                }}
              />
            </div>
            <MediaField
              label="Foto o personaje del cliente"
              value={rev.imageUrl || rev.file || ""}
              onChange={(v) => {
                const next = [...reviewItems];
                next[idx] = { ...rev, imageUrl: v };
                setReviews("items", next);
              }}
              folder="clients"
              legacyFolder="clients"
              filePrefix={`review-${rev.name || idx + 1}`}
              apiBase={apiBase}
              token={token}
            />
            <TextField
              label="Texto de la reseña"
              multiline
              rows={2}
              value={rev.text}
              onChange={(v) => {
                const next = [...reviewItems];
                next[idx] = { ...rev, text: v };
                setReviews("items", next);
              }}
            />
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() =>
              setReviews("items", [
                ...reviewItems,
                { file: "", imageUrl: "", name: "Nuevo cliente", source: "VGEN Review", stars: 5, text: "" },
              ])
            }
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Agregar reseña
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

function AddonsEditor({ addons = [], onChange }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-raleway font-semibold text-[12.5px] text-[#20090c]">Extras opcionales (Add-ons de la calculadora)</span>
        <button
          type="button"
          onClick={() =>
            onChange([...addons, { id: `addon-${addons.length + 1}`, label: "Nuevo extra", price: 50, priceLabel: "$50+ USD" }])
          }
          className="inline-flex items-center gap-1 min-h-9 px-2.5 py-1 rounded border border-[#5c1a23]/25 bg-white hover:bg-[#f9eff0] font-raleway font-semibold text-[12px] text-[#5c1a23] cursor-pointer"
        >
          <Plus size={14} /> Agregar extra
        </button>
      </div>
      {addons.map((addon, idx) => (
        <div key={`addon-${idx}`} className="grid grid-cols-1 md:grid-cols-[1.4fr_0.7fr_1fr_auto] gap-2 items-end bg-white p-2.5 rounded border border-[#5c1a23]/15">
          <TextField
            label="Nombre del extra"
            value={addon.label}
            onChange={(v) => {
              const next = [...addons];
              next[idx] = { ...addon, label: v };
              onChange(next);
            }}
          />
          <TextField
            label="Valor en calculadora ($)"
            type="number"
            value={addon.price}
            onChange={(v) => {
              const next = [...addons];
              next[idx] = { ...addon, price: v };
              onChange(next);
            }}
          />
          <TextField
            label="Texto visible del precio"
            value={addon.priceLabel}
            onChange={(v) => {
              const next = [...addons];
              next[idx] = { ...addon, priceLabel: v };
              onChange(next);
            }}
          />
          <button
            type="button"
            onClick={() => onChange(addons.filter((_, i) => i !== idx))}
            aria-label={`Eliminar ${addon.label}`}
            className={`${BTN_ICON} text-[#8f1d27]`}
          >
            <Trash size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

function CommissionsEditor({ data, onChange, apiBase, token }) {
  const modelsSection = data.modelsSection || {};
  const models = modelsSection.models || { labels: [], content: [] };
  const illustrationsSection = data.illustrationsSection || {};
  const illustrations = illustrationsSection.illustrations || { labels: [], note: "", content: [] };

  const setModelsSection = (k, v) => onChange({ ...data, modelsSection: { ...modelsSection, [k]: v } });
  const setModelPkg = (idx, nextPkg) => {
    const nextContent = [...(models.content || [])];
    nextContent[idx] = nextPkg;
    setModelsSection("models", { ...models, content: nextContent });
  };

  const setIllusSection = (k, v) => onChange({ ...data, illustrationsSection: { ...illustrationsSection, [k]: v } });
  const setIllusItem = (idx, nextItem) => {
    const nextContent = [...(illustrations.content || [])];
    nextContent[idx] = nextItem;
    setIllusSection("illustrations", { ...illustrations, content: nextContent });
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Sección Modelos VTuber"
        description="Editá la imagen de muestra, precios base por cuerpo, niveles de rigging y extras opcionales."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito arriba del título."
            value={modelsSection.eyebrow}
            onChange={(v) => setModelsSection("eyebrow", v)}
          />
          <TextField label="Título de la sección" value={modelsSection.title} onChange={(v) => setModelsSection("title", v)} />
        </div>
        <MediaField
          label="Imagen principal de muestra (Modelo VTuber)"
          value={modelsSection.showcaseImage}
          onChange={(v) => setModelsSection("showcaseImage", v)}
          folder="figma"
          filePrefix="commissions-vtuber-showcase"
          apiBase={apiBase}
          token={token}
        />

        {(models.content || []).map((pkg, idx) => (
          <div key={`model-pkg-${idx}`} className="rounded-xl border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-4">
            <h3 className="font-cormorant font-bold text-[23px] text-[#20090c] m-0">
              Pestaña {idx + 1}: {pkg.title}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <TextField label="Título de la pestaña" value={pkg.title} onChange={(v) => setModelPkg(idx, { ...pkg, title: v })} />
              <TextField label="Línea de créditos" value={pkg.credit} onChange={(v) => setModelPkg(idx, { ...pkg, credit: v })} />
              {!pkg.tiers && (
                <>
                  <TextField
                    label="Precio Cuerpo Completo / Fullbody ($ USD)"
                    type="number"
                    value={pkg.fullbody}
                    onChange={(v) => setModelPkg(idx, { ...pkg, fullbody: v })}
                  />
                  <TextField
                    label="Precio Medio Cuerpo / Halfbody ($ USD)"
                    type="number"
                    value={pkg.halfbody}
                    onChange={(v) => setModelPkg(idx, { ...pkg, halfbody: v })}
                  />
                </>
              )}
              <TextField
                label="Texto sobre otros extras personalizados"
                value={pkg.addonsOther}
                onChange={(v) => setModelPkg(idx, { ...pkg, addonsOther: v })}
              />
              <AutoDateNotice
                label="Fecha de actualización de precios"
                currentValue={pkg.priceUpdated}
                todayValue={`Last price update ${formatTodayDate("/")}`}
              />
            </div>

            {pkg.tagline !== undefined && (
              <TextField label="Descripción corta debajo del título" value={pkg.tagline} onChange={(v) => setModelPkg(idx, { ...pkg, tagline: v })} />
            )}

            {pkg.features && (
              <StringListEditor
                label="Qué incluye el servicio"
                items={pkg.features}
                onChange={(v) => setModelPkg(idx, { ...pkg, features: v })}
                addLabel="Agregar característica"
              />
            )}

            {pkg.sharedArtFeatures && (
              <StringListEditor
                label="Qué incluye el Arte (paquete Art + Rig)"
                items={pkg.sharedArtFeatures}
                onChange={(v) => setModelPkg(idx, { ...pkg, sharedArtFeatures: v })}
                addLabel="Agregar característica de arte"
              />
            )}

            {pkg.tiers && (
              <div className="flex flex-col gap-3">
                <span className="font-raleway font-semibold text-[13px] text-[#20090c]">Niveles de Rigging (Tiers)</span>
                {pkg.tiers.map((tier, tIdx) => (
                  <div key={tier.id || tIdx} className="rounded-lg border border-[#5c1a23]/20 bg-white p-3.5 flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <TextField
                        label="Etiqueta corta (ej: TIER 1)"
                        value={tier.code}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, code: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Nombre del nivel"
                        value={tier.name}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, name: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Cuerpo completo ($ USD)"
                        type="number"
                        value={tier.fullbody}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, fullbody: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Medio cuerpo ($ USD)"
                        type="number"
                        value={tier.halfbody}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, halfbody: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <TextField
                        label="Descripción corta del nivel"
                        value={tier.tagline}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, tagline: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Resumen en selector"
                        value={tier.summary}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, summary: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                    </div>
                    <StringListEditor
                      label={`Lista incluida en ${tier.name}`}
                      items={tier.features}
                      onChange={(v) => {
                        const next = [...pkg.tiers];
                        next[tIdx] = { ...tier, features: v };
                        setModelPkg(idx, { ...pkg, tiers: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}

            <TextField label="Nota aclaratoria al pie" multiline rows={2} value={pkg.note} onChange={(v) => setModelPkg(idx, { ...pkg, note: v })} />
            <AddonsEditor addons={pkg.addons} onChange={(v) => setModelPkg(idx, { ...pkg, addons: v })} />
          </div>
        ))}
      </SectionCard>

      <SectionCard
        title="Sección Ilustraciones"
        description="Editá la ilustración de muestra, notas de entrega y precios de cada formato."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito arriba del título."
            value={illustrationsSection.eyebrow}
            onChange={(v) => setIllusSection("eyebrow", v)}
          />
          <TextField label="Título de la sección" value={illustrationsSection.title} onChange={(v) => setIllusSection("title", v)} />
        </div>
        <MediaField
          label="Ilustración de ejemplo"
          value={illustrationsSection.sampleImage}
          onChange={(v) => setIllusSection("sampleImage", v)}
          folder="figma"
          filePrefix="commissions-illustration-sample"
          apiBase={apiBase}
          token={token}
        />
        <TextField
          label="Nota sobre formato y entrega"
          multiline
          rows={2}
          value={illustrations.note}
          onChange={(v) => setIllusSection("illustrations", { ...illustrations, note: v })}
        />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(illustrations.content || []).map((item, idx) => (
            <div key={item.id || idx} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3.5 flex flex-col gap-3">
              <h3 className="font-cormorant font-bold text-[22px] text-[#20090c] m-0">{item.title}</h3>
              <TextField label="Nombre del formato" value={item.title} onChange={(v) => setIllusItem(idx, { ...item, title: v })} />
              <TextField label="Qué incluye (ej: Head to toe)" value={item.scopeDesc} onChange={(v) => setIllusItem(idx, { ...item, scopeDesc: v })} />
              <TextField label="Rango de precio visible" value={item.rangeLabel} onChange={(v) => setIllusItem(idx, { ...item, rangeLabel: v })} />
              <TextField label="Precio personaje adicional" value={item.extraCharLabel} onChange={(v) => setIllusItem(idx, { ...item, extraCharLabel: v })} />
              <TextField label="Etiqueta destacada (opcional, ej: Popular)" value={item.badge || ""} onChange={(v) => setIllusItem(idx, { ...item, badge: v })} />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function PortfolioEditor({ data, onChange, apiBase, token }) {
  const [clientFilter, setClientFilter] = useState("");
  const gallerySection = data.gallerySection || {};
  const slides = gallerySection.slides || [];
  const clientsSection = data.clientsSection || {};
  const clientsList = clientsSection.clients;
  const clients = useMemo(() => (Array.isArray(clientsList) ? clientsList : []), [clientsList]);

  const setGallery = (k, v) => onChange({ ...data, gallerySection: { ...gallerySection, [k]: v } });
  const setClientsCfg = (k, v) => onChange({ ...data, clientsSection: { ...clientsSection, [k]: v } });

  const filteredClients = useMemo(() => {
    const q = clientFilter.trim().toLowerCase();
    return clients
      .map((client, idx) => ({ client, idx }))
      .filter(({ client }) => !q || String(client.name || "").toLowerCase().includes(q) || String(client.year || "").includes(q));
  }, [clients, clientFilter]);

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Carrusel destacado de Portfolio"
        description="Videos e ilustraciones grandes que aparecen al principio de la página Portfolio."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito arriba del título."
            value={gallerySection.eyebrow}
            onChange={(v) => setGallery("eyebrow", v)}
          />
          <TextField label="Título de la sección" value={gallerySection.title} onChange={(v) => setGallery("title", v)} />
        </div>
        {slides.map((slide, idx) => (
          <div key={`slide-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-3">
            <RepeaterHeader
              title={slide.label || `Elemento #${idx + 1}`}
              index={idx}
              total={slides.length}
              onMoveUp={() => setGallery("slides", moveArrayItem(slides, idx, -1))}
              onMoveDown={() => setGallery("slides", moveArrayItem(slides, idx, 1))}
              onRemove={() => setGallery("slides", slides.filter((_, i) => i !== idx))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FieldWrap id={`slide-type-${idx}`} label="Tipo de archivo">
                <select
                  id={`slide-type-${idx}`}
                  value={slide.type || "image"}
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...slide, type: e.target.value };
                    setGallery("slides", next);
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="image">Imagen</option>
                  <option value="video">Video</option>
                </select>
              </FieldWrap>
              <TextField
                label="Nombre descriptivo"
                value={slide.label}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...slide, label: v };
                  setGallery("slides", next);
                }}
              />
              <TextField
                label="Ancho de referencia (px)"
                type="number"
                value={slide.width || 1200}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...slide, width: v };
                  setGallery("slides", next);
                }}
              />
            </div>
            <MediaField
              label={slide.type === "video" ? "Archivo de video (hasta 1 GB)" : "Archivo de imagen"}
              value={slide.src}
              onChange={(v) => {
                const next = [...slides];
                next[idx] = { ...slide, src: v };
                setGallery("slides", next);
              }}
              onUploadMeta={(meta) => {
                const next = [...slides];
                next[idx] = {
                  ...slide,
                  src: meta.url || meta.key,
                  ...(meta.width && meta.height && slide.type !== "video"
                    ? { width: meta.width, height: meta.height }
                    : {}),
                };
                setGallery("slides", next);
              }}
              folder={slide.type === "video" ? "videos" : "figma"}
              filePrefix={slide.label || `portfolio-item-${idx + 1}`}
              kind={slide.type === "video" ? "video" : "image"}
              apiBase={apiBase}
              token={token}
            />
            {slide.type === "video" && (
              <MediaField
                label="Imagen previa del video (miniatura)"
                value={slide.poster || ""}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...slide, poster: v };
                  setGallery("slides", next);
                }}
                folder="videos"
                filePrefix={`${slide.label || `portfolio-item-${idx + 1}`}-poster`}
                apiBase={apiBase}
                token={token}
              />
            )}
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() =>
              setGallery("slides", [
                ...slides,
                { type: "image", src: "", width: 1200, height: 675, label: `Portfolio artwork ${slides.length + 1}` },
              ])
            }
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Agregar imagen o video
          </button>
        </div>
      </SectionCard>

      <SectionCard
        title="Archivo de clientes por año"
        description="Agregá nuevos clientes, subí sus retratos en miniatura / alta resolución y ordenalos por año."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Prefijo arriba del título" value={clientsSection.eyebrowPrefix} onChange={(v) => setClientsCfg("eyebrowPrefix", v)} />
          <TextField label="Título de la sección" value={clientsSection.title} onChange={(v) => setClientsCfg("title", v)} />
          <TextField label="Subtítulo explicativo" value={clientsSection.subtitle} onChange={(v) => setClientsCfg("subtitle", v)} />
          <TextField
            label="Años desplegados al entrar (separados por coma)"
            value={(clientsSection.defaultOpenYears || []).join(", ")}
            onChange={(v) =>
              setClientsCfg(
                "defaultOpenYears",
                v
                  .split(",")
                  .map((s) => Number(s.trim()))
                  .filter((n) => Number.isFinite(n) && n > 2000)
              )
            }
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="w-full sm:w-72">
            <TextField
              label="Buscar cliente por nombre o año"
              value={clientFilter}
              onChange={setClientFilter}
              placeholder="Ej: 2026 o Kibbie"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              setClientsCfg("clients", [
                { year: new Date().getFullYear(), name: "Nuevo Cliente", file: "", imageUrl: "", hdUrl: "" },
                ...clients,
              ])
            }
            className={BTN_PRIMARY}
          >
            <Plus size={16} /> Agregar cliente
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredClients.map(({ client, idx }) => (
            <div key={`client-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3.5 flex flex-col gap-3">
              <RepeaterHeader
                title={`${client.name || "Cliente"} (${client.year || ""})`}
                index={idx}
                total={clients.length}
                onMoveUp={() => setClientsCfg("clients", moveArrayItem(clients, idx, -1))}
                onMoveDown={() => setClientsCfg("clients", moveArrayItem(clients, idx, 1))}
                onRemove={() => setClientsCfg("clients", clients.filter((_, i) => i !== idx))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <TextField
                  label="Nombre del cliente"
                  value={client.name}
                  onChange={(v) => {
                    const next = [...clients];
                    next[idx] = { ...client, name: v };
                    setClientsCfg("clients", next);
                  }}
                />
                <TextField
                  label="Año"
                  type="number"
                  value={client.year}
                  onChange={(v) => {
                    const next = [...clients];
                    next[idx] = { ...client, year: v };
                    setClientsCfg("clients", next);
                  }}
                />
                <TextField
                  label="Ajuste de encuadre (opcional)"
                  value={client.zoom || ""}
                  placeholder="Dejar vacío si se ve bien"
                  onChange={(v) => {
                    const next = [...clients];
                    next[idx] = { ...client, zoom: v };
                    setClientsCfg("clients", next);
                  }}
                />
              </div>
              <MediaField
                label="Imagen de la tarjeta"
                value={client.imageUrl || client.file || ""}
                onChange={(v) => {
                  const next = [...clients];
                  next[idx] = { ...client, imageUrl: v };
                  setClientsCfg("clients", next);
                }}
                onUploadMeta={(meta) => {
                  const next = [...clients];
                  next[idx] = {
                    ...client,
                    imageUrl: meta.url || meta.key,
                    ...(meta.width && meta.height ? { width: meta.width, height: meta.height } : {}),
                  };
                  setClientsCfg("clients", next);
                }}
                folder="clients"
                legacyFolder="clients"
                filePrefix={`client-card-${client.name || idx + 1}`}
                apiBase={apiBase}
                token={token}
              />
              <MediaField
                label="Imagen en alta resolución al hacer clic (opcional)"
                value={client.hdUrl || client.file || ""}
                onChange={(v) => {
                  const next = [...clients];
                  next[idx] = { ...client, hdUrl: v };
                  setClientsCfg("clients", next);
                }}
                folder="clients-hd"
                legacyFolder="clients-hd"
                filePrefix={`client-hd-${client.name || idx + 1}`}
                preserveOriginal
                hint="Se sube en su formato y resolución original (por ejemplo PNG sin compresión) para máxima nitidez al hacer zoom."
                apiBase={apiBase}
                token={token}
              />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function TermsEditor({ data, onChange }) {
  const sections = data.sections || [];
  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Encabezado de Términos y Condiciones"
        description="En las viñetas podés resaltar en negrita usando **texto** o agregar enlaces así: [texto visible](https://url)."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Subtítulo superior"
            hint="Texto chiquito arriba del título."
            value={data.eyebrow}
            onChange={(v) => onChange({ ...data, eyebrow: v })}
          />
          <TextField label="Título de la página" value={data.title} onChange={(v) => onChange({ ...data, title: v })} />
        </div>
        <TextField label="Aviso importante inicial" multiline rows={3} value={data.subtitle} onChange={(v) => onChange({ ...data, subtitle: v })} />
      </SectionCard>

      <SectionCard title="Bloques de reglas y condiciones">
        {sections.map((sec, idx) => (
          <div key={`term-sec-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-3">
            <RepeaterHeader
              title={sec.title || `Bloque #${idx + 1}`}
              index={idx}
              total={sections.length}
              onMoveUp={() => onChange({ ...data, sections: moveArrayItem(sections, idx, -1) })}
              onMoveDown={() => onChange({ ...data, sections: moveArrayItem(sections, idx, 1) })}
              onRemove={() => onChange({ ...data, sections: sections.filter((_, i) => i !== idx) })}
            />
            <TextField
              label="Título del bloque"
              value={sec.title}
              onChange={(v) => {
                const next = [...sections];
                next[idx] = { ...sec, title: v, id: sec.id || slugify(v, `sec-${idx + 1}`) };
                onChange({ ...data, sections: next });
              }}
            />
            <StringListEditor
              label="Puntos / Viñetas"
              items={sec.items}
              onChange={(v) => {
                const next = [...sections];
                next[idx] = { ...sec, items: v };
                onChange({ ...data, sections: next });
              }}
              addLabel="Agregar punto"
              placeholder="❥ Regla o condición..."
            />
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                sections: [...sections, { id: `section-${sections.length + 1}`, title: "Nuevo bloque", items: ["❥ "] }],
              })
            }
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Agregar bloque de reglas
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

function SiteEditor({ data, onChange }) {
  const contactSection = data.contactSection || {};
  const socials = data.socials || [];
  const setContact = (k, v) => onChange({ ...data, contactSection: { ...contactSection, [k]: v } });

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        title="Marca, Pie de página y Formulario de contacto"
        description="Correo donde llegan los pedidos, texto del pie de página y ayudas del formulario."
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextField label="Nombre artístico" value={data.brandName} onChange={(v) => onChange({ ...data, brandName: v })} />
          <TextField label="Email de contacto" type="email" value={data.contactEmail} onChange={(v) => onChange({ ...data, contactEmail: v })} />
          <TextField label="Texto del pie de página" value={data.footerCopy} onChange={(v) => onChange({ ...data, footerCopy: v })} />
        </div>
        <TextField label="Título del formulario de contacto" value={contactSection.title} onChange={(v) => setContact("title", v)} />
        <TextField
          label="Texto de ayuda en 'Descripción del proyecto'"
          multiline
          rows={2}
          value={contactSection.descriptionHelp}
          onChange={(v) => setContact("descriptionHelp", v)}
        />
        <TextField
          label="Texto de ayuda en 'Referencias'"
          multiline
          rows={2}
          value={contactSection.referencesHelp}
          onChange={(v) => setContact("referencesHelp", v)}
        />
        <StringListEditor
          label="Opciones del desplegable 'Tipo de comisión'"
          items={data.commissionTypes}
          onChange={(v) => onChange({ ...data, commissionTypes: v })}
          addLabel="Agregar opción"
        />
      </SectionCard>

      <SectionCard title="Redes sociales y enlaces" description="Se muestran en la portada principal y en el pie de todas las páginas.">
        {socials.map((soc, idx) => (
          <div key={`social-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3.5 flex flex-col gap-3">
            <RepeaterHeader
              title={soc.name || `Red #${idx + 1}`}
              index={idx}
              total={socials.length}
              onMoveUp={() => onChange({ ...data, socials: moveArrayItem(socials, idx, -1) })}
              onMoveDown={() => onChange({ ...data, socials: moveArrayItem(socials, idx, 1) })}
              onRemove={() => onChange({ ...data, socials: socials.filter((_, i) => i !== idx) })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <TextField
                label="Nombre visible"
                value={soc.name}
                onChange={(v) => {
                  const next = [...socials];
                  next[idx] = { ...soc, name: v };
                  onChange({ ...data, socials: next });
                }}
              />
              <FieldWrap id={`soc-icon-${idx}`} label="Ícono">
                <select
                  id={`soc-icon-${idx}`}
                  value={soc.iconKey || "twitter"}
                  onChange={(e) => {
                    const next = [...socials];
                    next[idx] = { ...soc, iconKey: e.target.value };
                    onChange({ ...data, socials: next });
                  }}
                  className={INPUT_CLASS}
                >
                  {SOCIAL_ICON_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
              </FieldWrap>
              <TextField
                label="Enlace o correo (mailto:...)"
                value={soc.href}
                onChange={(v) => {
                  const next = [...socials];
                  next[idx] = { ...soc, href: v };
                  onChange({ ...data, socials: next });
                }}
              />
            </div>
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() => onChange({ ...data, socials: [...socials, { name: "Nueva red", href: "https://", iconKey: "vgen" }] })}
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Agregar red social
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

function slugify(value, fallback = "item") {
  const clean = String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
  return clean || fallback;
}

function moveArrayItem(list, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  return copy;
}

export default function Admin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { liveSections, source, updatedAt, refreshContent, applyLocalSections, setPreviewSections } = useSiteContent();
  const [apiOverride, setApiOverride] = useState(() => getStoredItem(API_OVERRIDE_KEY));
  const [showApiInput, setShowApiInput] = useState(false);
  const apiBase = resolveCmsApiBase(apiOverride);
  const isCloudMode = Boolean(apiBase);

  const [token, setToken] = useState(() => getStoredItem(TOKEN_STORAGE_KEY));
  const [authChecked, setAuthChecked] = useState(!isCloudMode);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [storedInit] = useState(() => loadStoredDraftState());
  const requestedTab = searchParams.get("tab");
  const initialTab = TABS.some((t) => t.id === requestedTab)
    ? requestedTab
    : TABS.some((t) => t.id === storedInit?.activeTab)
      ? storedInit.activeTab
      : "home";

  const [activeTab, setActiveTab] = useState(initialTab);
  const [draft, setDraft] = useState(() => {
    const base = hydrateFullSections(liveSections);
    if (storedInit?.draft) {
      for (const tab of TABS) {
        if (storedInit.dirtyTabs?.[tab.id] && storedInit.draft[tab.id]) {
          base[tab.id] = storedInit.draft[tab.id];
        }
      }
    }
    return base;
  });
  const [dirtyTabs, setDirtyTabs] = useState(() => storedInit?.dirtyTabs || {});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    if (!confirmAction) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !saving) setConfirmAction(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmAction, saving]);

  useEffect(() => {
    setPreviewSections(null);
  }, [setPreviewSections]);

  useEffect(() => {
    const full = hydrateFullSections(liveSections);
    setDraft((prev) => {
      const next = { ...prev };
      for (const tab of TABS) {
        if (!dirtyTabs[tab.id]) {
          next[tab.id] = structuredClone(full[tab.id]);
        }
      }
      return next;
    });
  }, [liveSections, dirtyTabs]);

  useEffect(() => {
    saveStoredDraftState({ draft, dirtyTabs, activeTab });
  }, [draft, dirtyTabs, activeTab]);

  useEffect(() => {
    if (!isCloudMode) {
      setAuthChecked(true);
      return;
    }
    if (!token) {
      setAuthChecked(true);
      return;
    }
    let cancelled = false;
    apiFetch(apiBase, "/api/auth/verify", { token })
      .then(() => {
        if (!cancelled) setAuthChecked(true);
      })
      .catch(() => {
        if (!cancelled) {
          setToken("");
          setStoredItem(TOKEN_STORAGE_KEY, "");
          setAuthChecked(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [apiBase, isCloudMode, token]);

  const handleApiOverrideSave = (val) => {
    const cleaned = val.trim().replace(/\/+$/u, "");
    setApiOverride(cleaned);
    setStoredItem(API_OVERRIDE_KEY, cleaned);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password.trim() || !apiBase) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const data = await apiFetch(apiBase, "/api/auth/login", {
        method: "POST",
        body: { password },
      });
      setToken(data.token);
      setPassword("");
      setStoredItem(TOKEN_STORAGE_KEY, data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Contraseña incorrecta.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setToken("");
    setStoredItem(TOKEN_STORAGE_KEY, "");
    clearStoredDraftState();
    setPreviewSections(null);
    navigate("/", { replace: true });
  };

  const handleOpenPreview = () => {
    saveStoredDraftState({ draft, dirtyTabs, activeTab });
    setPreviewSections(draft);
    const previewPage = TABS.find((t) => t.id === activeTab)?.previewPage || "home";
    navigate(`/admin/preview?page=${previewPage}`);
  };

  const updateTabDraft = (tabId, nextValue) => {
    setDraft((prev) => ({ ...prev, [tabId]: nextValue }));
    setDirtyTabs((prev) => ({ ...prev, [tabId]: true }));
  };

  const handleSaveSection = async (sectionId = activeTab) => {
    setSaving(true);
    setBanner(null);
    const activeLabel = TABS.find((t) => t.id === sectionId)?.label || sectionId;

    try {
      if (isCloudMode && token) {
        const res = await publishSectionsBatch(apiBase, token, draft, [sectionId]);
        setDraft(res.nextDraft);
        applyLocalSections(res.nextDraft);
        setDirtyTabs((prev) => ({ ...prev, [sectionId]: false }));
        saveStoredDraftState({ draft: res.nextDraft, dirtyTabs: { ...dirtyTabs, [sectionId]: false }, activeTab });
        setBanner({
          type: "success",
          text: `Backup guardado en el historial y cambios publicados en "${activeLabel}" (${res.autoHeroDate} · ${res.updatedAt ? formatLocalDateTime(res.updatedAt) : "ahora"}).`,
        });
        await refreshContent();
        if (historyOpen) {
          const histRes = await apiFetch(apiBase, `/api/admin/history/${sectionId}`, { token }).catch(() => null);
          if (histRes) setHistoryItems(histRes.items || histRes.history || []);
        }
      } else {
        applyLocalSections(draft);
        setDirtyTabs((prev) => ({ ...prev, [sectionId]: false }));
        setBanner({
          type: "success",
          text: `Vista previa actualizada para "${activeLabel}".`,
        });
      }
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "No se pudieron guardar los cambios." });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedAllDefaults = async () => {
    if (!isCloudMode || !token) return;
    setSaving(true);
    setBanner(null);
    try {
      const defaults = buildDefaultCmsSections();
      const res = await publishSectionsBatch(
        apiBase,
        token,
        defaults,
        TABS.map((t) => t.id)
      );
      setDraft(res.nextDraft);
      applyLocalSections(res.nextDraft);
      setDirtyTabs({});
      saveStoredDraftState({ draft: res.nextDraft, dirtyTabs: {}, activeTab });
      setBanner({ type: "success", text: "Todo el contenido original fue restaurado y guardado en la nube." });
      await refreshContent();
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Error al restaurar valores originales." });
    } finally {
      setSaving(false);
    }
  };

  const handleLoadHistory = async () => {
    if (!isCloudMode || !token) return;
    setHistoryOpen((prev) => !prev);
    if (historyOpen) return;
    setHistoryLoading(true);
    try {
      const res = await apiFetch(apiBase, `/api/admin/history/${activeTab}`, { token });
      setHistoryItems(res.items || res.history || []);
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "No se pudo cargar el historial." });
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRestoreSnapshot = (entry) => {
    updateTabDraft(activeTab, structuredClone(entry.data));
    setHistoryOpen(false);
    setBanner({
      type: "success",
      text: `Se cargó la versión #${entry.id}. Tocá "Guardar cambios" para publicarla en vivo.`,
    });
  };

  const activeTabLabel = TABS.find((t) => t.id === activeTab)?.label || activeTab;

  return (
    <div className="min-h-dvh bg-[#f4e8ea] text-[#20090c] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#45141a] text-[#efe8e9] border-b border-[#efe8e9]/15 shadow-sm">
        <div className="w-full max-w-360 mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/favicon.svg" alt="" width={28} height={28} className="size-7 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-cormorant font-bold text-[24px] leading-none m-0 truncate">
                Panel de Edición · Mia Paprika
              </h1>
              <p className="font-raleway text-[11.5px] text-[#efe8e9]/80 m-0 mt-0.5 truncate">
                {isCloudMode
                  ? `Conectado en vivo (${source === "api" || source === "cms" || source === "d1" ? "datos en la nube" : "base inicial"}${updatedAt ? ` · ${formatLocalDateTime(updatedAt)}` : ""})`
                  : "Modo vista previa local (sin servidor configurado)"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(!isCloudMode || token) && (
              <button
                type="button"
                onClick={handleOpenPreview}
                className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-md bg-white/15 hover:bg-white/25 text-[#efe8e9] font-raleway font-semibold text-[12.5px] border border-[#efe8e9]/20 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
              >
                <Eye size={15} /> Vista previa
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowApiInput((s) => !s)}
              className="inline-flex items-center min-h-11 px-3 rounded-md border border-[#efe8e9]/25 bg-transparent hover:bg-white/10 text-[#efe8e9] font-raleway font-semibold text-[12.5px] cursor-pointer transition-colors"
            >
              Conexión
            </button>
            {isCloudMode && token && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-md border border-[#efe8e9]/25 bg-transparent hover:bg-white/10 text-[#efe8e9] font-raleway font-semibold text-[12.5px] cursor-pointer transition-colors"
              >
                <SignOut size={15} /> Cerrar sesión
              </button>
            )}
          </div>
        </div>
        {showApiInput && (
          <div className="w-full max-w-360 mx-auto px-4 sm:px-8 pb-3 flex flex-wrap items-center gap-2">
            <label htmlFor="cms-api-override" className="sr-only">
              URL del servidor Cloudflare
            </label>
            <input
              id="cms-api-override"
              type="url"
              value={apiOverride}
              onChange={(e) => handleApiOverrideSave(e.target.value)}
              placeholder="https://miapaprika-cms-api.fede-val9806.workers.dev"
              className="flex-1 min-w-52 rounded-md border border-[#efe8e9]/30 bg-white px-3 py-2 font-raleway text-[13px] text-[#20090c]"
            />
            {apiOverride && (
              <button
                type="button"
                onClick={() => handleApiOverrideSave("")}
                className="min-h-10 px-3 rounded bg-white/15 hover:bg-white/25 text-[#efe8e9] font-raleway text-[12px] border-0 cursor-pointer"
              >
                Usar predeterminada
              </button>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-360 mx-auto px-4 sm:px-8 py-6">
        {!authChecked ? (
          <div className="max-w-md mx-auto mt-12 rounded-xl bg-white p-6 text-center shadow-xs border border-[#5c1a23]/15 font-raleway text-[14px]">
            Verificando sesión...
          </div>
        ) : isCloudMode && !token ? (
          <div className="max-w-md mx-auto mt-10 rounded-xl bg-white p-6 sm:p-8 shadow-sm border border-[#5c1a23]/15 flex flex-col gap-4">
            <div>
              <h2 className="font-cormorant font-bold text-[30px] leading-tight text-[#20090c] m-0">
                Ingresar al editor
              </h2>
              <p className="font-raleway text-[13.5px] text-[#5c484b] mt-1 mb-0">
                Ingresá tu contraseña para editar los textos, precios, clientes, imágenes y videos del sitio en vivo.
              </p>
            </div>
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <TextField
                label="Contraseña"
                type="password"
                value={password}
                onChange={setPassword}
                placeholder="Ingresá tu contraseña"
              />
              {authError && (
                <p role="alert" className="font-raleway text-[12.5px] text-[#8f1d27] bg-[#fdecef] px-3 py-2 rounded m-0">
                  {authError}
                </p>
              )}
              <button type="submit" disabled={authBusy || !password.trim()} className={BTN_PRIMARY}>
                {authBusy ? "Ingresando..." : "Ingresar"}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div role="tablist" aria-label="Secciones del sitio" className="flex flex-wrap gap-2">
                {TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  const dirty = Boolean(dirtyTabs[tab.id]);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setHistoryOpen(false);
                      }}
                      className={`inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-lg font-raleway font-semibold text-[13px] cursor-pointer transition-colors border ${
                        active
                          ? "bg-[#5c1a23] text-[#efe8e9] border-[#5c1a23]"
                          : "bg-white text-[#20090c] border-[#5c1a23]/20 hover:bg-[#f9eff0]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {dirty && (
                        <span
                          title="Cambios sin guardar"
                          className={`size-2 rounded-full ${active ? "bg-[#f4d08a]" : "bg-[#5c1a23]"}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isCloudMode && token && (
                  <>
                    <button type="button" onClick={handleLoadHistory} className={BTN_SECONDARY}>
                      <ClockCounterClockwise size={16} /> Historial
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        setConfirmAction({
                          title: "¿Restaurar todo el sitio original?",
                          message:
                            "Vas a reemplazar TODAS las secciones (Inicio, Comisiones, Portfolio, Términos y Redes) con los textos e imágenes originales de fábrica y publicar esto directo en la nube. ¿Querés continuar?",
                          confirmLabel: "Sí, restaurar todo",
                          onConfirm: async () => {
                            setConfirmAction(null);
                            await handleSeedAllDefaults();
                          },
                        })
                      }
                      className={BTN_SECONDARY}
                    >
                      Restaurar todo original
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setConfirmAction({
                      title: `¿Restaurar "${activeTabLabel}" original?`,
                      message: `Se van a descartar los cambios que hiciste en "${activeTabLabel}" y se van a cargar los valores originales (vas a poder revisarlos antes de tocar "Guardar cambios").`,
                      confirmLabel: "Sí, restaurar pestaña",
                      onConfirm: () => {
                        const fresh = buildDefaultCmsSections()[activeTab];
                        updateTabDraft(activeTab, structuredClone(fresh));
                        setConfirmAction(null);
                        setBanner({
                          type: "success",
                          text: `Se cargaron los textos originales en "${activeTabLabel}". Tocá "Guardar cambios" para aplicarlos.`,
                        });
                      },
                    })
                  }
                  className={BTN_SECONDARY}
                >
                  Restaurar pestaña
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveSection(activeTab)}
                  disabled={saving}
                  className={BTN_PRIMARY}
                >
                  <CloudArrowUp size={17} />
                  <span>{saving ? "Guardando..." : isCloudMode ? "Guardar cambios" : "Aplicar vista previa"}</span>
                </button>
              </div>
            </div>

            {banner && (
              <div
                role="status"
                className={`flex items-center gap-2.5 rounded-lg px-4 py-3 font-raleway text-[13px] border ${
                  banner.type === "error"
                    ? "bg-[#fdecef] border-[#8f1d27]/30 text-[#6d121a]"
                    : "bg-white border-[#5c1a23]/25 text-[#20090c]"
                }`}
              >
                {banner.type === "error" ? <WarningCircle size={18} color="#8f1d27" /> : <CheckCircle size={18} color="#1f6b3a" />}
                <span>{banner.text}</span>
              </div>
            )}

            {historyOpen && (
              <section className="rounded-xl border border-[#5c1a23]/20 bg-white p-4 flex flex-col gap-3">
                <div>
                  <h2 className="font-cormorant font-bold text-[22px] m-0">
                    Copias backup guardadas — {activeTabLabel}
                  </h2>
                  <p className="font-raleway text-[12px] text-[#5c484b] mt-0.5 mb-0">
                    Antes de aplicar cualquier cambio, se guarda automáticamente una copia backup del estado anterior para poder revertir.
                  </p>
                </div>
                {historyLoading ? (
                  <p className="font-raleway text-[13px] text-[#5c484b] m-0">Cargando copias backup...</p>
                ) : historyItems.length === 0 ? (
                  <p className="font-raleway text-[13px] text-[#5c484b] m-0">Todavía no hay copias backup para esta sección.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {historyItems.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleRestoreSnapshot(entry)}
                        className={BTN_SECONDARY}
                      >
                        Restaurar backup #{entry.id} · {formatLocalDateTime(entry.createdAt || entry.savedAt)}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === "home" && (
              <HomeEditor data={draft.home} onChange={(next) => updateTabDraft("home", next)} apiBase={apiBase} token={token} />
            )}
            {activeTab === "commissions" && (
              <CommissionsEditor
                data={draft.commissions}
                onChange={(next) => updateTabDraft("commissions", next)}
                apiBase={apiBase}
                token={token}
              />
            )}
            {activeTab === "portfolio" && (
              <PortfolioEditor
                data={draft.portfolio}
                onChange={(next) => updateTabDraft("portfolio", next)}
                apiBase={apiBase}
                token={token}
              />
            )}
            {activeTab === "terms" && (
              <TermsEditor data={draft.terms} onChange={(next) => updateTabDraft("terms", next)} />
            )}
            {activeTab === "site" && (
              <SiteEditor data={draft.site} onChange={(next) => updateTabDraft("site", next)} />
            )}
          </div>
        )}
      </main>

      {confirmAction && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => {
            if (!saving) setConfirmAction(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#5c1a23]/20 bg-white p-6 shadow-2xl flex flex-col gap-4 text-[#20090c]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="shrink-0 mt-0.5 size-9 rounded-full bg-[#fdecef] border border-[#8f1d27]/25 flex items-center justify-center text-[#8f1d27]">
                <WarningCircle size={20} weight="bold" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h2 id="confirm-dialog-title" className="font-cormorant font-bold text-[24px] leading-tight m-0 text-[#20090c]">
                  {confirmAction.title}
                </h2>
                <p id="confirm-dialog-desc" className="font-raleway text-[13.5px] leading-relaxed text-[#4f3b3e] m-0">
                  {confirmAction.message}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#5c1a23]/12">
              <button
                type="button"
                disabled={saving}
                autoFocus
                onClick={() => setConfirmAction(null)}
                className={BTN_SECONDARY}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => confirmAction.onConfirm()}
                className="inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-md border-0 bg-[#8f1d27] hover:bg-[#6d121a] disabled:opacity-50 text-white font-raleway font-semibold text-[13.5px] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8f1d27]"
              >
                {confirmAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
