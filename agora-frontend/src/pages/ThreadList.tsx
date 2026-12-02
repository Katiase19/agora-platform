import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  MessageSquare,
  Plus,
  X,
  Flame,
  HelpCircle,
  CheckCircle2,
  Clock,
  ThumbsUp,
  Eye,
} from "lucide-react";
import type { ThreadResponse } from "../types/forum";
import { getThreads } from "../api/forumApi";
import { getBookmarks } from "../api/bookmarkApi";
import { getErrorMessage } from "../api/config";
import { useAuth } from "../api/AuthContext";
import BookmarkButton from "../components/BookmarkButton";
import { pluralize, timeAgo } from "../utils/format";

type SortKey = "newest" | "votes" | "views" | "replies";
type TabKey = "all" | "trending" | "unanswered" | "solved";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Most Recent" },
  { key: "votes", label: "Most Votes" },
  { key: "replies", label: "Most Replies" },
  { key: "views", label: "Most Viewed" },
];

const TABS: { key: TabKey; label: string; icon: typeof MessageSquare }[] = [
  { key: "all", label: "All", icon: MessageSquare },
  { key: "trending", label: "Trending", icon: Flame },
  { key: "unanswered", label: "Unanswered", icon: HelpCircle },
  { key: "solved", label: "Solved", icon: CheckCircle2 },
];

const PAGE_SIZE = 15;

/** Activity score for the Trending tab: votes and replies, favouring recent threads. */
function trendingScore(t: ThreadResponse, now: number) {
  const ageDays = Math.max(0, (now - new Date(t.createdAt).getTime()) / 86_400_000);
  return (t.voteScore * 2 + t.replyCount * 3 + t.viewCount * 0.1) / Math.pow(ageDays + 2, 1.2);
}

function SkeletonThread() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 animate-pulse">
      <div className="flex gap-4">
        <div className="w-10 h-12 bg-muted rounded" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-3 bg-muted rounded w-1/2" />
          <div className="flex gap-2 mt-2">
            <div className="h-5 w-16 bg-muted rounded-full" />
            <div className="h-5 w-20 bg-muted rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ThreadList() {
  const [threads, setThreads] = useState<ThreadResponse[]>([]);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [reloadKey, setReloadKey] = useState(0);
  const [now] = useState(() => Date.now());
  const { token } = useAuth();

  // Search/filter state lives in the URL so it survives refreshes and can be linked to
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const course = params.get("course") ?? "";
  const sort = (params.get("sort") as SortKey) || "newest";
  const tab = (params.get("tab") as TabKey) || "all";

  function updateParam(key: string, value: string, defaultValue = "") {
    const next = new URLSearchParams(params);
    if (value && value !== defaultValue) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setVisible(PAGE_SIZE);
  }

  useEffect(() => {
    let cancelled = false;
    getThreads()
      .then((data) => {
        if (!cancelled) {
          setThreads(data);
          setError("");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load threads. Is the backend running?"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Which threads the user has bookmarked, so the bookmark icons show the right state
  useEffect(() => {
    if (!token) return;
    getBookmarks()
      .then((list) => setSavedIds(new Set(list.map((t) => t.id))))
      .catch(() => setSavedIds(new Set()));
  }, [token]);

  const courses = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of threads) {
      if (t.courseTag) counts.set(t.courseTag, (counts.get(t.courseTag) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [threads]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = threads.filter((t) => {
      if (course && t.courseTag !== course) return false;
      if (tab === "unanswered" && t.replyCount > 0) return false;
      if (tab === "solved" && !t.isResolved) return false;
      if (!q) return true;
      return [t.title, t.body, t.courseTag ?? "", t.authorName].some((field) => field.toLowerCase().includes(q));
    });

    if (tab === "trending") {
      return [...result].sort((a, b) => trendingScore(b, now) - trendingScore(a, now));
    }

    const byDate = (a: ThreadResponse, b: ThreadResponse) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    const sorters: Record<SortKey, (a: ThreadResponse, b: ThreadResponse) => number> = {
      newest: byDate,
      votes: (a, b) => b.voteScore - a.voteScore || byDate(a, b),
      views: (a, b) => b.viewCount - a.viewCount || byDate(a, b),
      replies: (a, b) => b.replyCount - a.replyCount || byDate(a, b),
    };
    return [...result].sort(sorters[sort] ?? byDate);
  }, [threads, query, course, tab, sort, now]);

  const hasActiveFilters = Boolean(query || course || tab !== "all");
  const newThreadLink = token ? "/create" : "/login";

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-foreground mb-1 text-2xl font-bold">Discussions</h1>
          <p className="text-muted-foreground text-sm">Ask questions, share insights, learn together</p>
        </div>
        <Link
          to={newThreadLink}
          state={token ? undefined : { from: "/create" }}
          className="flex items-center gap-2 bg-accent hover:bg-accent/90 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:shadow-lg hover:shadow-accent/20 shrink-0"
        >
          <Plus size={16} /> New Thread
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 bg-muted/50 rounded-xl p-1 mb-5 w-fit" role="group" aria-label="Filter threads">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => updateParam("tab", key, "all")}
            aria-pressed={tab === key}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon size={14} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {/* Search + filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => updateParam("q", e.target.value)}
            placeholder="Search discussions…"
            aria-label="Search threads"
            className="w-full bg-card border border-border rounded-xl py-2.5 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50 transition-all"
          />
        </div>
        <select
          value={course}
          onChange={(e) => updateParam("course", e.target.value)}
          aria-label="Filter by course"
          className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer"
        >
          <option value="">All Courses</option>
          {courses.map(([tag, count]) => (
            <option key={tag} value={tag}>
              {tag} ({count})
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => updateParam("sort", e.target.value, "newest")}
          aria-label="Sort threads"
          disabled={tab === "trending"}
          title={tab === "trending" ? "Trending is sorted by recent activity" : undefined}
          className="bg-card border border-border rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-accent/30 cursor-pointer disabled:opacity-50"
        >
          {SORTS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {hasActiveFilters && !loading && !error && (
        <div className="flex flex-wrap items-center gap-2 mb-4 text-sm text-muted-foreground">
          <span>{pluralize(filtered.length, "result")}</span>
          {course && (
            <button
              onClick={() => updateParam("course", "")}
              className="inline-flex items-center gap-1 bg-accent/10 text-accent text-xs font-medium px-2 py-1 rounded-full hover:bg-accent/20"
            >
              {course} <X size={12} />
            </button>
          )}
          <button onClick={() => setParams({}, { replace: true })} className="text-xs text-accent hover:underline">
            Clear all
          </button>
        </div>
      )}

      {/* Thread list */}
      {loading ? (
        <div className="space-y-3">
          <p className="sr-only">Loading threads...</p>
          {[1, 2, 3].map((i) => (
            <SkeletonThread key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="bg-destructive/10 border border-destructive/30 text-destructive rounded-xl p-5">
          <p>{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              setReloadKey((k) => k + 1);
            }}
            className="mt-3 text-sm font-medium underline"
          >
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <MessageSquare size={28} className="text-muted-foreground" />
          </div>
          <h3 className="text-foreground font-semibold mb-2">
            {threads.length === 0 ? "No discussions yet" : "No questions match your search"}
          </h3>
          <p className="text-muted-foreground text-sm max-w-xs mb-4">
            {threads.length === 0
              ? "Be the first to start a conversation!"
              : "Try different keywords or filters."}
          </p>
          <Link
            to={newThreadLink}
            className="bg-accent hover:bg-accent/90 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
          >
            Start a discussion
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.slice(0, visible).map((thread) => (
            <li key={thread.id}>
              <ThreadCard
                thread={thread}
                bookmarked={token ? savedIds.has(thread.id) : null}
                onBookmarkChange={(saved) =>
                  setSavedIds((ids) => {
                    const next = new Set(ids);
                    if (saved) next.add(thread.id);
                    else next.delete(thread.id);
                    return next;
                  })
                }
                onCourseClick={(c) => updateParam("course", c)}
              />
            </li>
          ))}
        </ul>
      )}

      {!loading && filtered.length > visible && (
        <button
          onClick={() => setVisible((v) => v + PAGE_SIZE)}
          className="mt-4 w-full bg-card border border-border rounded-xl py-2.5 text-sm font-medium text-foreground hover:border-accent/30"
        >
          Show more ({filtered.length - visible} remaining)
        </button>
      )}
    </div>
  );
}

function ThreadCard({
  thread,
  bookmarked,
  onBookmarkChange,
  onCourseClick,
}: {
  thread: ThreadResponse;
  /** null when logged out (no bookmark button). */
  bookmarked: boolean | null;
  onBookmarkChange: (saved: boolean) => void;
  onCourseClick: (course: string) => void;
}) {
  return (
    <article className="relative bg-card border border-border rounded-xl p-5 hover:shadow-sm hover:border-accent/30 transition-all group">
      <div className="flex items-start gap-4">
        {/* Votes */}
        <div className="flex flex-col items-center gap-0.5 shrink-0 min-w-[44px]">
          <ThumbsUp size={15} className="text-muted-foreground" aria-hidden="true" />
          <span
            className={`font-bold text-base leading-tight ${thread.voteScore >= 10 ? "text-accent" : "text-foreground"}`}
          >
            {thread.voteScore}
          </span>
          <span className="text-xs text-muted-foreground">votes</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2 mb-1.5 flex-wrap">
            {thread.courseTag && (
              <button
                onClick={() => onCourseClick(thread.courseTag!)}
                className="relative z-10 bg-secondary text-secondary-foreground text-xs px-2 py-0.5 rounded-full font-medium hover:bg-accent/15"
              >
                {thread.courseTag}
              </button>
            )}
            {thread.isResolved && (
              <span className="bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 text-xs px-2 py-0.5 rounded-full">
                ✓ Answered
              </span>
            )}
          </div>
          <h3 className="text-foreground font-medium text-sm leading-snug mb-2 group-hover:text-accent transition-colors">
            {/* Stretched link: the whole card is clickable */}
            <Link to={`/threads/${thread.id}`} className="after:absolute after:inset-0">
              {thread.title}
            </Link>
          </h3>
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1">
              <MessageSquare size={12} /> {pluralize(thread.replyCount, "reply", "replies")}
            </span>
            <span className="flex items-center gap-1">
              <Eye size={12} /> {thread.viewCount.toLocaleString()} views
            </span>
            <span className="flex items-center gap-1">
              <Clock size={12} /> {timeAgo(thread.createdAt)}
            </span>
            <span>by {thread.authorName}</span>
          </div>
        </div>

        {/* Bookmark */}
        {bookmarked !== null && (
          <div className="relative z-10 shrink-0">
            <BookmarkButton
              threadId={thread.id}
              bookmarked={bookmarked}
              onChange={onBookmarkChange}
              showLabel={false}
            />
          </div>
        )}
      </div>
    </article>
  );
}

export default ThreadList;
