import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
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
import consts from "./Consts";
import { resolveSiteMedia, useSiteContent } from "./ContentContext";

const TOKEN_STORAGE_KEY = "miapaprika_cms_token";
const API_OVERRIDE_KEY = "miapaprika_cms_api_override";

const TABS = [
  { id: "home", label: "Home & Status" },
  { id: "commissions", label: "Commissions" },
  { id: "portfolio", label: "Portfolio & Clients" },
  { id: "terms", label: "Terms" },
  { id: "site", label: "Site & Contact" },
];

const SOCIAL_ICON_KEYS = ["twitch", "discord", "twitter", "youtube", "kofi", "vgen", "pixiv", "email"];

const INPUT_CLASS =
  "w-full rounded-md border border-[#5c1a23]/25 bg-white px-3 py-2 font-raleway text-[14px] text-[#20090c] placeholder:text-[#6f5a5d] focus:border-[#5c1a23] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2 rounded-md border-0 bg-[#5c1a23] hover:bg-[#45141a] disabled:opacity-55 disabled:cursor-not-allowed font-raleway font-semibold text-[13px] text-[#efe8e9] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const BTN_SECONDARY =
  "inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md border border-[#5c1a23]/30 bg-white hover:bg-[#f9eff0] disabled:opacity-55 font-raleway font-semibold text-[13px] text-[#5c1a23] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

const BTN_ICON =
  "inline-flex items-center justify-center min-w-11 min-h-11 rounded-md border border-[#5c1a23]/20 bg-white hover:bg-[#f9eff0] text-[#5c1a23] cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]";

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

async function apiFetch(apiBase, path, { method = "GET", token = "", body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${apiBase}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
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

function RepeaterHeader({ title, index, total, onMoveUp, onMoveDown, onRemove }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#5c1a23]/12">
      <span className="font-cormorant font-bold text-[20px] leading-tight text-[#20090c]">{title}</span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          aria-label={`Move ${title} up`}
          className={BTN_ICON}
        >
          <ArrowUp size={16} />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          aria-label={`Move ${title} down`}
          className={BTN_ICON}
        >
          <ArrowDown size={16} />
        </button>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${title}`}
          className={`${BTN_ICON} text-[#8f1d27] hover:bg-[#fdecef]`}
        >
          <Trash size={16} />
        </button>
      </div>
    </div>
  );
}

function StringListEditor({ label, items = [], onChange, addLabel = "Add line", placeholder = "" }) {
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
          <div key={`${idx}-${list.length}`} className="flex items-center gap-1.5">
            <input
              type="text"
              aria-label={`${label} item ${idx + 1}`}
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
              aria-label={`Move ${label} item ${idx + 1} up`}
              className={BTN_ICON}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => onChange(moveArrayItem(list, idx, 1))}
              disabled={idx === list.length - 1}
              aria-label={`Move ${label} item ${idx + 1} down`}
              className={BTN_ICON}
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              onClick={() => onChange(list.filter((_, i) => i !== idx))}
              aria-label={`Delete ${label} item ${idx + 1}`}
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
  folder,
  legacyFolder,
  apiBase,
  token,
  accept = "image/*,video/mp4,video/webm",
  kind = "image",
  hint = "",
}) {
  const id = useId();
  const fileId = useId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const previewSrc = value ? resolveSiteMedia(value, legacyFolder) : "";

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!apiBase || !token) {
      setUploadError("Connect your Cloudflare Worker URL and log in to upload files to R2.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder || "uploads");
      const uploaded = await apiFetch(apiBase, "/api/admin/upload", {
        method: "POST",
        token,
        body: formData,
      });
      onChange(uploaded.url || uploaded.key);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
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
          placeholder="R2 key or https://... URL"
          onChange={(e) => onChange(e.target.value)}
          className={`${INPUT_CLASS} flex-1 min-w-0`}
        />
        <label
          htmlFor={fileId}
          className={`${BTN_SECONDARY} shrink-0 ${uploading ? "opacity-55 pointer-events-none" : ""}`}
        >
          <UploadSimple size={16} />
          <span>{uploading ? "Uploading..." : "Upload R2"}</span>
          <input id={fileId} type="file" accept={accept} onChange={handleFile} className="sr-only" />
        </label>
      </div>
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
      <SectionCard title="Hero Banner" description="Main headline, intro bio, CTA buttons, and showcase video or background.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={hero.eyebrow} onChange={(v) => setHero("eyebrow", v)} />
          <TextField label="Title" value={hero.title} onChange={(v) => setHero("title", v)} />
          <TextField label="Primary CTA Label" value={hero.primaryCtaLabel} onChange={(v) => setHero("primaryCtaLabel", v)} />
          <TextField label="Secondary CTA Label" value={hero.secondaryCtaLabel} onChange={(v) => setHero("secondaryCtaLabel", v)} />
          <TextField label="Language Highlight" value={hero.bioHighlight} onChange={(v) => setHero("bioHighlight", v)} />
          <TextField label="Updated Stamp" value={hero.updatedLabel} onChange={(v) => setHero("updatedLabel", v)} />
        </div>
        <TextField label="Bio Description" multiline rows={2} value={hero.bio} onChange={(v) => setHero("bio", v)} />
        <div className="grid grid-cols-1 gap-4">
          <MediaField
            label="Hero Background Image"
            value={hero.bgImage}
            onChange={(v) => setHero("bgImage", v)}
            folder="figma"
            apiBase={apiBase}
            token={token}
          />
          <MediaField
            label="Hero Showcase Video"
            value={hero.videoUrl}
            onChange={(v) => setHero("videoUrl", v)}
            folder="videos"
            apiBase={apiBase}
            token={token}
            kind="video"
            accept="video/mp4,video/webm"
          />
          <MediaField
            label="Video Poster Image"
            value={hero.posterUrl}
            onChange={(v) => setHero("posterUrl", v)}
            folder="videos"
            apiBase={apiBase}
            token={token}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Commission Status Tombstone"
        description="Toggle each commission category between Open and Closed in real time."
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {statusItems.map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3 flex flex-col gap-2"
            >
              <TextField
                label="Category Label"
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
                <span>{item.open ? "Open for Commissions" : "Currently Closed"}</span>
              </label>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Tombstone Title" value={status.tombstoneTitle} onChange={(v) => setStatus("tombstoneTitle", v)} />
          <TextField label="Response Time" value={status.responseTime} onChange={(v) => setStatus("responseTime", v)} />
          <TextField label="Badge Text (Open)" value={status.badgeOpen} onChange={(v) => setStatus("badgeOpen", v)} />
          <TextField label="Badge Text (Closed)" value={status.badgeClosed} onChange={(v) => setStatus("badgeClosed", v)} />
          <TextField label="Heading (Open)" value={status.headingOpen} onChange={(v) => setStatus("headingOpen", v)} />
          <TextField label="Heading (Closed)" value={status.headingClosed} onChange={(v) => setStatus("headingClosed", v)} />
        </div>
        <TextField label="Status Explanation Copy" multiline rows={3} value={status.description} onChange={(v) => setStatus("description", v)} />
      </SectionCard>

      <SectionCard
        title="My Work Carousel & Bento Grid"
        description="Portrait and landscape gallery keys or uploaded R2 URLs."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={myWork.eyebrow} onChange={(v) => setMyWork("eyebrow", v)} />
          <TextField label="Section Title" value={myWork.title} onChange={(v) => setMyWork("title", v)} />
        </div>
        <StringListEditor
          label="Portrait Artwork Keys / URLs"
          items={myWork.portraits}
          onChange={(v) => setMyWork("portraits", v)}
          addLabel="Add Portrait"
          placeholder="ayano or https://..."
        />
        <StringListEditor
          label="Landscape Artwork Keys / URLs"
          items={myWork.landscapes}
          onChange={(v) => setMyWork("landscapes", v)}
          addLabel="Add Landscape"
          placeholder="asher or https://..."
        />
      </SectionCard>

      <SectionCard
        title="Community Reviews"
        description="Leave items empty to hide the section automatically on Home."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={reviews.eyebrow} onChange={(v) => setReviews("eyebrow", v)} />
          <TextField label="Section Title" value={reviews.title} onChange={(v) => setReviews("title", v)} />
        </div>
        {reviewItems.map((rev, idx) => (
          <div key={`${rev.name || "rev"}-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-3">
            <RepeaterHeader
              title={rev.name || `Review #${idx + 1}`}
              index={idx}
              total={reviewItems.length}
              onMoveUp={() => setReviews("items", moveArrayItem(reviewItems, idx, -1))}
              onMoveDown={() => setReviews("items", moveArrayItem(reviewItems, idx, 1))}
              onRemove={() => setReviews("items", reviewItems.filter((_, i) => i !== idx))}
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <TextField
                label="Client Name"
                value={rev.name}
                onChange={(v) => {
                  const next = [...reviewItems];
                  next[idx] = { ...rev, name: v };
                  setReviews("items", next);
                }}
              />
              <TextField
                label="Source Label"
                value={rev.source}
                onChange={(v) => {
                  const next = [...reviewItems];
                  next[idx] = { ...rev, source: v };
                  setReviews("items", next);
                }}
              />
              <TextField
                label="Stars (1-5)"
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
              label="Client Avatar Image"
              value={rev.imageUrl || rev.file || ""}
              onChange={(v) => {
                const next = [...reviewItems];
                next[idx] = { ...rev, imageUrl: v };
                setReviews("items", next);
              }}
              folder="clients"
              legacyFolder="clients"
              apiBase={apiBase}
              token={token}
            />
            <TextField
              label="Quote"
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
                { file: "", imageUrl: "", name: "New Client", source: "VGEN Review", stars: 5, text: "" },
              ])
            }
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Add Review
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
        <span className="font-raleway font-semibold text-[12.5px] text-[#20090c]">Add-ons Calculator Items</span>
        <button
          type="button"
          onClick={() =>
            onChange([...addons, { id: `addon-${addons.length + 1}`, label: "New add-on", price: 50, priceLabel: "$50+ USD" }])
          }
          className="inline-flex items-center gap-1 min-h-9 px-2.5 py-1 rounded border border-[#5c1a23]/25 bg-white hover:bg-[#f9eff0] font-raleway font-semibold text-[12px] text-[#5c1a23] cursor-pointer"
        >
          <Plus size={14} /> Add Add-on
        </button>
      </div>
      {addons.map((addon, idx) => (
        <div key={`${addon.id}-${idx}`} className="grid grid-cols-1 md:grid-cols-[1.4fr_0.7fr_1fr_auto] gap-2 items-end bg-white p-2.5 rounded border border-[#5c1a23]/15">
          <TextField
            label="Label"
            value={addon.label}
            onChange={(v) => {
              const next = [...addons];
              next[idx] = { ...addon, label: v };
              onChange(next);
            }}
          />
          <TextField
            label="Estimate ($)"
            type="number"
            value={addon.price}
            onChange={(v) => {
              const next = [...addons];
              next[idx] = { ...addon, price: v };
              onChange(next);
            }}
          />
          <TextField
            label="Display Range"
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
            aria-label={`Remove ${addon.label}`}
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
      <SectionCard title="VTuber Models Section" description="Edit showcase image, tabs, tiers, base prices, and add-ons calculator.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={modelsSection.eyebrow} onChange={(v) => setModelsSection("eyebrow", v)} />
          <TextField label="Section Title" value={modelsSection.title} onChange={(v) => setModelsSection("title", v)} />
        </div>
        <MediaField
          label="Model Showcase Artwork"
          value={modelsSection.showcaseImage}
          onChange={(v) => setModelsSection("showcaseImage", v)}
          folder="figma"
          apiBase={apiBase}
          token={token}
        />

        {(models.content || []).map((pkg, idx) => (
          <div key={`${pkg.title}-${idx}`} className="rounded-xl border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-4">
            <h3 className="font-cormorant font-bold text-[23px] text-[#20090c] m-0">
              Package Tab {idx + 1}: {pkg.title}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <TextField label="Title" value={pkg.title} onChange={(v) => setModelPkg(idx, { ...pkg, title: v })} />
              <TextField label="Credit Line" value={pkg.credit} onChange={(v) => setModelPkg(idx, { ...pkg, credit: v })} />
              {!pkg.tiers && (
                <>
                  <TextField
                    label="Fullbody Price ($ USD)"
                    type="number"
                    value={pkg.fullbody}
                    onChange={(v) => setModelPkg(idx, { ...pkg, fullbody: v })}
                  />
                  <TextField
                    label="Halfbody Price ($ USD)"
                    type="number"
                    value={pkg.halfbody}
                    onChange={(v) => setModelPkg(idx, { ...pkg, halfbody: v })}
                  />
                </>
              )}
              <TextField
                label="Other Add-ons Text"
                value={pkg.addonsOther}
                onChange={(v) => setModelPkg(idx, { ...pkg, addonsOther: v })}
              />
              <TextField
                label="Price Updated Stamp"
                value={pkg.priceUpdated}
                onChange={(v) => setModelPkg(idx, { ...pkg, priceUpdated: v })}
              />
            </div>

            {pkg.tagline !== undefined && (
              <TextField label="Tagline" value={pkg.tagline} onChange={(v) => setModelPkg(idx, { ...pkg, tagline: v })} />
            )}

            {pkg.features && (
              <StringListEditor
                label="Included Features"
                items={pkg.features}
                onChange={(v) => setModelPkg(idx, { ...pkg, features: v })}
                addLabel="Add Feature"
              />
            )}

            {pkg.sharedArtFeatures && (
              <StringListEditor
                label="Shared Art Features (Art + Rig)"
                items={pkg.sharedArtFeatures}
                onChange={(v) => setModelPkg(idx, { ...pkg, sharedArtFeatures: v })}
                addLabel="Add Art Feature"
              />
            )}

            {pkg.tiers && (
              <div className="flex flex-col gap-3">
                <span className="font-raleway font-semibold text-[13px] text-[#20090c]">Rigging Tiers</span>
                {pkg.tiers.map((tier, tIdx) => (
                  <div key={tier.id || tIdx} className="rounded-lg border border-[#5c1a23]/20 bg-white p-3.5 flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <TextField
                        label="Code"
                        value={tier.code}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, code: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Tier Name"
                        value={tier.name}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, name: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Fullbody ($)"
                        type="number"
                        value={tier.fullbody}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, fullbody: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Halfbody ($)"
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
                        label="Tagline"
                        value={tier.tagline}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, tagline: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                      <TextField
                        label="Summary Chip"
                        value={tier.summary}
                        onChange={(v) => {
                          const next = [...pkg.tiers];
                          next[tIdx] = { ...tier, summary: v };
                          setModelPkg(idx, { ...pkg, tiers: next });
                        }}
                      />
                    </div>
                    <StringListEditor
                      label={`${tier.name} Features`}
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

            <TextField label="Pricing Note" multiline rows={2} value={pkg.note} onChange={(v) => setModelPkg(idx, { ...pkg, note: v })} />
            <AddonsEditor addons={pkg.addons} onChange={(v) => setModelPkg(idx, { ...pkg, addons: v })} />
          </div>
        ))}
      </SectionCard>

      <SectionCard title="Illustrations Pricing" description="Edit illustration showcase sample, scope notes, and tier rates.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={illustrationsSection.eyebrow} onChange={(v) => setIllusSection("eyebrow", v)} />
          <TextField label="Section Title" value={illustrationsSection.title} onChange={(v) => setIllusSection("title", v)} />
        </div>
        <MediaField
          label="Sample Illustration Artwork"
          value={illustrationsSection.sampleImage}
          onChange={(v) => setIllusSection("sampleImage", v)}
          folder="figma"
          apiBase={apiBase}
          token={token}
        />
        <TextField
          label="Delivery Note"
          multiline
          rows={2}
          value={illustrations.note}
          onChange={(v) => setIllusSection("illustrations", { ...illustrations, note: v })}
        />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {(illustrations.content || []).map((item, idx) => (
            <div key={item.id || idx} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3.5 flex flex-col gap-3">
              <h3 className="font-cormorant font-bold text-[22px] text-[#20090c] m-0">{item.title}</h3>
              <TextField label="Title" value={item.title} onChange={(v) => setIllusItem(idx, { ...item, title: v })} />
              <TextField label="Scope Description" value={item.scopeDesc} onChange={(v) => setIllusItem(idx, { ...item, scopeDesc: v })} />
              <TextField label="Price Range Label" value={item.rangeLabel} onChange={(v) => setIllusItem(idx, { ...item, rangeLabel: v })} />
              <TextField label="Extra Character Label" value={item.extraCharLabel} onChange={(v) => setIllusItem(idx, { ...item, extraCharLabel: v })} />
              <TextField label="Badge (optional)" value={item.badge || ""} onChange={(v) => setIllusItem(idx, { ...item, badge: v })} />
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
      <SectionCard title="Showcase Gallery Carousel" description="Videos and illustrations featured at the top of /portfolio.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={gallerySection.eyebrow} onChange={(v) => setGallery("eyebrow", v)} />
          <TextField label="Section Title" value={gallerySection.title} onChange={(v) => setGallery("title", v)} />
        </div>
        {slides.map((slide, idx) => (
          <div key={`${slide.label || "slide"}-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-3">
            <RepeaterHeader
              title={slide.label || `Slide #${idx + 1}`}
              index={idx}
              total={slides.length}
              onMoveUp={() => setGallery("slides", moveArrayItem(slides, idx, -1))}
              onMoveDown={() => setGallery("slides", moveArrayItem(slides, idx, 1))}
              onRemove={() => setGallery("slides", slides.filter((_, i) => i !== idx))}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FieldWrap id={`slide-type-${idx}`} label="Media Type">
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
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                </select>
              </FieldWrap>
              <TextField
                label="Accessible Label"
                value={slide.label}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...slide, label: v };
                  setGallery("slides", next);
                }}
              />
              <TextField
                label="Dimensions (W x H note: e.g. 1600)"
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
              label={slide.type === "video" ? "Video File" : "Image File"}
              value={slide.src}
              onChange={(v) => {
                const next = [...slides];
                next[idx] = { ...slide, src: v };
                setGallery("slides", next);
              }}
              folder={slide.type === "video" ? "videos" : "figma"}
              kind={slide.type === "video" ? "video" : "image"}
              apiBase={apiBase}
              token={token}
            />
            {slide.type === "video" && (
              <MediaField
                label="Poster Image"
                value={slide.poster || ""}
                onChange={(v) => {
                  const next = [...slides];
                  next[idx] = { ...slide, poster: v };
                  setGallery("slides", next);
                }}
                folder="videos"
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
            <Plus size={16} /> Add Slide
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Client Archive by Year" description="Add new clients, update portraits/HD sheets, or adjust headshot crop classes.">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow Prefix" value={clientsSection.eyebrowPrefix} onChange={(v) => setClientsCfg("eyebrowPrefix", v)} />
          <TextField label="Section Title" value={clientsSection.title} onChange={(v) => setClientsCfg("title", v)} />
          <TextField label="Subtitle" value={clientsSection.subtitle} onChange={(v) => setClientsCfg("subtitle", v)} />
          <TextField
            label="Expanded Years (comma-separated)"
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
              label="Filter Clients by Name or Year"
              value={clientFilter}
              onChange={setClientFilter}
              placeholder="e.g. 2026 or Kibbie"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              setClientsCfg("clients", [
                { year: new Date().getFullYear(), name: "New Client", file: "", imageUrl: "", hdUrl: "" },
                ...clients,
              ])
            }
            className={BTN_PRIMARY}
          >
            <Plus size={16} /> Add Client to Archive
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredClients.map(({ client, idx }) => (
            <div key={`${client.file || client.name}-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3.5 flex flex-col gap-3">
              <RepeaterHeader
                title={`${client.name || "Client"} (${client.year || ""})`}
                index={idx}
                total={clients.length}
                onMoveUp={() => setClientsCfg("clients", moveArrayItem(clients, idx, -1))}
                onMoveDown={() => setClientsCfg("clients", moveArrayItem(clients, idx, 1))}
                onRemove={() => setClientsCfg("clients", clients.filter((_, i) => i !== idx))}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <TextField
                  label="Client Name"
                  value={client.name}
                  onChange={(v) => {
                    const next = [...clients];
                    next[idx] = { ...client, name: v };
                    setClientsCfg("clients", next);
                  }}
                />
                <TextField
                  label="Year"
                  type="number"
                  value={client.year}
                  onChange={(v) => {
                    const next = [...clients];
                    next[idx] = { ...client, year: v };
                    setClientsCfg("clients", next);
                  }}
                />
                <TextField
                  label="Legacy Key / Zoom"
                  value={client.zoom || ""}
                  placeholder="Optional CSS crop"
                  onChange={(v) => {
                    const next = [...clients];
                    next[idx] = { ...client, zoom: v };
                    setClientsCfg("clients", next);
                  }}
                />
              </div>
              <MediaField
                label="Thumbnail Artwork"
                value={client.imageUrl || client.file || ""}
                onChange={(v) => {
                  const next = [...clients];
                  next[idx] = { ...client, imageUrl: v };
                  setClientsCfg("clients", next);
                }}
                folder="clients"
                legacyFolder="clients"
                apiBase={apiBase}
                token={token}
              />
              <MediaField
                label="Full-Res / HD Sheet (optional)"
                value={client.hdUrl || client.file || ""}
                onChange={(v) => {
                  const next = [...clients];
                  next[idx] = { ...client, hdUrl: v };
                  setClientsCfg("clients", next);
                }}
                folder="clients-hd"
                legacyFolder="clients-hd"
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
        title="Terms Header"
        description="Bullets support **bold** and [label](https://url) inline markdown links."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField label="Eyebrow" value={data.eyebrow} onChange={(v) => onChange({ ...data, eyebrow: v })} />
          <TextField label="Page Title" value={data.title} onChange={(v) => onChange({ ...data, title: v })} />
        </div>
        <TextField label="Disclaimer Intro" multiline rows={3} value={data.subtitle} onChange={(v) => onChange({ ...data, subtitle: v })} />
      </SectionCard>

      <SectionCard title="Policy Sections">
        {sections.map((sec, idx) => (
          <div key={sec.id || idx} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-4 flex flex-col gap-3">
            <RepeaterHeader
              title={sec.title || `Section #${idx + 1}`}
              index={idx}
              total={sections.length}
              onMoveUp={() => onChange({ ...data, sections: moveArrayItem(sections, idx, -1) })}
              onMoveDown={() => onChange({ ...data, sections: moveArrayItem(sections, idx, 1) })}
              onRemove={() => onChange({ ...data, sections: sections.filter((_, i) => i !== idx) })}
            />
            <TextField
              label="Section Heading"
              value={sec.title}
              onChange={(v) => {
                const next = [...sections];
                next[idx] = { ...sec, title: v, id: sec.id || slugify(v, `sec-${idx + 1}`) };
                onChange({ ...data, sections: next });
              }}
            />
            <StringListEditor
              label="Bullet Items"
              items={sec.items}
              onChange={(v) => {
                const next = [...sections];
                next[idx] = { ...sec, items: v };
                onChange({ ...data, sections: next });
              }}
              addLabel="Add Bullet"
              placeholder="❥ Policy point..."
            />
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...data,
                sections: [...sections, { id: `section-${sections.length + 1}`, title: "New Policy Section", items: ["❥ "] }],
              })
            }
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Add Policy Section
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
      <SectionCard title="Brand, Footer & Contact" description="Global email destination, footer text, and Contact Form copy.">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <TextField label="Brand Name" value={data.brandName} onChange={(v) => onChange({ ...data, brandName: v })} />
          <TextField label="Contact Email" type="email" value={data.contactEmail} onChange={(v) => onChange({ ...data, contactEmail: v })} />
          <TextField label="Footer Copyright" value={data.footerCopy} onChange={(v) => onChange({ ...data, footerCopy: v })} />
        </div>
        <TextField label="Contact Card Heading" value={contactSection.title} onChange={(v) => setContact("title", v)} />
        <TextField
          label="Description Field Helper Text"
          multiline
          rows={2}
          value={contactSection.descriptionHelp}
          onChange={(v) => setContact("descriptionHelp", v)}
        />
        <TextField
          label="References Helper Text"
          multiline
          rows={2}
          value={contactSection.referencesHelp}
          onChange={(v) => setContact("referencesHelp", v)}
        />
        <StringListEditor
          label="Contact Form Commission Type Options"
          items={data.commissionTypes}
          onChange={(v) => onChange({ ...data, commissionTypes: v })}
          addLabel="Add Option"
        />
      </SectionCard>

      <SectionCard title="Social Media Links" description="Shown in Hero and Footer across every page.">
        {socials.map((soc, idx) => (
          <div key={`${soc.name}-${idx}`} className="rounded-lg border border-[#5c1a23]/20 bg-[#f9f4f5] p-3.5 flex flex-col gap-3">
            <RepeaterHeader
              title={soc.name || `Social #${idx + 1}`}
              index={idx}
              total={socials.length}
              onMoveUp={() => onChange({ ...data, socials: moveArrayItem(socials, idx, -1) })}
              onMoveDown={() => onChange({ ...data, socials: moveArrayItem(socials, idx, 1) })}
              onRemove={() => onChange({ ...data, socials: socials.filter((_, i) => i !== idx) })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <TextField
                label="Platform Name"
                value={soc.name}
                onChange={(v) => {
                  const next = [...socials];
                  next[idx] = { ...soc, name: v };
                  onChange({ ...data, socials: next });
                }}
              />
              <FieldWrap id={`soc-icon-${idx}`} label="Icon">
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
                label="URL / mailto:"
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
            onClick={() => onChange({ ...data, socials: [...socials, { name: "Website", href: "https://", iconKey: "vgen" }] })}
            className={BTN_SECONDARY}
          >
            <Plus size={16} /> Add Social Link
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

export default function Admin() {
  const { sections, source, updatedAt, refreshContent, applyLocalSections } = useSiteContent();
  const [apiOverride, setApiOverride] = useState(() => {
    try {
      return window.sessionStorage.getItem(API_OVERRIDE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [showApiInput, setShowApiInput] = useState(false);
  const apiBase = (apiOverride || consts.cmsApiUrl()).trim().replace(/\/+$/u, "");
  const isCloudMode = Boolean(apiBase);

  const [token, setToken] = useState(() => {
    try {
      return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const [authChecked, setAuthChecked] = useState(!isCloudMode);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState("home");
  const [draft, setDraft] = useState(() => structuredClone(sections));
  const [dirtyTabs, setDirtyTabs] = useState({});
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const tab of TABS) {
        if (!dirtyTabs[tab.id]) {
          next[tab.id] = structuredClone(sections[tab.id]);
        }
      }
      return next;
    });
  }, [sections, dirtyTabs]);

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
          try {
            window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
          } catch {
            // ignore storage block
          }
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
    try {
      if (cleaned) window.sessionStorage.setItem(API_OVERRIDE_KEY, cleaned);
      else window.sessionStorage.removeItem(API_OVERRIDE_KEY);
    } catch {
      // ignore storage block
    }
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
      try {
        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      } catch {
        // ignore storage block
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid password.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setToken("");
    try {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore storage block
    }
  };

  const updateTabDraft = (tabId, nextValue) => {
    setDraft((prev) => ({ ...prev, [tabId]: nextValue }));
    setDirtyTabs((prev) => ({ ...prev, [tabId]: true }));
  };

  const handleSaveSection = async (sectionId = activeTab) => {
    setSaving(true);
    setBanner(null);
    try {
      if (isCloudMode && token) {
        const res = await apiFetch(apiBase, `/api/admin/content/${sectionId}`, {
          method: "PUT",
          token,
          body: { data: draft[sectionId] },
        });
        applyLocalSections({ ...draft });
        setDirtyTabs((prev) => ({ ...prev, [sectionId]: false }));
        setBanner({ type: "success", text: `Saved "${sectionId}" to Cloudflare D1 (${res.updatedAt || "now"}).` });
        await refreshContent();
      } else {
        applyLocalSections(draft);
        setDirtyTabs((prev) => ({ ...prev, [sectionId]: false }));
        setBanner({
          type: "success",
          text: `Applied "${sectionId}" in Live Preview mode. Configure VITE_CMS_API_URL to publish to Cloudflare.`,
        });
      }
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Could not save changes." });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedAllDefaults = async () => {
    if (!isCloudMode || !token) return;
    setSaving(true);
    setBanner(null);
    try {
      const payload = consts.defaultCmsSections();
      await apiFetch(apiBase, "/api/admin/content", {
        method: "PUT",
        token,
        body: { sections: payload },
      });
      setDraft(structuredClone(payload));
      applyLocalSections(payload);
      setDirtyTabs({});
      setBanner({ type: "success", text: "Seeded all 5 default sections into Cloudflare D1." });
      await refreshContent();
    } catch (err) {
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Failed to seed defaults." });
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
      setBanner({ type: "error", text: err instanceof Error ? err.message : "Failed to load history." });
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRestoreSnapshot = (entry) => {
    updateTabDraft(activeTab, structuredClone(entry.data));
    setHistoryOpen(false);
    setBanner({
      type: "success",
      text: `Loaded snapshot #${entry.id} into editor. Click "Save Section" to publish it live.`,
    });
  };

  return (
    <div className="min-h-dvh bg-[#f4e8ea] text-[#20090c] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#45141a] text-[#efe8e9] border-b border-[#efe8e9]/15 shadow-sm">
        <div className="w-full max-w-360 mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/favicon.svg" alt="" width={28} height={28} className="size-7 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-cormorant font-bold text-[24px] leading-none m-0 truncate">
                Mia Paprika CMS
              </h1>
              <p className="font-raleway text-[11.5px] text-[#efe8e9]/80 m-0 mt-0.5 truncate">
                {isCloudMode
                  ? `Cloudflare API: ${apiBase} (${source === "api" || source === "cms" ? "live D1" : "defaults"}${updatedAt ? ` · ${updatedAt}` : ""})`
                  : "Local Preview Mode (VITE_CMS_API_URL not set)"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-md bg-white/10 hover:bg-white/20 text-[#efe8e9] font-raleway font-semibold text-[12.5px] no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
            >
              <Eye size={15} /> View Site
            </Link>
            <button
              type="button"
              onClick={() => setShowApiInput((s) => !s)}
              className="inline-flex items-center min-h-11 px-3 rounded-md border border-[#efe8e9]/25 bg-transparent hover:bg-white/10 text-[#efe8e9] font-raleway font-semibold text-[12.5px] cursor-pointer transition-colors"
            >
              API URL
            </button>
            {isCloudMode && token && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 min-h-11 px-3 rounded-md border border-[#efe8e9]/25 bg-transparent hover:bg-white/10 text-[#efe8e9] font-raleway font-semibold text-[12.5px] cursor-pointer transition-colors"
              >
                <SignOut size={15} /> Log out
              </button>
            )}
          </div>
        </div>
        {showApiInput && (
          <div className="w-full max-w-360 mx-auto px-4 sm:px-8 pb-3 flex flex-wrap items-center gap-2">
            <label htmlFor="cms-api-override" className="sr-only">
              Cloudflare Worker API URL
            </label>
            <input
              id="cms-api-override"
              type="url"
              value={apiOverride}
              onChange={(e) => handleApiOverrideSave(e.target.value)}
              placeholder="https://miapaprika-cms-api.<subdomain>.workers.dev"
              className="flex-1 min-w-52 rounded-md border border-[#efe8e9]/30 bg-white px-3 py-2 font-raleway text-[13px] text-[#20090c]"
            />
            {apiOverride && (
              <button
                type="button"
                onClick={() => handleApiOverrideSave("")}
                className="min-h-10 px-3 rounded bg-white/15 hover:bg-white/25 text-[#efe8e9] font-raleway text-[12px] border-0 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-360 mx-auto px-4 sm:px-8 py-6">
        {!authChecked ? (
          <div className="max-w-md mx-auto mt-12 rounded-xl bg-white p-6 text-center shadow-xs border border-[#5c1a23]/15 font-raleway text-[14px]">
            Checking session...
          </div>
        ) : isCloudMode && !token ? (
          <div className="max-w-md mx-auto mt-10 rounded-xl bg-white p-6 sm:p-8 shadow-sm border border-[#5c1a23]/15 flex flex-col gap-4">
            <div>
              <h2 className="font-cormorant font-bold text-[30px] leading-tight text-[#20090c] m-0">
                Admin Sign In
              </h2>
              <p className="font-raleway text-[13.5px] text-[#5c484b] mt-1 mb-0">
                Enter your Mia Paprika CMS password to edit live sections and upload artwork to Cloudflare R2.
              </p>
            </div>
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <TextField
                label="Admin Password"
                type="password"
                value={password}
                onChange={setPassword}
                placeholder="Enter CMS password"
              />
              {authError && (
                <p role="alert" className="font-raleway text-[12.5px] text-[#8f1d27] bg-[#fdecef] px-3 py-2 rounded m-0">
                  {authError}
                </p>
              )}
              <button type="submit" disabled={authBusy || !password.trim()} className={BTN_PRIMARY}>
                {authBusy ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div role="tablist" aria-label="CMS sections" className="flex flex-wrap gap-2">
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
                          title="Unsaved changes"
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
                      <ClockCounterClockwise size={16} /> History
                    </button>
                    <button type="button" onClick={handleSeedAllDefaults} disabled={saving} className={BTN_SECONDARY}>
                      Seed Defaults
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const fresh = consts.defaultCmsSections()[activeTab];
                    updateTabDraft(activeTab, structuredClone(fresh));
                    setBanner({ type: "success", text: `Loaded built-in defaults for "${activeTab}". Save to apply.` });
                  }}
                  className={BTN_SECONDARY}
                >
                  Reset Tab
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveSection(activeTab)}
                  disabled={saving}
                  className={BTN_PRIMARY}
                >
                  <CloudArrowUp size={17} />
                  <span>{saving ? "Saving..." : isCloudMode ? "Save Section to Cloud" : "Apply Live Preview"}</span>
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
                <h2 className="font-cormorant font-bold text-[22px] m-0">
                  Saved History — {activeTab}
                </h2>
                {historyLoading ? (
                  <p className="font-raleway text-[13px] text-[#5c484b] m-0">Loading snapshots...</p>
                ) : historyItems.length === 0 ? (
                  <p className="font-raleway text-[13px] text-[#5c484b] m-0">No previous snapshots yet for this section.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {historyItems.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleRestoreSnapshot(entry)}
                        className={BTN_SECONDARY}
                      >
                        Restore #{entry.id} · {entry.createdAt || entry.savedAt}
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
    </div>
  );
}
