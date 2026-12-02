import { Link } from "react-router-dom";
import { BookOpen, Download, Eye } from "lucide-react";
import type { ResourceResponse } from "../types/forum";
import { RESOURCE_TYPE_COLORS, RESOURCE_TYPE_LABELS } from "../utils/format";

interface ResourceCardProps {
  resource: ResourceResponse;
  layout?: "grid" | "list";
  /** Height of the coloured preview block in grid layout. */
  compact?: boolean;
}

/** Resource tile from the design: coloured preview, type pill, title, course and stats. */
function ResourceCard({ resource: r, layout = "grid", compact = false }: ResourceCardProps) {
  const color = RESOURCE_TYPE_COLORS[r.resourceType] ?? RESOURCE_TYPE_COLORS.OTHER;
  const typeLabel = RESOURCE_TYPE_LABELS[r.resourceType] ?? r.resourceType;

  const stats = (
    <span className="flex items-center gap-2.5 text-xs text-muted-foreground">
      <span className="flex items-center gap-0.5" title="Downloads">
        <Download size={12} /> {r.downloadCount.toLocaleString()}
      </span>
      <span className="flex items-center gap-0.5" title="Views">
        <Eye size={12} /> {r.viewCount.toLocaleString()}
      </span>
    </span>
  );

  if (layout === "list") {
    return (
      <Link
        to={`/resources/${r.id}`}
        className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 hover:shadow-md hover:-translate-y-0.5 transition-all group"
      >
        <span className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}1f` }}>
          <BookOpen size={24} style={{ color }} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2 mb-0.5">
            <span className="bg-secondary text-secondary-foreground text-xs px-2 py-0.5 rounded-full">{r.courseCode}</span>
            <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: `${color}26`, color }}>
              {typeLabel}
            </span>
          </span>
          <span className="block text-foreground text-sm font-semibold leading-snug group-hover:text-accent transition-colors truncate">
            {r.title}
          </span>
          <span className="block text-xs text-muted-foreground mt-0.5">
            By {r.uploaderName}
            {r.year ? ` · ${r.year}` : ""} · {r.fileType}
          </span>
        </span>
        <span className="shrink-0">{stats}</span>
      </Link>
    );
  }

  return (
    <Link
      to={`/resources/${r.id}`}
      className="bg-card border border-border rounded-xl p-4 block hover:shadow-md hover:-translate-y-0.5 transition-all group"
    >
      <span
        className={`w-full ${compact ? "h-20" : "h-24"} rounded-lg flex items-center justify-center mb-3`}
        style={{ background: `${color}1f` }}
      >
        <BookOpen size={compact ? 28 : 32} style={{ color }} />
      </span>
      <span className="flex items-center gap-2 mb-1.5">
        <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: `${color}26`, color }}>
          {typeLabel}
        </span>
        <span className="text-xs text-muted-foreground">{r.fileType}</span>
      </span>
      <span className="block text-foreground text-sm font-semibold leading-snug mb-2 group-hover:text-accent transition-colors line-clamp-2">
        {r.title}
      </span>
      <span className="flex items-center justify-between">
        <span className="bg-secondary text-secondary-foreground text-xs px-2 py-0.5 rounded-full">{r.courseCode}</span>
        {stats}
      </span>
    </Link>
  );
}

export default ResourceCard;
