import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, BookOpen, ChevronDown, Grid, List, SlidersHorizontal, X, Upload } from "lucide-react";
import type { ResourceResponse, ResourceType } from "../types/forum";
import { getResources } from "../api/resourceApi";
import { getErrorMessage } from "../api/config";
import { useAuth } from "../api/AuthContext";
import ResourceCard from "../components/ResourceCard";
import { RESOURCE_TYPE_LABELS } from "../utils/format";

type SortKey = "newest" | "downloads" | "views";

function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-4 animate-pulse">
      <div className="w-full h-24 bg-muted rounded-lg mb-3" />
      <div className="h-3 bg-muted rounded w-16 mb-2" />
      <div className="h-4 bg-muted rounded w-full mb-1" />
      <div className="h-4 bg-muted rounded w-3/4 mb-3" />
      <div className="flex justify-between">
        <div className="h-3 bg-muted rounded w-16" />
        <div className="h-3 bg-muted rounded w-20" />
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none bg-background border border-border rounded-lg px-3 py-1.5 text-sm text-foreground pr-8 outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
      </span>
    </label>
  );
}

function Resources() {
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { token } = useAuth();

  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const type = (params.get("type") as ResourceType | null) ?? "";
  const course = params.get("course") ?? "";
  const year = params.get("year") ?? "";
  const sort = (params.get("sort") as SortKey) || "downloads";
  const view = params.get("view") === "list" ? "list" : "grid";
  const [filterOpen, setFilterOpen] = useState(Boolean(type || course || year));

  function updateParam(key: string, value: string, defaultValue = "") {
    const next = new URLSearchParams(params);
    if (value && value !== defaultValue) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    ["type", "course", "year"].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  }

  useEffect(() => {
    getResources()
      .then(setResources)
      .catch((err) => setError(getErrorMessage(err, "Failed to load resources. Is the backend running?")))
      .finally(() => setLoading(false));
  }, []);

  const courses = useMemo(() => [...new Set(resources.map((r) => r.courseCode))].sort(), [resources]);
  const years = useMemo(
    () => [...new Set(resources.map((r) => r.year).filter((y): y is number => !!y))].sort((a, b) => b - a),
    [resources]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = resources.filter((r) => {
      if (type && r.resourceType !== type) return false;
      if (course && r.courseCode !== course) return false;
      if (year && String(r.year) !== year) return false;
      if (!q) return true;
      return [r.title, r.description ?? "", r.courseCode, r.courseName ?? "", r.uploaderName].some((f) =>
        f.toLowerCase().includes(q)
      );
    });
    const byDate = (a: ResourceResponse, b: ResourceResponse) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    if (sort === "downloads") return [...list].sort((a, b) => b.downloadCount - a.downloadCount || byDate(a, b));
    if (sort === "views") return [...list].sort((a, b) => b.viewCount - a.viewCount || byDate(a, b));
    return [...list].sort(byDate);
  }, [resources, query, type, course, year, sort]);

  const hasFilters = Boolean(type || course || year);
  const departments = new Set(resources.map((r) => r.courseCode.replace(/\d.*$/, ""))).size;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-foreground mb-1 text-2xl font-bold">Resource Library</h1>
          <p className="text-muted-foreground text-sm">
            {resources.length} study materials across {departments} {departments === 1 ? "department" : "departments"}
          </p>
        </div>
        <Link
          to={token ? "/resources/upload" : "/login"}
          state={token ? undefined : { from: "/resources/upload" }}
          className="flex items-center gap-2 bg-accent hover:bg-accent/90 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-accent/20 shrink-0"
        >
          <Upload size={16} /> Upload
        </Link>
      </div>

      {/* Search + controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search resources, courses, topics…"
            aria-label="Search resources"
            value={query}
            onChange={(e) => updateParam("q", e.target.value)}
            className="w-full bg-card border border-border rounded-xl py-2.5 pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all"
          />
          {query && (
            <button
              onClick={() => updateParam("q", "")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            aria-expanded={filterOpen}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
              filterOpen || hasFilters
                ? "bg-accent/10 border-accent/40 text-accent"
                : "bg-card border-border text-foreground hover:border-accent/30"
            }`}
          >
            <SlidersHorizontal size={16} />
            Filters
            {hasFilters && <span className="w-2 h-2 rounded-full bg-accent" />}
          </button>
          <div className="flex items-center bg-card border border-border rounded-xl overflow-hidden">
            <button
              onClick={() => updateParam("view", "grid", "grid")}
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={`p-2.5 transition-colors ${view === "grid" ? "bg-secondary text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Grid size={16} />
            </button>
            <button
              onClick={() => updateParam("view", "list", "grid")}
              aria-label="List view"
              aria-pressed={view === "list"}
              className={`p-2.5 transition-colors ${view === "list" ? "bg-secondary text-accent" : "text-muted-foreground hover:text-foreground"}`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      {filterOpen && (
        <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap gap-4 mb-6">
          <FilterSelect
            label="Type"
            value={type}
            onChange={(v) => updateParam("type", v)}
            options={[
              { value: "", label: "All Types" },
              ...(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((t) => ({
                value: t,
                label: RESOURCE_TYPE_LABELS[t],
              })),
            ]}
          />
          <FilterSelect
            label="Course"
            value={course}
            onChange={(v) => updateParam("course", v)}
            options={[{ value: "", label: "All Courses" }, ...courses.map((c) => ({ value: c, label: c }))]}
          />
          <FilterSelect
            label="Year"
            value={year}
            onChange={(v) => updateParam("year", v)}
            options={[{ value: "", label: "All Years" }, ...years.map((y) => ({ value: String(y), label: String(y) }))]}
          />
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="self-end text-xs text-accent hover:text-accent/80 flex items-center gap-1 pb-1.5 transition-colors"
            >
              <X size={12} /> Clear all
            </button>
          )}
        </div>
      )}

      {/* Results count + sort */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? "result" : "results"}
          {query && (
            <span>
              {" "}
              for "<span className="text-foreground">{query}</span>"
            </span>
          )}
        </p>
        <select
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value, "downloads")}
          aria-label="Sort resources"
          className="text-xs text-muted-foreground bg-transparent border-none outline-none cursor-pointer hover:text-foreground transition-colors"
        >
          <option value="downloads">Sort: Most Downloaded</option>
          <option value="views">Sort: Most Viewed</option>
          <option value="newest">Sort: Newest</option>
        </select>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-xl p-4 mb-4 text-sm">{error}</div>
      )}

      {loading ? (
        <div className={`grid gap-4 ${view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
          <p className="sr-only">Loading resources...</p>
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filtered.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <BookOpen size={32} className="text-muted-foreground" />
          </div>
          <h3 className="text-foreground font-semibold mb-2">No resources found</h3>
          <p className="text-muted-foreground text-sm max-w-xs">
            Try adjusting your search or filters. Be the first to upload a resource for this course!
          </p>
          <Link
            to={token ? "/resources/upload" : "/login"}
            className="mt-4 bg-accent hover:bg-accent/90 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
          >
            Upload resource
          </Link>
        </div>
      ) : (
        <div className={`grid gap-4 ${view === "grid" ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"}`}>
          {filtered.map((r) => (
            <ResourceCard key={r.id} resource={r} layout={view} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Resources;
