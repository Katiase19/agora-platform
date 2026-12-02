import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Download, Share2, Check, FileText, Calendar, User, Eye, Trash2, BookOpen } from "lucide-react";
import type { ResourceResponse } from "../types/forum";
import { deleteResource, getResourceById, getResources, openResourceDownload } from "../api/resourceApi";
import { fileUrl, getErrorMessage } from "../api/config";
import { useAuth } from "../api/AuthContext";
import ResourceCard from "../components/ResourceCard";
import { RESOURCE_TYPE_COLORS, RESOURCE_TYPE_LABELS, formatDate } from "../utils/format";

const PREVIEWABLE_IMAGES = ["PNG", "JPG", "JPEG", "GIF", "WEBP"];
const PREVIEWABLE_DOCS = ["PDF", "TXT"];

function ResourceDetail() {
  const { id } = useParams();
  const resourceId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [resource, setResource] = useState<ResourceResponse | null>(null);
  const [related, setRelated] = useState<ResourceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getResourceById(resourceId)
      .then((r) => {
        if (cancelled) return;
        setResource(r);
        setError("");
        getResources()
          .then((all) => {
            if (!cancelled) {
              setRelated(all.filter((x) => x.courseCode === r.courseCode && x.id !== r.id).slice(0, 3));
            }
          })
          .catch(() => setRelated([]));
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err, "Could not load this resource.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [resourceId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <p className="sr-only">Loading resource...</p>
        <div className="bg-card border border-border rounded-2xl p-6 animate-pulse flex gap-5">
          <div className="w-24 h-24 bg-muted rounded-xl" />
          <div className="flex-1 space-y-3">
            <div className="h-4 bg-muted rounded w-32" />
            <div className="h-5 bg-muted rounded w-2/3" />
            <div className="h-3 bg-muted rounded w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8">
        <p className="text-destructive">{error || "Resource not found."}</p>
        <Link to="/resources" className="text-accent underline">
          Back to Resources
        </Link>
      </div>
    );
  }

  const r = resource;
  const color = RESOURCE_TYPE_COLORS[r.resourceType] ?? RESOURCE_TYPE_COLORS.OTHER;
  const fileType = (r.fileType || "").toUpperCase();
  const url = fileUrl(r.fileUrl);
  const canDelete = user && (user.id === r.uploaderId || user.role === "MODERATOR" || user.role === "ADMIN");

  function handleDownload() {
    setActionError("");
    openResourceDownload(r)
      .then(() => setResource((cur) => (cur ? { ...cur, downloadCount: cur.downloadCount + 1 } : cur)))
      .catch((err) => setActionError(getErrorMessage(err, "Download failed.")));
  }

  function handleDelete() {
    if (!window.confirm(`Delete "${r.title}"? This cannot be undone.`)) return;
    deleteResource(r.id)
      .then(() => navigate("/resources"))
      .catch((err) => setActionError(getErrorMessage(err, "Could not delete the resource.")));
  }

  function handleShare() {
    navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => undefined);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <Link
        to="/resources"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ChevronLeft size={16} /> Back to Resources
      </Link>

      <div className="space-y-6">
        {/* Header card */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row gap-5">
            <div className="w-24 h-24 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}1f` }}>
              <FileText size={40} style={{ color }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: `${color}26`, color }}>
                      {RESOURCE_TYPE_LABELS[r.resourceType] ?? r.resourceType}
                    </span>
                    <Link
                      to={`/resources?course=${encodeURIComponent(r.courseCode)}`}
                      className="bg-secondary text-secondary-foreground text-xs px-2.5 py-1 rounded-full font-medium hover:bg-accent/15"
                    >
                      {r.courseCode}
                    </Link>
                    {r.semester && (
                      <span className="bg-secondary text-secondary-foreground text-xs px-2.5 py-1 rounded-full">{r.semester}</span>
                    )}
                  </div>
                  <h1 className="text-foreground leading-snug text-xl font-bold">{r.title}</h1>
                  {r.courseName && <p className="text-sm text-muted-foreground mt-0.5">{r.courseName}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleShare}
                    title={copied ? "Link copied" : "Copy link"}
                    aria-label="Copy link"
                    className="p-2 rounded-lg border border-border text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {copied ? <Check size={16} /> : <Share2 size={16} />}
                  </button>
                  {canDelete && (
                    <button
                      onClick={handleDelete}
                      title="Delete resource"
                      aria-label="Delete resource"
                      className="p-2 rounded-lg border border-border text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1.5">
                  <User size={14} /> {r.uploaderName}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar size={14} /> Uploaded {formatDate(r.createdAt)}
                </span>
                <span className="flex items-center gap-1.5">
                  <FileText size={14} /> {fileType || "File"}
                  {r.year ? ` · ${r.year}` : ""}
                </span>
              </div>

              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1.5">
                  <Download size={14} /> {r.downloadCount.toLocaleString()} downloads
                </span>
                <span className="flex items-center gap-1.5">
                  <Eye size={14} /> {r.viewCount.toLocaleString()} views
                </span>
              </div>

              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent/90 text-white font-medium text-sm px-5 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-accent/20"
              >
                <Download size={16} /> Download {fileType}
              </button>
              {actionError && <p className="text-destructive text-sm mt-2">{actionError}</p>}
            </div>
          </div>
        </div>

        {r.description && (
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-foreground font-semibold text-sm mb-2">About this resource</h2>
            <p className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap">{r.description}</p>
          </div>
        )}

        {/* Preview */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border">
            <h2 className="text-foreground font-semibold text-sm">Document Preview</h2>
            <span className="text-xs text-muted-foreground truncate ml-3">{r.fileName}</span>
          </div>
          {PREVIEWABLE_DOCS.includes(fileType) ? (
            <iframe src={url} title={`Preview of ${r.title}`} className="w-full h-[480px] bg-white" />
          ) : PREVIEWABLE_IMAGES.includes(fileType) ? (
            <div className="bg-muted/30 p-6 flex justify-center">
              <img src={url} alt={r.title} className="max-h-[480px] rounded-lg" />
            </div>
          ) : (
            <div className="bg-muted/30 p-10 text-center">
              <FileText size={32} className="mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground mt-3">
                Preview isn't available for {fileType || "this file type"}. Download the file to open it.
              </p>
            </div>
          )}
        </div>

        {related.length > 0 && (
          <div>
            <h2 className="text-foreground font-semibold text-base mb-4 flex items-center gap-2">
              <BookOpen size={16} className="text-accent" /> More from {r.courseCode}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {related.map((x) => (
                <ResourceCard key={x.id} resource={x} compact />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ResourceDetail;
