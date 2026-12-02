import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Star,
  Download,
  MessageSquare,
  BookOpen,
  Award,
  TrendingUp,
  MapPin,
  Calendar,
  Mail,
  CheckCircle2,
  Bookmark,
  Lock,
} from "lucide-react";
import type { ResourceResponse, ThreadResponse } from "../types/forum";
import { useAuth } from "../api/AuthContext";
import { getThreadsByUser } from "../api/forumApi";
import { getResourcesByUser } from "../api/resourceApi";
import { getBookmarks } from "../api/bookmarkApi";
import Avatar from "../components/Avatar";
import { RESOURCE_TYPE_LABELS, formatDate, pluralize } from "../utils/format";

type Tab = "uploads" | "discussions" | "saved";

interface Badge {
  label: string;
  desc: string;
  icon: typeof Award;
  color: string;
  earned: boolean;
}

function Profile() {
  const { user, refreshUser } = useAuth();
  const [threads, setThreads] = useState<ThreadResponse[]>([]);
  const [uploads, setUploads] = useState<ResourceResponse[]>([]);
  const [saved, setSaved] = useState<ThreadResponse[]>([]);
  const [tab, setTab] = useState<Tab>("uploads");

  // Get a fresh reputation score every time the profile is opened
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    getThreadsByUser(userId).then(setThreads).catch(() => setThreads([]));
    getResourcesByUser(userId).then(setUploads).catch(() => setUploads([]));
    getBookmarks().then(setSaved).catch(() => setSaved([]));
  }, [userId]);

  if (!user) {
    return <div className="max-w-4xl mx-auto px-4 py-8 text-sm text-muted-foreground">Loading profile...</div>;
  }

  const fullName = `${user.firstName} ${user.lastName}`;
  const totalDownloads = uploads.reduce((sum, r) => sum + r.downloadCount, 0);
  const solved = threads.filter((t) => t.isResolved).length;

  // Badges are earned from real activity; the ones not earned yet are shown greyed out
  const badges: Badge[] = [
    { label: "Knowledge Sharer", desc: "Upload 3 resources", icon: BookOpen, color: "#2e6db4", earned: uploads.length >= 3 },
    { label: "Curious Mind", desc: "Ask 5 questions", icon: MessageSquare, color: "#34c38f", earned: threads.length >= 5 },
    { label: "Helpful Peer", desc: "Reach 50 reputation", icon: Award, color: "#f7b731", earned: user.reputationScore >= 50 },
    { label: "Popular Uploader", desc: "100 downloads of your uploads", icon: TrendingUp, color: "#a855f7", earned: totalDownloads >= 100 },
  ];

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "uploads", label: "Uploads", count: uploads.length },
    { key: "discussions", label: "Discussions", count: threads.length },
    { key: "saved", label: "Saved", count: saved.length },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Profile header */}
      <section className="bg-card border border-border rounded-2xl overflow-hidden mb-6">
        <div className="h-28" style={{ background: "linear-gradient(135deg, #1e3a5f 0%, #2e6db4 50%, #4a9fd4 100%)" }} />
        <div className="px-6 pb-6">
          <div className="-mt-10 mb-4 flex items-end justify-between">
            <Avatar name={fullName} id={user.id} size="lg" />
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200/50 dark:border-yellow-700/30 text-yellow-700 dark:text-yellow-400 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 mb-1">
              <Star size={14} className="fill-yellow-500 text-yellow-500" /> {user.reputationScore} rep
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-0.5">
                <h1 className="text-foreground font-bold text-xl">{fullName}</h1>
                {user.role !== "STUDENT" && (
                  <span className="text-xs font-medium bg-accent/15 text-accent px-2 py-0.5 rounded-full capitalize">
                    {user.role.toLowerCase()}
                  </span>
                )}
              </div>
              {(user.courseOfStudy || user.academicYear) && (
                <p className="text-muted-foreground text-sm mb-2">
                  {[user.courseOfStudy, user.academicYear ? `Year ${user.academicYear}` : null].filter(Boolean).join(", ")}
                </p>
              )}
              <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} /> Academic City University
                </span>
                {user.createdAt && (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={14} /> Joined {formatDate(user.createdAt)}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Mail size={14} /> {user.email}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4 shrink-0 text-center sm:mt-1">
              {[
                { label: "Uploads", value: uploads.length },
                { label: "Questions", value: threads.length },
                { label: "Downloads", value: totalDownloads },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-foreground font-bold text-lg leading-tight">{value}</p>
                  <p className="text-muted-foreground text-xs">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Badges */}
      <section className="bg-card border border-border rounded-2xl p-5 mb-6">
        <h2 className="text-foreground font-semibold text-sm mb-1 flex items-center gap-2">
          <Award size={16} className="text-accent" /> Badges & Achievements
        </h2>
        <p className="text-xs text-muted-foreground mb-4">
          Earn reputation when others like your posts (+5) and when your answer is accepted (+15).
          {solved > 0 && ` ${pluralize(solved, "of your questions has", "of your questions have")} been solved.`}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {badges.map(({ label, icon: Icon, color, desc, earned }) => (
            <div
              key={label}
              className={`flex items-center gap-3 p-3 rounded-xl border ${earned ? "" : "opacity-50 grayscale"}`}
              style={{ background: `${color}0d`, borderColor: `${color}33` }}
              title={earned ? "Earned" : "Not earned yet"}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}26` }}>
                {earned ? <Icon size={18} style={{ color }} /> : <Lock size={16} style={{ color }} />}
              </div>
              <div>
                <p className="text-foreground text-xs font-semibold">{label}</p>
                <p className="text-muted-foreground text-xs">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1 mb-5 w-fit" role="tablist">
        {tabs.map(({ key, label, count }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
            <span
              className={`text-xs px-1.5 py-0.5 rounded-full ${
                tab === key ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground"
              }`}
            >
              {count}
            </span>
          </button>
        ))}
      </div>

      {tab === "uploads" &&
        (uploads.length === 0 ? (
          <Empty text="You haven't shared any resources yet." link="/resources/upload" linkText="Upload a resource" />
        ) : (
          <div className="space-y-3">
            {uploads.map((r) => (
              <Row key={r.id} to={`/resources/${r.id}`} icon={<BookOpen size={20} className="text-accent" />}>
                <RowText
                  title={r.title}
                  meta={[r.courseCode, RESOURCE_TYPE_LABELS[r.resourceType] ?? r.resourceType, formatDate(r.createdAt)]}
                />
                <span className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                  <Download size={14} /> {r.downloadCount}
                </span>
              </Row>
            ))}
          </div>
        ))}

      {tab === "discussions" &&
        (threads.length === 0 ? (
          <Empty text="You haven't asked any questions yet." link="/create" linkText="Ask your first question" />
        ) : (
          <div className="space-y-3">
            {threads.map((t) => (
              <Row
                key={t.id}
                to={`/threads/${t.id}`}
                icon={
                  <span className="flex flex-col items-center">
                    <span className="text-accent font-bold text-sm">{t.voteScore}</span>
                    <span className="text-[10px] text-muted-foreground">votes</span>
                  </span>
                }
                plainIcon
              >
                <RowText
                  title={t.title}
                  meta={[t.courseTag ?? "", pluralize(t.replyCount, "reply", "replies"), formatDate(t.createdAt)]}
                />
                {t.isResolved && <CheckCircle2 size={18} className="text-green-600 shrink-0" aria-label="Resolved" />}
              </Row>
            ))}
          </div>
        ))}

      {tab === "saved" &&
        (saved.length === 0 ? (
          <Empty text="You haven't saved any questions yet." link="/discussions" linkText="Browse discussions" />
        ) : (
          <div className="space-y-3">
            {saved.map((t) => (
              <Row key={t.id} to={`/threads/${t.id}`} icon={<Bookmark size={18} className="text-accent fill-accent" />}>
                <RowText
                  title={t.title}
                  meta={[t.courseTag ?? "", `by ${t.authorName}`, pluralize(t.replyCount, "reply", "replies")]}
                />
              </Row>
            ))}
          </div>
        ))}
    </div>
  );
}

function Row({ to, icon, plainIcon, children }: { to: string; icon: ReactNode; plainIcon?: boolean; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 hover:shadow-sm hover:border-accent/30 transition-all group"
    >
      <span
        className={`shrink-0 flex items-center justify-center ${plainIcon ? "min-w-[36px]" : "w-10 h-10 rounded-xl bg-accent/10"}`}
      >
        {icon}
      </span>
      {children}
    </Link>
  );
}

function RowText({ title, meta }: { title: string; meta: string[] }) {
  const parts = meta.filter(Boolean);
  return (
    <span className="flex-1 min-w-0">
      <span className="block text-foreground text-sm font-medium group-hover:text-accent transition-colors truncate">
        {title}
      </span>
      <span className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
        {parts.map((p, i) =>
          i === 0 ? (
            <span key={i} className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full">
              {p}
            </span>
          ) : (
            <span key={i}>{p}</span>
          )
        )}
      </span>
    </span>
  );
}

function Empty({ text, link, linkText }: { text: string; link: string; linkText: string }) {
  return (
    <div className="bg-card border border-dashed border-border rounded-xl p-8 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      <Link to={link} className="inline-block mt-3 text-sm font-medium text-accent hover:underline">
        {linkText}
      </Link>
    </div>
  );
}

export default Profile;
