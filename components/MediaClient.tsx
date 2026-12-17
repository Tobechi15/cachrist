"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { useConfirm } from "@/components/ConfirmProvider";
import { deleteMedia } from "@/lib/actions/media";
import { errorMessage, toast, uploadImage } from "@/lib/client";
import { formatDate, MEDIA_TYPE_LABELS } from "@/lib/format";
import type { MediaType, MediaWithUsage } from "@/lib/types";

const TYPE_TABS: { value: "" | MediaType; label: string }[] = [
  { value: "", label: "All Media" },
  { value: "product", label: "Product Images" },
  { value: "category", label: "Category Images" },
  { value: "banner", label: "Homepage Banners" },
  { value: "branding", label: "Logo & Branding" },
  { value: "other", label: "Other" },
];

const MAX_DIMENSION: Record<MediaType, number> = {
  product: 1600,
  category: 1400,
  banner: 1800,
  branding: 700,
  other: 1600,
};

export function MediaClient({ items }: { items: MediaWithUsage[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"" | MediaType>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadType, setUploadType] = useState<MediaType>("product");
  const [uploadingLabel, setUploadingLabel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();

  const active = selectedId ? items.find((item) => item.id === selectedId) ?? null : null;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (uploadingLabel) return;
      if (active) setSelectedId(null);
      else if (uploadOpen) setUploadOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, uploadOpen, uploadingLabel]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { "": items.length };
    for (const type of Object.keys(MEDIA_TYPE_LABELS) as MediaType[]) map[type] = items.filter((item) => item.type === type).length;
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesType = !typeFilter || item.type === typeFilter;
      const matchesSearch = !q || item.name.toLowerCase().includes(q) || (item.usedIn.join(" ").toLowerCase().includes(q));
      return matchesType && matchesSearch;
    });
  }, [items, typeFilter, search]);

  const usedCount = items.filter((item) => item.used).length;

  function refresh() {
    startRefresh(() => router.refresh());
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setUploadingLabel(`Preparing ${list.length} image${list.length === 1 ? "" : "s"}…`);
    let uploaded = 0;
    for (let i = 0; i < list.length; i += 1) {
      try {
        await uploadImage(list[i], uploadType, {
          maxDimension: MAX_DIMENSION[uploadType],
          onProgress: (label) => setUploadingLabel(`${label} (${i + 1} of ${list.length})`),
        });
        uploaded += 1;
      } catch (error) {
        toast(errorMessage(error), "error");
        break;
      }
    }
    setUploadingLabel(null);
    if (uploaded > 0) {
      toast(`${uploaded} image${uploaded === 1 ? "" : "s"} uploaded to ${MEDIA_TYPE_LABELS[uploadType].toLowerCase()}.`);
      setUploadOpen(false);
      refresh();
    }
  }

  async function handleDelete(item: MediaWithUsage) {
    if (item.used) {
      toast("This image is still in use. Remove its references before deleting it.", "error");
      return;
    }
    const ok = await confirm({
      title: "Delete this image?",
      message: `“${item.name}” will be permanently removed from the Media Library${item.key ? " and your S3 bucket" : ""}. This action cannot be undone.`,
      confirmLabel: "Delete Image",
      danger: true,
      icon: "delete",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const result = await deleteMedia(item.id);
      if (!result.ok) {
        toast(result.error ?? "Could not delete the image.", "error");
        return;
      }
      toast(`“${item.name}” was deleted.`);
      setSelectedId(null);
      refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Assets"
        title="Media Library"
        subtitle="All product, category, banner and branding images in one place. Uploads are optimised in your browser and stored in your S3-compatible bucket."
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setUploadOpen(true)}>
            <Icon name="upload" />
            Upload Media
          </button>
        }
      />

      <section className="card">
        <div className="tabs" role="tablist" aria-label="Filter media by type">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              role="tab"
              aria-selected={typeFilter === tab.value}
              className={`tab ${typeFilter === tab.value ? "active" : ""}`}
              onClick={() => setTypeFilter(tab.value)}
            >
              {tab.label}
              <span className="tab-count">{counts[tab.value] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="toolbar">
          <div className="search-box">
            <Icon name="search" />
            <input
              className="input"
              type="search"
              placeholder="Search by file name or where it is used…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search media"
            />
          </div>
          <div className="flex items-center gap-8 flex-wrap" style={{ marginLeft: "auto" }}>
            <span className="badge badge-green">{usedCount} in use</span>
            <span className="badge badge-amber">{items.length - usedCount} unused</span>
            {isRefreshing ? <span className="small subtle">Refreshing…</span> : null}
          </div>
        </div>

        <div className="card-body" style={{ background: "var(--bg)", borderRadius: "0 0 var(--radius) var(--radius)" }}>
          {filtered.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={items.length === 0 ? "perm_media" : "search_off"}
                title={items.length === 0 ? "No media uploaded yet" : "No media matches these filters"}
                text={
                  items.length === 0
                    ? "Upload your first product image, category photo or homepage banner to get started."
                    : "Try a different search term or choose another media type."
                }
                action={
                  items.length === 0 ? (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setUploadOpen(true)}>
                      <Icon name="upload" />
                      Upload Media
                    </button>
                  ) : (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => { setSearch(""); setTypeFilter(""); }}>
                      Clear filters
                    </button>
                  )
                }
              />
            </div>
          ) : (
            <div className="media-grid">
              {filtered.map((item) => (
                <article className="media-card" key={item.id}>
                  <button type="button" className="media-thumb" onClick={() => setSelectedId(item.id)} aria-label={`Preview ${item.name}`}>
                    <img src={item.url} alt={item.name} loading="lazy" />
                    <span className="media-type-tag">{MEDIA_TYPE_LABELS[item.type]}</span>
                    <span className="media-used-tag">
                      <span className={`badge ${item.used ? "badge-green" : "badge-amber"}`}>{item.used ? "In Use" : "Unused"}</span>
                    </span>
                  </button>
                  <div className="media-body">
                    <div className="media-name" title={item.name}>{item.name}</div>
                    <div className="media-meta">{item.width} × {item.height} px · {item.sizeLabel}</div>
                  </div>
                  <div className="media-foot">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedId(item.id)}>
                      <Icon name="visibility" />
                      Preview
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => handleDelete(item)}
                      disabled={item.used || busy}
                      title={item.used ? "In use — remove references before deleting" : "Delete unused image"}
                    >
                      <Icon name="delete" />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {uploadOpen ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !uploadingLabel) setUploadOpen(false); }}>
          <div className="modal modal-md" role="dialog" aria-modal="true" aria-labelledby="upload-media-title">
            <div className="modal-head">
              <div>
                <h2 id="upload-media-title" className="modal-title">Upload Media</h2>
                <p className="modal-sub">Choose where the images will be used, then select one or more files.</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setUploadOpen(false)} disabled={uploadingLabel !== null} aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <div className="modal-body">
              <input
                id="media-upload-input"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                multiple
                className="sr-only"
                onChange={(event) => {
                  const files = event.target.files;
                  void handleUpload(files);
                  event.target.value = "";
                }}
              />
              <label className="field">
                <span className="field-label">Use Images For</span>
                <select className="select" value={uploadType} onChange={(event) => setUploadType(event.target.value as MediaType)} disabled={uploadingLabel !== null}>
                  {(Object.keys(MEDIA_TYPE_LABELS) as MediaType[]).map((type) => (
                    <option key={type} value={type}>{MEDIA_TYPE_LABELS[type]}</option>
                  ))}
                </select>
                <span className="field-hint">This determines the storage folder and how the image can be filtered in the library.</span>
              </label>

              <button
                type="button"
                className="upload-zone mt-16"
                style={{ width: "100%" }}
                onClick={() => document.getElementById("media-upload-input")?.click()}
                disabled={uploadingLabel !== null}
              >
                <Icon name={uploadingLabel ? "hourglass_top" : "cloud_upload"} />
                <strong>{uploadingLabel ?? "Click to choose images"}</strong>
                <span>JPG, PNG, WebP, AVIF or GIF. Up to 25 MB per file. Images are resized to a maximum of {MAX_DIMENSION[uploadType]}px and converted to WebP before upload.</span>
              </button>

              {uploadingLabel ? (
                <div className="inline-note mt-12" role="status">
                  <Icon name="cloud_upload" />
                  <span>{uploadingLabel} Please keep this window open.</span>
                </div>
              ) : null}

              <div className="inline-note mt-12">
                <Icon name="info" />
                <span>New uploads are marked <strong>Unused</strong> until they are attached to a product, category, webpage or logo. Only unused images can be deleted.</span>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setUploadOpen(false)} disabled={uploadingLabel !== null}>Close</button>
            </div>
          </div>
        </div>
      ) : null}

      {active ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setSelectedId(null); }}>
          <div className="modal modal-xl" role="dialog" aria-modal="true" aria-labelledby="media-preview-title">
            <div className="modal-head">
              <div style={{ minWidth: 0 }}>
                <h2 id="media-preview-title" className="modal-title" style={{ overflowWrap: "anywhere" }}>{active.name}</h2>
                <p className="modal-sub">Uploaded {formatDate(active.createdAt, true)}</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setSelectedId(null)} disabled={busy} aria-label="Close preview">
                <Icon name="close" />
              </button>
            </div>
            <div className="modal-body">
              <div className="media-detail">
                <div className="media-detail-preview">
                  <img src={active.url} alt={active.name} />
                </div>
                <div>
                  <div className="flex items-center gap-6 flex-wrap">
                    <span className="badge badge-navy">{MEDIA_TYPE_LABELS[active.type]}</span>
                    <span className={`badge ${active.used ? "badge-green" : "badge-amber"}`}>{active.used ? "In Use" : "Unused"}</span>
                  </div>
                  <div className="meta-list mt-12">
                    <div className="meta-row"><span>Dimensions</span><span className="mono">{active.width} × {active.height} px</span></div>
                    <div className="meta-row"><span>File size</span><span className="mono">{active.sizeLabel}</span></div>
                    <div className="meta-row"><span>Media type</span><span>{MEDIA_TYPE_LABELS[active.type]}</span></div>
                    <div className="meta-row"><span>Uploaded</span><span>{formatDate(active.createdAt, true)}</span></div>
                    <div className="meta-row"><span>Storage</span><span>{active.key ? "S3-compatible bucket" : "Imported seed asset"}</span></div>
                  </div>

                  {active.used ? (
                    <>
                      <div className="kpi-label mt-16 mb-8">Used In</div>
                      <div className="stack-sm">
                        {active.usedIn.map((usage) => (
                          <div key={usage} className="flex items-center gap-8 small">
                            <Icon name="link" style={{ fontSize: 16, color: "var(--blue)" }} />
                            <span>{usage}</span>
                          </div>
                        ))}
                      </div>
                      <div className="inline-note mt-16">
                        <Icon name="lock" />
                        <span>This image is in use. Remove it from the product, category or webpage listed above before deleting it.</span>
                      </div>
                    </>
                  ) : (
                    <div className="inline-note mt-16">
                      <Icon name="check_circle" />
                      <span>This image is not used anywhere. You can safely delete it from the library.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <button type="button" className="btn btn-outline" onClick={() => setSelectedId(null)} disabled={busy}>Close</button>
              {!active.used ? (
                <button type="button" className="btn btn-danger" onClick={() => handleDelete(active)} disabled={busy}>
                  {busy ? <span className="spinner" /> : <Icon name="delete" />}
                  {busy ? "Deleting…" : "Delete Image"}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
