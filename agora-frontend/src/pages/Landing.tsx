import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  MessageSquare,
  CheckCircle2,
  Bookmark,
  Bell,
  Award,
  ChevronRight,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import type { ResourceResponse, ThreadResponse } from "../types/forum";
import { getThreads } from "../api/forumApi";
import { getResources, getTrendingResources } from "../api/resourceApi";
import ResourceCard from "../components/ResourceCard";
import ThreadRow from "../components/ThreadRow";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Shared Resource Library",
    description: "Lecture notes, past questions and summaries uploaded by students, organised by course.",
    color: "#2e6db4",
  },
  {
    icon: MessageSquare,
    title: "Peer Discussions",
    description: "Ask questions and get help from classmates in course-tagged threads.",
    color: "#34c38f",
  },
  {
    icon: CheckCircle2,
    title: "Accepted Answers",
    description: "The person who asked marks the answer that solved it, so the best help is easy to find.",
    color: "#f7b731",
  },
  {
    icon: Bookmark,
    title: "Bookmarks",
    description: "Save questions to come back to and keep track of the threads you care about.",
    color: "#e05c5c",
  },
  {
    icon: Bell,
    title: "Notifications",
    description: "Hear about new replies, likes and accepted answers as soon as they happen.",
    color: "#a855f7",
  },
  {
    icon: Award,
    title: "Reputation",
    description: "Earn reputation when your posts are liked and your answers are accepted.",
    color: "#2e6db4",
  },
];

function Landing() {
  const [threads, setThreads] = useState<ThreadResponse[]>([]);
  const [resources, setResources] = useState<ResourceResponse[]>([]);
  const [trending, setTrending] = useState<ResourceResponse[]>([]);

  useEffect(() => {
    getThreads().then(setThreads).catch(() => setThreads([]));
    getResources().then(setResources).catch(() => setResources([]));
    getTrendingResources().then(setTrending).catch(() => setTrending([]));
  }, []);

  const activeDiscussions = [...threads]
    .sort((a, b) => b.voteScore + b.replyCount - (a.voteScore + a.replyCount))
    .slice(0, 3);
  const topResources = (trending.length ? trending : resources).slice(0, 3);
  const courses = new Set([...threads.map((t) => t.courseTag), ...resources.map((r) => r.courseCode)].filter(Boolean));

  const stats = [
    { label: "Study Materials", value: resources.length },
    { label: "Discussion Threads", value: threads.length },
    { label: "Answered Questions", value: threads.filter((t) => t.isResolved).length },
    { label: "Courses", value: courses.size },
  ];

  return (
    <div className="-mt-14">
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary pt-28 pb-24 px-4">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-accent/20 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-white/5 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "40px 40px",
            }}
          />
        </div>
        <div className="relative max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-1.5 bg-accent/20 border border-accent/30 text-white text-xs font-medium px-3 py-1 rounded-full mb-6">
            <Sparkles size={12} /> Built for Academic City students
          </span>
          <h1 className="text-white font-bold mb-6 text-[clamp(2rem,5vw,3.5rem)] leading-[1.15]">
            The academic platform
            <br />
            <span className="text-[#64b0e8]">built for students</span>, by students
          </h1>
          <p className="text-white/60 max-w-xl mx-auto mb-10 text-lg leading-relaxed">
            Share study materials, ask questions about your coursework, and learn together with your peers.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white font-semibold px-7 py-3.5 rounded-xl transition-all hover:shadow-lg hover:shadow-accent/30 hover:-translate-y-0.5"
            >
              Get started free <ArrowRight size={16} />
            </Link>
            <Link
              to="/resources"
              className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-white font-medium px-7 py-3.5 rounded-xl transition-colors border border-white/15"
            >
              <BookOpen size={16} /> Browse resources
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-white font-bold text-[1.75rem]">{s.value.toLocaleString()}</p>
                <p className="text-white/50 text-sm mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending resources */}
      <section className="py-20 px-4 bg-background">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-foreground text-[1.75rem] font-bold">Trending Resources</h2>
              <p className="text-muted-foreground mt-1 text-sm">Most downloaded study materials</p>
            </div>
            <Link to="/resources" className="text-accent hover:text-accent/80 text-sm font-medium flex items-center gap-1">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          {topResources.length === 0 ? (
            <p className="text-sm text-muted-foreground bg-card border border-dashed border-border rounded-xl p-8 text-center">
              No resources yet. Be the first to share your notes!
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {topResources.map((r) => (
                <ResourceCard key={r.id} resource={r} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Active discussions */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-foreground text-[1.75rem] font-bold">Active Discussions</h2>
              <p className="text-muted-foreground mt-1 text-sm">What students are talking about right now</p>
            </div>
            <Link to="/discussions" className="text-accent hover:text-accent/80 text-sm font-medium flex items-center gap-1">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          {activeDiscussions.length === 0 ? (
            <p className="text-sm text-muted-foreground bg-card border border-dashed border-border rounded-xl p-8 text-center">
              No discussions yet. Ask the first question!
            </p>
          ) : (
            <div className="space-y-3">
              {activeDiscussions.map((t) => (
                <ThreadRow key={t.id} thread={t} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-background">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-foreground mb-3 text-[1.75rem] font-bold">Everything you need to study smarter</h2>
            <p className="text-muted-foreground max-w-lg mx-auto text-sm">
              Agora brings together the tools that help students learn more effectively, from shared notes to answers
              from your peers.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-card border border-border rounded-xl p-6">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-4" style={{ background: `${f.color}1f` }}>
                  <f.icon size={20} style={{ color: f.color }} />
                </div>
                <h3 className="text-foreground font-semibold text-sm mb-2">{f.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="py-20 px-4 bg-primary">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-white mb-4 text-[1.75rem] font-bold">Join your classmates on Agora</h2>
          <p className="text-white/60 mb-8 text-sm">
            Free to join. Start uploading, discussing, and learning with your peers today.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 bg-accent hover:bg-accent/90 text-white font-semibold px-8 py-3.5 rounded-xl transition-all hover:shadow-lg hover:shadow-accent/30"
          >
            Create your free account <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="bg-primary border-t border-white/10 py-10 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-accent/30 flex items-center justify-center">
              <GraduationCap size={16} className="text-white" />
            </span>
            <span className="text-white/80 text-sm font-medium">Agora © {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 text-white/50 text-xs">
            <Link to="/discussions" className="hover:text-white/80">Discussions</Link>
            <Link to="/resources" className="hover:text-white/80">Resources</Link>
            <Link to="/login" className="hover:text-white/80">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
