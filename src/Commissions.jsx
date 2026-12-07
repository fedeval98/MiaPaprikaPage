import { useState } from "react";
import { CaretDown, MagnifyingGlassPlus, Minus, Plus } from "@phosphor-icons/react";
import { Navigation, GroupedTabs, ButtonPrimary, MyWork, ContactCTA, Footer, SectionDots, ImageLightbox } from "./shared.jsx";
import { useResolvedSection, resolveSiteMedia } from "./ContentContext.jsx";
import { DEFAULT_COMMISSIONS_SECTION } from "./defaults/commissionsDefaults.js";
import { consts } from "./Consts.js";

const formatUsd = (amount) => `$${amount.toLocaleString("en-US")} USD`;
const formatEstimateTotal = (total, hasExtras) => (hasExtras ? `Up to ${formatUsd(total)}+` : formatUsd(total));

function ScopeSwitch({ bodyType, onBodyTypeChange }) {
  return (
    <div
      role="group"
      aria-label="Model scope"
      className="inline-flex items-center rounded-full bg-[#efe8e9] border border-[#5c1a23]/25 p-0.5"
    >
      {[
        { key: "fullbody", label: "Fullbody" },
        { key: "halfbody", label: "Halfbody" },
      ].map(({ key, label }) => {
        const isSelected = bodyType === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onBodyTypeChange(key)}
            className={`min-h-11 md:min-h-8 px-3.5 py-1 rounded-full font-raleway font-semibold text-[12px] border-0 cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23] ${
              isSelected ? "bg-[#5c1a23] text-white" : "bg-transparent text-[#5c1a23] hover:bg-[#5c1a23]/10"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function FeatureColumns({ features }) {
  const mid = Math.ceil(features.length / 2);
  const cols = [features.slice(0, mid), features.slice(mid)];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 w-full items-start">
      {cols.map((col) => (
        <ul key={col[0] ?? "empty"} className="font-raleway list-none m-0 p-0 flex flex-col gap-1 text-[#2b1719]">
          {col.map((feat) => (
            <li key={feat} className="flex items-start gap-2 leading-[1.3] text-[12px] md:text-[12.5px] wrap-break-word">
              <span aria-hidden="true" className="mt-[0.42em] size-1.25 rotate-45 bg-[#5c1a23]/75 shrink-0" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

function PackageDetailsCard({ heading, tagline, features, note }) {
  return (
    <div className="rounded-xl bg-[#faf5f6] border border-[#5c1a23]/12 p-3 sm:p-3.5 flex flex-col gap-2">
      <div className="flex flex-col gap-0.5 pb-1.5 border-b border-[#5c1a23]/12">
        <h2 className="font-cormorant font-semibold text-[#20090c] text-[20px] sm:text-[22px] leading-tight m-0">
          {heading}
        </h2>
        <p className="font-raleway text-[#3a161b] text-[12px] sm:text-[12.5px] m-0">{tagline}</p>
      </div>
      <FeatureColumns features={features} />
      <p className="font-raleway italic leading-[1.35] text-[#5c1a23]/85 text-[11px] sm:text-[11.5px] m-0 pt-1.5 border-t border-[#5c1a23]/10">
        {note}
      </p>
    </div>
  );
}

function QuickEstimateDrawer({
  scopeLabel,
  summaryPrefix,
  estimateValue,
  addons,
  addonsOther,
  selectedAddons,
  onToggleAddon,
  panelId,
}) {
  const [addonsOpen, setAddonsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-[#5c1a23]/20 bg-white/90 px-3 sm:px-3.5 py-2.5 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="font-raleway uppercase tracking-[0.14em] text-[#5c1a23]/80 text-[10px] font-bold">
            Quick Estimate ({scopeLabel})
          </span>
          <span className="font-raleway text-[12.5px] sm:text-[13px] text-[#3a161b]">
            {summaryPrefix}:{" "}
            <strong className="text-[#20090c] text-[14px] sm:text-[15px]">{estimateValue}</strong>
          </span>
        </div>
        <button
          type="button"
          aria-expanded={addonsOpen}
          aria-controls={panelId}
          onClick={() => setAddonsOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 min-h-11 md:min-h-8.5 px-3 py-1 rounded-full border border-[#5c1a23]/30 bg-[#efe8e9]/70 hover:bg-[#5c1a23] text-[#5c1a23] hover:text-white font-raleway font-semibold text-[12px] cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]"
        >
          <span>Add-ons{selectedAddons.size > 0 ? ` (${selectedAddons.size})` : ""}</span>
          <CaretDown size={13} weight="bold" aria-hidden="true" className={`transition-transform duration-200 ${addonsOpen ? "rotate-180" : ""}`} />
        </button>
      </div>

      {addonsOpen && (
        <div id={panelId} className="pt-2 border-t border-[#5c1a23]/12 flex flex-col gap-2">
          <div className="flex flex-wrap gap-1.5">
            {addons.map((addon) => {
              const checked = selectedAddons.has(addon.id);
              return (
                <button
                  key={addon.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => onToggleAddon(addon.id)}
                  className={`min-h-11 md:min-h-7.5 px-2.5 py-1 rounded-full border font-raleway text-[11.5px] cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5c1a23] ${
                    checked
                      ? "bg-[#5c1a23] text-white border-[#5c1a23]"
                      : "bg-[#faf5f6] text-[#3a1016] border-[#5c1a23]/20 hover:border-[#5c1a23]/60"
                  }`}
                >
                  {checked ? "✓ " : "+ "}
                  {addon.label} ({addon.priceLabel})
                </button>
              );
            })}
          </div>
          {addonsOther && <p className="font-raleway text-[11px] text-[#5c1a23]/80 m-0">{addonsOther}</p>}
        </div>
      )}
    </div>
  );
}

function OptionCardGrid({ label, options, selectedKey, onSelect, colsClass = "sm:grid-cols-3", dark = false }) {
  return (
    <div role="group" aria-label={label} className={`grid grid-cols-1 ${colsClass} gap-2`}>
      {options.map((opt) => {
        const isSelected = opt.key === selectedKey;
        const containerClass = dark
          ? isSelected
            ? "bg-[#380d14] text-white border-[#9be0ff] shadow-[0_10px_24px_rgba(125,211,252,0.16)] focus-visible:outline-[#7dd3fc]"
            : "bg-white/6 text-[#efe8e9] border-[#efe8e9]/15 hover:border-[#efe8e9]/45 hover:bg-white/10 focus-visible:outline-[#7dd3fc]"
          : isSelected
            ? "bg-[#20090c] text-[#efe8e9] border-[#5c1a23] shadow-[0_10px_24px_rgba(32,9,12,0.18)] focus-visible:outline-[#7dd3fc]"
            : "bg-[#faf5f6] text-[#20090c] border-[#5c1a23]/20 hover:border-[#5c1a23]/60 hover:bg-white focus-visible:outline-[#5c1a23]";

        const codeClass = dark
          ? "text-[#9be0ff]"
          : isSelected
            ? "text-[#9be0ff]"
            : "text-[#5c1a23]/80";

        const badgeClass = dark
          ? isSelected
            ? "bg-[#7dd3fc] text-[#20090c]"
            : "bg-white/12 text-[#efe8e9]"
          : isSelected
            ? "bg-[#7dd3fc] text-[#20090c]"
            : "bg-[#5c1a23]/12 text-[#5c1a23]";

        const borderTopClass = dark
          ? isSelected
            ? "border-[#9be0ff]/30"
            : "border-[#efe8e9]/12"
          : isSelected
            ? "border-white/15"
            : "border-[#5c1a23]/12";

        const priceClass = dark
          ? "text-[#9be0ff]"
          : isSelected
            ? "text-[#9be0ff]"
            : "text-[#5c1a23]";

        const subClass = dark
          ? "text-[#efe8e9]/75"
          : isSelected
            ? "text-[#efe8e9]/80"
            : "text-[#3a161b]/75";

        return (
          <button
            key={opt.key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(opt.key)}
            className={`text-left rounded-xl p-2.5 sm:p-3 border border-solid cursor-pointer transition-all flex flex-col justify-between min-h-11 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 ${containerClass}`}
          >
            <div>
              <div className="flex items-center justify-between gap-1.5">
                <span className={`font-raleway text-[10px] uppercase tracking-[0.14em] font-semibold ${codeClass}`}>
                  ✧ {opt.code}
                </span>
                {opt.badge && (
                  <span className={`font-raleway text-[9.5px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wide ${badgeClass}`}>
                    {opt.badge}
                  </span>
                )}
              </div>
              <p className={`font-cormorant font-bold text-[20px] sm:text-[21px] leading-tight m-0 mt-0.5 ${dark ? "text-white" : ""}`}>
                {opt.title}
              </p>
            </div>
            <div className={`mt-1.5 pt-1.5 border-t ${borderTopClass}`}>
              <p className={`font-raleway font-bold text-[14px] m-0 ${priceClass}`}>{opt.price}</p>
              <p className={`font-raleway text-[11px] m-0 ${subClass}`}>{opt.subtitle}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function ArtOnlyPanel({ entry, bodyType, onBodyTypeChange, selectedAddons, onToggleAddon }) {
  const scopeOptions = [
    {
      key: "fullbody",
      code: "FULLBODY",
      title: "Full-Body Model",
      price: formatUsd(entry.fullbody),
      subtitle: "Complete full-length model PSD",
      badge: "Complete",
    },
    {
      key: "halfbody",
      code: "HALFBODY",
      title: "Half-Body Model",
      price: formatUsd(entry.halfbody),
      subtitle: "Waist-up / upper-body model PSD",
    },
  ];
  const basePrice = bodyType === "fullbody" ? entry.fullbody : entry.halfbody;
  const extrasTotal = entry.addons.reduce((sum, a) => (selectedAddons.has(a.id) ? sum + a.price : sum), 0);
  const estimatedTotal = basePrice + extrasTotal;
  const scopeLabel = bodyType === "fullbody" ? "Fullbody" : "Halfbody";

  return (
    <div className="flex flex-col gap-2.5 w-full text-left">
      <p className="font-raleway uppercase tracking-[0.16em] text-[#5c1a23]/80 text-[10.5px] sm:text-[11px] font-semibold m-0">
        ✦ LIVE2D MODEL ARTWORK
      </p>

      <OptionCardGrid
        label="Live2D Art Model Scopes"
        colsClass="sm:grid-cols-2"
        options={scopeOptions}
        selectedKey={bodyType}
        onSelect={onBodyTypeChange}
      />

      <PackageDetailsCard
        heading={`✧ ${entry.title} — ${scopeLabel}`}
        tagline={entry.tagline}
        features={entry.features}
        note={entry.note}
      />

      <QuickEstimateDrawer
        scopeLabel={scopeLabel}
        summaryPrefix={`Base${selectedAddons.size > 0 ? ` + ${selectedAddons.size} add-on${selectedAddons.size > 1 ? "s" : ""}` : ""}`}
        estimateValue={formatEstimateTotal(estimatedTotal, extrasTotal > 0)}
        addons={entry.addons}
        addonsOther={entry.addonsOther}
        selectedAddons={selectedAddons}
        onToggleAddon={onToggleAddon}
        panelId="art-addons-panel"
      />
    </div>
  );
}

function RigOnlyPanel({
  entry,
  tierId,
  onTierChange,
  bodyType,
  onBodyTypeChange,
  selectedAddons,
  onToggleAddon,
}) {
  const activeTier = entry.tiers.find((t) => t.id === tierId) ?? entry.tiers[0];
  const basePrice = bodyType === "fullbody" ? activeTier.fullbody : activeTier.halfbody;
  const extrasTotal = entry.addons.reduce((sum, a) => (selectedAddons.has(a.id) ? sum + a.price : sum), 0);
  const estimatedTotal = basePrice + extrasTotal;
  const scopeLabel = bodyType === "fullbody" ? "Fullbody" : "Halfbody";

  return (
    <div className="flex flex-col gap-2.5 w-full text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-raleway uppercase tracking-[0.16em] text-[#5c1a23]/80 text-[10.5px] sm:text-[11px] font-semibold m-0">
          ✦ {entry.title}
        </p>
        <ScopeSwitch bodyType={bodyType} onBodyTypeChange={onBodyTypeChange} />
      </div>

      <OptionCardGrid
        label="Live2D Rigging Tiers"
        options={entry.tiers.map((tier) => ({
          key: tier.id,
          code: tier.code,
          badge: tier.badge,
          title: tier.name,
          price: formatUsd(bodyType === "fullbody" ? tier.fullbody : tier.halfbody),
          subtitle: tier.summary,
        }))}
        selectedKey={tierId}
        onSelect={onTierChange}
      />

      <PackageDetailsCard
        heading={`✧ ${activeTier.code} — ${activeTier.name}`}
        tagline={activeTier.tagline}
        features={activeTier.features}
        note={entry.note}
      />

      <QuickEstimateDrawer
        scopeLabel={scopeLabel}
        summaryPrefix={`Base${selectedAddons.size > 0 ? ` + ${selectedAddons.size} add-on${selectedAddons.size > 1 ? "s" : ""}` : ""}`}
        estimateValue={formatEstimateTotal(estimatedTotal, extrasTotal > 0)}
        addons={entry.addons}
        addonsOther={entry.addonsOther}
        selectedAddons={selectedAddons}
        onToggleAddon={onToggleAddon}
        panelId="rig-addons-panel"
      />
    </div>
  );
}

function ArtRigPanel({
  entry,
  artEntry,
  rigEntry,
  tierId,
  onTierChange,
  bodyType,
  onBodyTypeChange,
  selectedAddons,
  onToggleAddon,
}) {
  const activeTier = rigEntry.tiers.find((t) => t.id === tierId) ?? rigEntry.tiers[0];
  const artBase = bodyType === "fullbody" ? artEntry.fullbody : artEntry.halfbody;
  const rigBase = bodyType === "fullbody" ? activeTier.fullbody : activeTier.halfbody;
  const basePrice = artBase + rigBase;
  const extrasTotal = entry.addons.reduce((sum, a) => (selectedAddons.has(a.id) ? sum + a.price : sum), 0);
  const estimatedTotal = basePrice + extrasTotal;
  const scopeSpec = entry.scopes[bodyType];
  const combinedFeatures = [scopeSpec.artFeature, ...entry.sharedArtFeatures, ...activeTier.features];

  return (
    <div className="flex flex-col gap-2.5 w-full text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-raleway uppercase tracking-[0.16em] text-[#5c1a23]/80 text-[10.5px] sm:text-[11px] font-semibold m-0">
          ✦ {entry.title} TIERS
        </p>
        <ScopeSwitch bodyType={bodyType} onBodyTypeChange={onBodyTypeChange} />
      </div>

      <OptionCardGrid
        label="Art and Rig Combined Tiers"
        options={rigEntry.tiers.map((tier) => {
          const rigPrice = bodyType === "fullbody" ? tier.fullbody : tier.halfbody;
          return {
            key: tier.id,
            code: `Art + ${tier.code}`,
            badge: tier.badge,
            title: tier.name,
            price: formatUsd(artBase + rigPrice),
            subtitle: `Art $${artBase.toLocaleString("en-US")} + Rig $${rigPrice.toLocaleString("en-US")}`,
          };
        })}
        selectedKey={tierId}
        onSelect={onTierChange}
      />

      <PackageDetailsCard
        heading={`✧ Art + Rig ${activeTier.code} (${activeTier.name}) — ${scopeSpec.label}`}
        tagline={scopeSpec.tagline}
        features={combinedFeatures}
        note={entry.note}
      />

      <QuickEstimateDrawer
        scopeLabel={`${scopeSpec.label} · ${activeTier.code}`}
        summaryPrefix={`Base${selectedAddons.size > 0 ? ` + ${selectedAddons.size} add-on${selectedAddons.size > 1 ? "s" : ""}` : ""}`}
        estimateValue={formatEstimateTotal(estimatedTotal, extrasTotal > 0)}
        addons={entry.addons}
        addonsOther={entry.addonsOther}
        selectedAddons={selectedAddons}
        onToggleAddon={onToggleAddon}
        panelId="bundle-addons-panel"
      />
    </div>
  );
}

function toggleSetValue(setter, id) {
  setter((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
}

function VtuberModels({ onSelectContact }) {
  const commSection = useResolvedSection("commissions", DEFAULT_COMMISSIONS_SECTION);
  const modelsSection = commSection.modelsSection;
  const [tab, setTab] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const modelTabs = modelsSection.models;
  const artEntry = modelTabs.content[0];
  const rigEntry = modelTabs.content[1];
  const bundleEntry = modelTabs.content[2];
  const [artBodyType, setArtBodyType] = useState("fullbody");
  const [rigBodyType, setRigBodyType] = useState("fullbody");
  const [bundleBodyType, setBundleBodyType] = useState("fullbody");
  const [rigTierId, setRigTierId] = useState(rigEntry.defaultTier ?? 2);
  const [bundleTierId, setBundleTierId] = useState(rigEntry.defaultTier ?? 2);
  const [artAddons, setArtAddons] = useState(() => new Set());
  const [rigAddons, setRigAddons] = useState(() => new Set());
  const [bundleAddons, setBundleAddons] = useState(() => new Set());
  const active = modelTabs.content[tab];
  const activeBodyType = tab === 0 ? artBodyType : tab === 1 ? rigBodyType : bundleBodyType;
  const isHalfbody = activeBodyType === "halfbody";
  const showcaseRaw = modelsSection.showcaseImage || "figma/comm-mia-full.webp";
  const showcaseArt = resolveSiteMedia(showcaseRaw);
  const showcaseSrcSet = consts.srcSet(showcaseRaw);

  const handleModelContact = () => {
    if (!onSelectContact) return;

    if (tab === 0) {
      const scopeLabel = artBodyType === "fullbody" ? "Fullbody" : "Halfbody";
      const basePrice = artBodyType === "fullbody" ? artEntry.fullbody : artEntry.halfbody;
      const chosenAddons = artEntry.addons.filter((a) => artAddons.has(a.id));
      const extrasTotal = chosenAddons.reduce((sum, a) => sum + a.price, 0);
      const estimatedTotal = basePrice + extrasTotal;
      const estimateStr = formatEstimateTotal(estimatedTotal, extrasTotal > 0);
      const addonsText = chosenAddons.length > 0 ? ` + ${chosenAddons.map((a) => a.label).join(", ")}` : "";
      const descriptionLines = [
        "Selected Package: Live2D Artwork (Art Only)",
        `Scope: ${scopeLabel} (${formatUsd(basePrice)})`,
        ...(chosenAddons.length > 0
          ? ["Add-ons:", ...chosenAddons.map((a) => `- ${a.label} (${a.priceLabel})`)]
          : []),
        `Estimated Total: ${estimateStr}`,
        "",
        "Message Details:",
      ];
      onSelectContact({
        key: Date.now(),
        commissionType: "Live2D Artwork",
        budget: estimateStr,
        subjectLabel: `Live2D Artwork (${scopeLabel})`,
        summary: `Live2D Artwork (Art Only) · ${scopeLabel} (${formatUsd(basePrice)})${addonsText} · Est. ${estimateStr}`,
        descriptionText: `${descriptionLines.join("\n")}\n`,
        details: [
          "Package: Art Only (PSD Model)",
          `Scope: ${scopeLabel} (${formatUsd(basePrice)})`,
          ...(chosenAddons.length > 0
            ? [`Add-ons: ${chosenAddons.map((a) => `${a.label} (${a.priceLabel})`).join(", ")}`]
            : []),
          `Estimated Total: ${estimateStr}`,
        ],
      });
      return;
    }

    if (tab === 1) {
      const scopeLabel = rigBodyType === "fullbody" ? "Fullbody" : "Halfbody";
      const tier = rigEntry.tiers.find((t) => t.id === rigTierId) ?? rigEntry.tiers[0];
      const basePrice = rigBodyType === "fullbody" ? tier.fullbody : tier.halfbody;
      const chosenAddons = rigEntry.addons.filter((a) => rigAddons.has(a.id));
      const extrasTotal = chosenAddons.reduce((sum, a) => sum + a.price, 0);
      const estimatedTotal = basePrice + extrasTotal;
      const estimateStr = formatEstimateTotal(estimatedTotal, extrasTotal > 0);
      const addonsText = chosenAddons.length > 0 ? ` + ${chosenAddons.map((a) => a.label).join(", ")}` : "";
      const descriptionLines = [
        `Selected Package: Live2D Rigging — ${tier.code} (${tier.name})`,
        `Scope: ${scopeLabel} (${formatUsd(basePrice)})`,
        ...(chosenAddons.length > 0
          ? ["Add-ons:", ...chosenAddons.map((a) => `- ${a.label} (${a.priceLabel})`)]
          : []),
        `Estimated Total: ${estimateStr}`,
        "",
        "Message Details:",
      ];
      onSelectContact({
        key: Date.now(),
        commissionType: "Live2D Rigging",
        budget: estimateStr,
        subjectLabel: `Live2D Rigging (${tier.code} ${tier.name} · ${scopeLabel})`,
        summary: `Live2D Rigging — ${tier.code} (${tier.name}) · ${scopeLabel} (${formatUsd(basePrice)})${addonsText} · Est. ${estimateStr}`,
        descriptionText: `${descriptionLines.join("\n")}\n`,
        details: [
          `Tier: ${tier.code} — ${tier.name}`,
          `Scope: ${scopeLabel} (${formatUsd(basePrice)})`,
          ...(chosenAddons.length > 0
            ? [`Add-ons: ${chosenAddons.map((a) => `${a.label} (${a.priceLabel})`).join(", ")}`]
            : []),
          `Estimated Total: ${estimateStr}`,
        ],
      });
      return;
    }

    const tier = rigEntry.tiers.find((t) => t.id === bundleTierId) ?? rigEntry.tiers[0];
    const scopeLabel = bundleBodyType === "fullbody" ? "Fullbody" : "Halfbody";
    const artBase = bundleBodyType === "fullbody" ? artEntry.fullbody : artEntry.halfbody;
    const rigBase = bundleBodyType === "fullbody" ? tier.fullbody : tier.halfbody;
    const basePrice = artBase + rigBase;
    const chosenAddons = bundleEntry.addons.filter((a) => bundleAddons.has(a.id));
    const extrasTotal = chosenAddons.reduce((sum, a) => sum + a.price, 0);
    const estimatedTotal = basePrice + extrasTotal;
    const estimateStr = formatEstimateTotal(estimatedTotal, extrasTotal > 0);
    const addonsText = chosenAddons.length > 0 ? ` + ${chosenAddons.map((a) => a.label).join(", ")}` : "";
    const descriptionLines = [
      `Selected Package: Live2D Artwork + Rigging — Art + ${tier.code} (${tier.name})`,
      `Scope: ${scopeLabel} (${formatUsd(artBase)} Art + ${formatUsd(rigBase)} Rig = ${formatUsd(basePrice)})`,
      ...(chosenAddons.length > 0
        ? ["Add-ons:", ...chosenAddons.map((a) => `- ${a.label} (${a.priceLabel})`)]
        : []),
      `Estimated Total: ${estimateStr}`,
      "",
      "Message Details:",
    ];
    onSelectContact({
      key: Date.now(),
      commissionType: "Live2D Artwork + Rigging",
      budget: estimateStr,
      subjectLabel: `Live2D Art + Rig (${tier.code} ${tier.name} · ${scopeLabel})`,
      summary: `Live2D Art + Rig — ${tier.code} (${tier.name}) · ${scopeLabel} (${formatUsd(basePrice)})${addonsText} · Est. ${estimateStr}`,
      descriptionText: `${descriptionLines.join("\n")}\n`,
      details: [
        `Package: Art + Rig (${tier.code} — ${tier.name})`,
        `Scope: ${scopeLabel} (${formatUsd(artBase)} Art + ${formatUsd(rigBase)} Rig)`,
        ...(chosenAddons.length > 0
          ? [`Add-ons: ${chosenAddons.map((a) => `${a.label} (${a.priceLabel})`).join(", ")}`]
          : []),
        `Estimated Total: ${estimateStr}`,
      ],
    });
  };

  return (
    <section
      id="vtuber-models"
      className="relative w-full overflow-hidden max-md:snap-start min-h-[calc(100dvh-60px)] md:min-h-[min(calc(100dvh-76px),920px)] flex items-start md:items-center"
    >
      <img alt="" width={1920} height={848} fetchPriority="high" decoding="sync" className="absolute inset-0 size-full object-cover" src={consts.media("figma/comm-hero-bg.webp")} />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(92,26,35,0.08),transparent_65%)] pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-360 2xl:max-w-400 mx-auto px-4 sm:px-6 md:px-10 lg:px-14 2xl:px-18 pt-4 pb-6 md:py-4 lg:py-5 flex flex-col md:flex-row items-center justify-center gap-5 md:gap-8 lg:gap-12 2xl:gap-18">
        <div className="flex flex-col gap-2.5 md:gap-3 items-center text-center md:items-start md:text-left w-full md:w-[56%] lg:max-w-162 2xl:max-w-178">
          <header className="flex flex-col gap-1 items-center md:items-start w-full">
            <p className="font-raleway uppercase tracking-[0.2em] text-[#5c1a23]/80 text-[10.5px] sm:text-[11px] m-0">
              {modelsSection.eyebrow}
            </p>
            <h1 className="font-cormorant font-normal leading-[1.05] text-[#20090c] text-[36px] sm:text-[40px] lg:text-[44px] 2xl:text-[54px] m-0">
              {modelsSection.title}
            </h1>
            <div aria-hidden="true" className="flex items-center gap-3 w-32 mt-0.5">
              <span className="h-px flex-1 bg-[#5c1a23]/40" />
              <span className="size-1.5 rotate-45 bg-[#5c1a23]/75 shrink-0" />
              <span className="h-px flex-1 bg-[#5c1a23]/40 md:hidden" />
            </div>
          </header>

          <div className="w-full rounded-2xl bg-white/80 backdrop-blur-sm border border-[#5c1a23]/12 p-4 sm:p-5 shadow-[0_12px_36px_rgba(32,9,12,0.07)] flex flex-col gap-2.5 md:gap-3">
            <GroupedTabs items={modelTabs.labels} active={tab} onChange={setTab} className="mx-auto md:mx-0 max-w-full sm:max-w-108" />

            <div className="w-full pt-2 border-t border-[#5c1a23]/12">
              {tab === 0 && (
                <ArtOnlyPanel
                  entry={artEntry}
                  bodyType={artBodyType}
                  onBodyTypeChange={setArtBodyType}
                  selectedAddons={artAddons}
                  onToggleAddon={(id) => toggleSetValue(setArtAddons, id)}
                />
              )}
              {tab === 1 && (
                <RigOnlyPanel
                  entry={rigEntry}
                  tierId={rigTierId}
                  onTierChange={setRigTierId}
                  bodyType={rigBodyType}
                  onBodyTypeChange={setRigBodyType}
                  selectedAddons={rigAddons}
                  onToggleAddon={(id) => toggleSetValue(setRigAddons, id)}
                />
              )}
              {tab === 2 && (
                <ArtRigPanel
                  entry={bundleEntry}
                  artEntry={artEntry}
                  rigEntry={rigEntry}
                  tierId={bundleTierId}
                  onTierChange={setBundleTierId}
                  bodyType={bundleBodyType}
                  onBodyTypeChange={setBundleBodyType}
                  selectedAddons={bundleAddons}
                  onToggleAddon={(id) => toggleSetValue(setBundleAddons, id)}
                />
              )}
            </div>

            <div className="pt-2.5 border-t border-[#5c1a23]/12 flex flex-col sm:flex-row items-center justify-between gap-2">
              <ButtonPrimary
                label="Contact"
                dark
                onClick={handleModelContact}
                sizeClass="h-11 px-7 w-full sm:w-44 text-[15.5px]"
              />
              {active.priceUpdated && (
                <p className="font-raleway leading-[1.3] text-[#5c1a23]/80 text-[12px] m-0 text-center sm:text-right">
                  {active.priceUpdated}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Framed character showcase */}
        <div className="flex flex-col gap-2 items-center w-full md:flex-1 lg:max-w-136 2xl:max-w-164">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="group relative h-80 sm:h-92 md:h-[min(calc(100dvh-165px),540px)] w-full rounded-2xl overflow-hidden border border-[#5c1a23]/30 bg-radial from-[#4b121a] via-[#26090d] to-[#150406] shadow-[0_24px_56px_rgba(32,9,12,0.28)] cursor-zoom-in p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5c1a23]"
          >
            <span className="sr-only">Inspect Mia Paprika Live2D model artwork in full view</span>
            <div
              className="absolute inset-0 transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{
                transformOrigin: "50% 4%",
                transform: isHalfbody ? "scale(1.82)" : "scale(1)",
              }}
            >
              <img
                alt={isHalfbody ? "Mia Paprika Live2D model artwork (Halfbody preview)" : "Mia Paprika Live2D model artwork (Fullbody)"}
                width={1400}
                height={1428}
                fetchPriority="high"
                decoding="sync"
                className="size-full object-contain object-center p-2.5 sm:p-4 transition-transform duration-300 group-hover:scale-[1.02]"
                src={showcaseArt}
                srcSet={showcaseSrcSet}
                sizes="(max-width: 767px) 320px, 900px"
              />
            </div>
            <span
              aria-hidden="true"
              className="absolute top-3 left-3 inline-flex items-center rounded-full bg-[#1a0508]/80 backdrop-blur-sm border border-[#efe8e9]/20 px-3 py-1 font-raleway font-semibold text-[11px] uppercase tracking-[0.12em] text-[#9be0ff]"
            >
              {isHalfbody ? "Halfbody Crop" : "Fullbody View"}
            </span>
            <span
              aria-hidden="true"
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#1a0508]/80 backdrop-blur-sm border border-[#efe8e9]/20 px-3 py-1 font-raleway text-[12px] text-[#efe8e9]/90 opacity-85 group-hover:opacity-100 transition-opacity"
            >
              <MagnifyingGlassPlus size={14} weight="bold" />
              <span>Expand</span>
            </span>
          </button>
          <p className="inline-flex items-center rounded-full bg-white/80 backdrop-blur-xs border border-[#5c1a23]/15 px-4 py-1 font-raleway font-medium text-[#3a1016] text-[12.5px] sm:text-[13px] text-center m-0 shadow-xs">
            {active.credit}
          </p>
        </div>
      </div>

      {lightboxOpen && (
        <ImageLightbox
          items={[{ src: showcaseArt, alt: "Mia Paprika Live2D model artwork", caption: active.credit }]}
          index={0}
          onClose={() => setLightboxOpen(false)}
          onNav={() => {}}
        />
      )}
    </section>
  );
}

function Illustrations({ onSelectContact }) {
  const commSection = useResolvedSection("commissions", DEFAULT_COMMISSIONS_SECTION);
  const illusSection = commSection.illustrationsSection;
  const [tab, setTab] = useState(0);
  const [extraChars, setExtraChars] = useState(0);
  const illusTabs = illusSection.illustrations;
  const active = illusTabs.content[tab];
  const sampleRaw = illusSection.sampleImage || "figma/comm-reward4.webp";
  const sampleImage = resolveSiteMedia(sampleRaw);
  const sampleSrcSet = consts.srcSet(sampleRaw);
  const maxEstimate = active.maxPrice + extraChars * active.extraCharPrice;
  const estimateStr = `${formatUsd(maxEstimate)}+`;

  const handleIllustrationContact = () => {
    if (!onSelectContact) return;
    const extrasText = extraChars > 0 ? ` + ${extraChars} extra character${extraChars > 1 ? "s" : ""}` : "";
    const descriptionLines = [
      `Selected Package: Illustration — ${active.title} (${active.scopeDesc}, ${active.rangeLabel})`,
      ...(extraChars > 0
        ? [`Add-on: ${extraChars} Extra character${extraChars > 1 ? "s" : ""} (${active.extraCharLabel} each)`]
        : []),
      `Estimated Max Budget: Up to ${estimateStr}`,
      "",
      "Message Details:",
    ];
    onSelectContact({
      key: Date.now(),
      commissionType: "Illustration",
      budget: `Up to ${estimateStr}`,
      subjectLabel: `Illustration (${active.title}${extrasText})`,
      summary: `Illustration — ${active.title} (${active.rangeLabel})${extrasText} · Est. up to ${estimateStr}`,
      descriptionText: `${descriptionLines.join("\n")}\n`,
      details: [
        `Scope: ${active.title} (${active.scopeDesc})`,
        `Base range: ${active.rangeLabel}`,
        ...(extraChars > 0 ? [`Extra characters: ${extraChars} (${active.extraCharLabel} each)`] : []),
        `Max estimate: Up to ${estimateStr}`,
      ],
    });
  };

  return (
    <section
      id="illustrations"
      className="relative w-full overflow-hidden max-md:snap-start min-h-[calc(100dvh-60px)] md:min-h-[min(calc(100dvh-76px),880px)] flex items-start md:items-center bg-linear-to-b from-[#2e090f] via-[#21060a] to-[#160306]"
    >
      <img alt="" width={1920} height={933} loading="lazy" className="absolute inset-0 size-full object-cover opacity-55" src={consts.media("figma/comm-illus-bg.webp")} srcSet={consts.srcSet("figma/comm-illus-bg.webp")} sizes="100vw" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(138,34,48,0.22),transparent_70%)] pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-360 2xl:max-w-400 mx-auto px-4 sm:px-6 md:px-12 lg:px-18 py-4 md:py-5 flex flex-col items-center gap-4 md:gap-5">
        <header className="flex flex-col items-center text-center gap-1">
          <p className="font-raleway uppercase tracking-[0.2em] text-[#efe8e9]/70 text-[10.5px] sm:text-[11px] m-0">
            {illusSection.eyebrow}
          </p>
          <h2 className="font-cormorant font-normal leading-[1.08] text-[#efe8e9] text-[30px] md:text-[38px] lg:text-[44px] m-0">
            {illusSection.title}
          </h2>
          <div aria-hidden="true" className="flex items-center gap-3 w-32 mt-0.5">
            <span className="h-px flex-1 bg-[#efe8e9]/35" />
            <span className="size-1.5 rotate-45 bg-[#efe8e9]/75 shrink-0" />
            <span className="h-px flex-1 bg-[#efe8e9]/35" />
          </div>
        </header>

        <div className="flex flex-col md:flex-row items-center justify-center gap-5 md:gap-10 lg:gap-14 xl:gap-20 w-full">
          {/* Oval-framed art sized at max zoom (2.3x) so transitions downscale instead of upscaling pixelation */}
          <div className="relative shrink-0 w-52 h-68 sm:w-60 sm:h-80 md:w-[min(276px,39dvh)] md:h-[min(368px,52dvh)] lg:w-[min(324px,43.5dvh)] lg:h-[min(432px,58dvh)] border-[5px] border-[#efe8e9]/85 border-solid rounded-[265.5px] overflow-hidden shadow-[0_24px_56px_rgba(0,0,0,0.55)] ring-1 ring-[#efe8e9]/20">
            <img
              alt={`${active.title} illustration sample`}
              width={4096}
              height={2304}
              loading="lazy"
              className="absolute w-[230%] h-[230%] left-[-71.89%] top-[-15.6%] max-w-none object-cover transition-transform duration-500 motion-reduce:transition-none"
              style={active.artStyle}
              src={sampleImage}
              srcSet={sampleSrcSet}
              sizes="(max-width: 767px) 750px, 1100px"
            />
          </div>

          <div className="w-full md:flex-1 md:max-w-146 rounded-2xl bg-[#1a0508]/65 backdrop-blur-sm border border-[#efe8e9]/18 p-4 sm:p-5.5 shadow-[0_18px_48px_rgba(0,0,0,0.45)] flex flex-col gap-3 items-stretch text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-raleway uppercase tracking-[0.16em] text-[#efe8e9]/75 text-[10.5px] sm:text-[11px] font-semibold m-0">
                ✦ ILLUSTRATION SCOPES
              </p>
              <span className="font-raleway text-[11px] text-[#9be0ff]/90">
                PNG + Transparent version
              </span>
            </div>

            <OptionCardGrid
              dark
              label="Illustration Scope Options"
              options={illusTabs.content.map((item, i) => ({
                key: i,
                code: item.title,
                badge: item.badge,
                title: item.scopeDesc,
                price: item.rangeLabel,
                subtitle: `Extra char: ${item.extraCharLabel}`,
              }))}
              selectedKey={tab}
              onSelect={setTab}
            />

            <div className="rounded-xl bg-white/6 border border-[#efe8e9]/12 p-3 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-1 pb-1.5 border-b border-[#efe8e9]/12">
                <h3 className="font-cormorant font-semibold text-white text-[22px] sm:text-[24px] leading-tight m-0">
                  ✧ {active.title} — {active.scopeDesc}
                </h3>
                <span className="font-raleway font-bold text-[13px] text-[#9be0ff]">{active.rangeLabel}</span>
              </div>
              <p className="font-raleway leading-[1.4] text-[#efe8e9]/85 text-[12.5px] sm:text-[13px] m-0">
                {illusTabs.note}
              </p>
            </div>

            {/* Dark Quick Estimate & Extra Character stepper */}
            <div className="rounded-xl bg-white/8 border border-[#efe8e9]/18 px-3 sm:px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-col">
                <span className="font-raleway uppercase tracking-[0.14em] text-[#9be0ff]/90 text-[10px] font-bold">
                  Quick Estimate ({active.title})
                </span>
                <span className="font-raleway text-[12.5px] sm:text-[13px] text-[#efe8e9]/90">
                  Max base{extraChars > 0 ? ` + ${extraChars} extra` : ""}:{" "}
                  <strong className="text-white text-[14.5px] sm:text-[15.5px]">Up to {estimateStr}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-raleway text-[11.5px] text-[#efe8e9]/85">
                  Extra character ({active.extraCharLabel})
                </span>
                <div className="inline-flex items-center rounded-full bg-[#1a0508]/80 border border-[#efe8e9]/25 p-0.5">
                  <button
                    type="button"
                    aria-label="Decrease extra characters"
                    disabled={extraChars <= 0}
                    onClick={() => setExtraChars((c) => Math.max(0, c - 1))}
                    className="size-10 md:size-7 rounded-full inline-flex items-center justify-center text-[#efe8e9] hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer border-0 bg-transparent transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[#7dd3fc]"
                  >
                    <Minus size={13} weight="bold" aria-hidden="true" />
                  </button>
                  <span className="min-w-6 text-center font-raleway font-bold text-[13px] text-white" aria-live="polite">
                    {extraChars}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase extra characters"
                    disabled={extraChars >= 5}
                    onClick={() => setExtraChars((c) => Math.min(5, c + 1))}
                    className="size-10 md:size-7 rounded-full inline-flex items-center justify-center text-[#efe8e9] hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer border-0 bg-transparent transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[#7dd3fc]"
                  >
                    <Plus size={13} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-0.5 flex flex-col sm:flex-row items-center justify-between gap-2">
              <ButtonPrimary
                label="Contact"
                onClick={handleIllustrationContact}
                sizeClass="h-11 px-7 w-full sm:w-44 text-[15.5px]"
              />
              <span className="font-raleway text-[11.5px] text-[#efe8e9]/70 text-center sm:text-right">
                Select scope &amp; extras to prefill your request
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Commissions() {
  const [contactPrefill, setContactPrefill] = useState(null);

  return (
    <div className="relative">
      <Navigation />
      <SectionDots sections={consts.sections("commissions")} />
      <main id="main-content">
        <VtuberModels onSelectContact={setContactPrefill} />
        <Illustrations onSelectContact={setContactPrefill} />
        <MyWork />
        <ContactCTA prefill={contactPrefill} onClearPrefill={() => setContactPrefill(null)} />
      </main>
      <Footer />
    </div>
  );
}
