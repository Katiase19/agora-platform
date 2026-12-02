import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  MessageSquare,
  Upload,
  TrendingUp,
  Star,
  ArrowRight,
  ChevronRight,
  Bookmark,
  CheckCircle2,
  HelpCircle,
  Tag,
} from "lucide-react";
import type { ResourceResponse, ThreadResponse } from "../types/forum";
import { useAuth } from "../api/AuthContext";
import { getThreads } from "../api/forumApi";
import { getResources } from "../api/resourceApi";
import { getBookmarks } from "../api/bookmarkApi";
import { getUnreadCount } from "../api/notificationApi";
import ResourceCard from "../components/ResourceCard";
import ThreadRow from "../components/ThreadRow";
import { greeting, pluralize } from "../utils/format";

const COURSE_COLORS = ["#2e6db4", "#34c38f", "#f7b731", "#a855f7", "#e05c5c", "#4a9fd4"];

function Dashboard() {
  const { user } = useAuth();
  const [threads, setThreads] = useState<ThreadResponse[]>([]);
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [savedCount, setSavedCount] = useState(0);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    getThreads().then(setThreads).catch(() => setThreads([]));
    getResources().then(setResources).catch(() => setResources([]));
    getBookmarks().then((b) => setSavedCount(b.length)).catch(() => setSavedCount(0));
    getUnreadCount().then(setUnread).catch(() => setUnread(0));
  }, []);

  const userId = user?.id;
  const myThreads = useMemo(() => threads.filter((t) => t.authorId === userId), [threads, userId]);
  const myUploads = useMemo(() => resources.filter((r) => r.uploaderId === userId), [resources, userId]);

  // The student's courses: ones they've posted or uploaded in, otherwise the most active courses
  const courses = useMemo(() => {
    const mine = [...myThreads.map((t) => t.courseTag), ...myUploads.map((r) => r.courseCode)].filter(
      (c): c is string => !!c
    );
    const counts = new Map<string, number>();
    const source = mine.length ? mine : [...threads.map((t) => t.courseTag), ...resources.map((r) => r.courseCode)];
    for (const c of source) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c]) => c);
  }, [myThreads, myUploads, threads, resources]);

  // Recommended: resources in the student's courses first, then the most downloaded
  const recommended = useMemo(() => {
    const inMyCourses = (r: ResourceResponse) => (courses.includes(r.courseCode) ? 1 : 0);
    return resources
      .filter((r) => r.uploaderId !== userId)
      .sort((a, b) => inMyCourses(b) - inMyCourses(a) || b.downloadCount - a.downloadCount)
      .slice(0, 4);
  }, [resources, courses, userId]);

  const recentDiscussions = threads.slice(0, 4);

  const stats = [
    { label: "Questions Saved", value: savedCount, icon: Bookmark, color: "#2e6db4" },
    { label: "Contributions", value: myThreads.length + myUploads.length, icon: Upload, color: "#34c38f" },
    { label: "Reputation", value: user?.reputationScore ?? 0, icon: Star, color: "#f7b731" },
    { label: "Questions Solved", value: myThreads.filter((t) => t.isResolved).length, icon: CheckCircle2, color: "#e05c5c" },
  ];

  const subtitle =
    unread > 0
      ? `You have ${pluralize(unread, "new notification")} waiting.`
      : "Here's what's happening in your courses.";

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-foreground mb-1 text-2xl font-bold">
          {greeting()}
          {user ? `, ${user.firstName}` : ""} 👋
        </h1>
        <p className="text-muted-foreground text-sm">{subtitle}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: `${color}1f` }}>
              <Icon size={16} style={{ color }} />
            </div>
            <p className="text-foreground font-bold text-2xl">{value}</p>
            <p className="text-muted-foreground text-xs mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-foreground font-semibold text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-accent" /> Recommended for you
            </h2>
            <Link to="/resources" className="text-accent hover:text-accent/80 text-xs font-medium flex items-center gap-0.5">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          {recommended.length === 0 ? (
            <p className="text-sm text-muted-foreground bg-card border border-dashed border-border rounded-xl p-6 text-center">
              No resources to recommend yet.{" "}
              <Link to="/resources/upload" className="text-accent hover:underline">
                Share the first one
              </Link>
              .
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {recommended.map((r) => (
                <ResourceCard key={r.id} resource={r} compact />
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <h2 className="text-foreground font-semibold text-base flex items-center gap-2">
              <MessageSquare size={16} className="text-accent" /> Recent discussions
            </h2>
            <Link to="/discussions" className="text-accent hover:text-accent/80 text-xs font-medium flex items-center gap-0.5">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          {recentDiscussions.length === 0 ? (
            <p className="text-sm text-muted-foreground bg-card border border-dashed border-border rounded-xl p-6 text-center">
              No discussions yet.
            </p>
          ) : (
            <div className="space-y-2">
              {recentDiscussions.map((t) => (
                <ThreadRow key={t.id} thread={t} showAuthor={false} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="text-foreground font-semibold text-sm mb-4">Quick actions</h3>
            <div className="space-y-1">
              {[
                { icon: Upload, label: "Upload resource", color: "#2e6db4", to: "/resources/upload" },
                { icon: MessageSquare, label: "Start a discussion", color: "#34c38f", to: "/create" },
                { icon: Bookmark, label: "Saved questions", color: "#a855f7", to: "/saved" },
                { icon: BookOpen, label: "Browse library", color: "#f7b731", to: "/resources" },
              ].map(({ icon: Icon, label, color, to }) => (
                <Link
                  key={label}
                  to={to}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-secondary transition-colors text-sm text-foreground group"
                >
                  <span className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}1f` }}>
                    <Icon size={14} style={{ color }} />
                  </span>
                  <span className="group-hover:text-accent transition-colors">{label}</span>
                  <ArrowRight size={14} className="ml-auto text-muted-foreground/50 group-hover:text-accent transition-colors" />
                </Link>
              ))}
            </div>
          </div>

          <Link to="/create" className="block bg-primary rounded-xl p-5 hover:bg-primary/90 transition-colors group">
            <span className="flex items-center gap-3 mb-3">
              <span className="w-9 h-9 rounded-xl bg-accent/30 flex items-center justify-center">
                <HelpCircle size={20} className="text-white" />
              </span>
              <span>
                <span className="block text-white text-sm font-semibold">Stuck on something?</span>
                <span className="block text-white/60 text-xs">Ask your coursemates</span>
              </span>
            </span>
            <span className="block text-white/60 text-xs bg-white/5 border border-white/10 rounded-lg p-2.5 italic">
              "What's the difference between BFS and DFS, with an example?"
            </span>
            <span className="mt-3 flex items-center gap-1 text-[#64b0e8] text-xs font-medium group-hover:gap-2 transition-all">
              Ask a question <ArrowRight size={14} />
            </span>
          </Link>

          <div className="bg-card border border-border rounded-xl p-5">
            <h3 className="text-foreground font-semibold text-sm mb-3">Your courses</h3>
            {courses.length === 0 ? (
              <p className="text-xs text-muted-foreground">Post a question or upload notes and your courses will show up here.</p>
            ) : (
              <div className="space-y-2">
                {courses.map((c, i) => (
                  <Link
                    key={c}
                    to={`/discussions?course=${encodeURIComponent(c)}`}
                    className="flex items-center gap-2.5 text-xs text-foreground/80 hover:text-accent"
                  >
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: COURSE_COLORS[i % COURSE_COLORS.length] }} />
                    {c}
                  </Link>
                ))}
              </div>
            )}
            <Link
              to="/discussions"
              className="mt-4 w-full text-center text-xs text-accent hover:text-accent/80 flex items-center justify-center gap-1"
            >
              <Tag size={12} /> Browse all courses
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
