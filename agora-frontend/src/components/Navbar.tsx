import { useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  BookOpen,
  MessageSquare,
  Bookmark,
  User,
  Search,
  Upload,
  Menu,
  X,
  Sun,
  Moon,
  GraduationCap,
  ChevronRight,
  LogOut,
  Star,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../api/AuthContext";
import { useDarkMode } from "../utils/theme";
import Avatar from "./Avatar";
import NotificationBell from "./NotificationBell";

interface SidebarItem {
  icon: LucideIcon;
  label: string;
  to: string;
  end?: boolean;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  { icon: Home, label: "Dashboard", to: "/", end: true },
  { icon: BookOpen, label: "Resources", to: "/resources" },
  { icon: MessageSquare, label: "Discussions", to: "/discussions" },
  { icon: Bookmark, label: "Bookmarks", to: "/saved" },
  { icon: User, label: "Profile", to: "/profile" },
];

function sidebarLinkClass({ isActive }: { isActive: boolean }) {
  return `group w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
    isActive
      ? "text-sidebar-primary bg-sidebar-accent font-medium border-r-2 border-sidebar-primary"
      : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
  }`;
}

function SidebarLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex-1 py-4 overflow-y-auto" aria-label="Main">
      {SIDEBAR_ITEMS.map(({ icon: Icon, label, to, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate} className={sidebarLinkClass}>
          {({ isActive }) => (
            <>
              <Icon
                size={18}
                className={isActive ? "text-sidebar-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground"}
              />
              {label}
              {isActive && <ChevronRight size={14} className="ml-auto text-sidebar-primary" />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function Navbar() {
  const { token, user, logout } = useAuth();
  const { dark, toggle } = useDarkMode();
  const navigate = useNavigate();
  const location = useLocation();
  // The mobile menu remembers the page it was opened on, so it closes itself when the page changes
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === location.pathname;
  const setDrawerOpen = (open: boolean) => setDrawerPath(open ? location.pathname : null);
  const [search, setSearch] = useState("");

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/discussions?q=${encodeURIComponent(q)}` : "/discussions");
  }

  const fullName = user ? `${user.firstName} ${user.lastName}` : "";
  const showSidebar = !!token;

  const userCard = user && (
    <div className="p-4 border-t border-sidebar-border space-y-1">
      <Link
        to="/profile"
        className="flex items-center gap-3 p-2 rounded-lg hover:bg-sidebar-accent transition-colors"
      >
        <Avatar name={fullName} solid />
        <span className="min-w-0">
          <span className="block text-sm font-medium text-sidebar-foreground truncate">{fullName}</span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground truncate">
            <Star size={11} className="fill-yellow-400 text-yellow-400" /> {user.reputationScore} rep
            {user.courseOfStudy && <> · {user.courseOfStudy}</>}
          </span>
        </span>
      </Link>
    </div>
  );

  return (
    <>
      {/* Top bar */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-primary border-b border-white/10 flex items-center px-4 gap-3">
        {showSidebar && (
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="lg:hidden text-white/80 hover:text-white p-1.5 rounded-md hover:bg-white/10 transition-colors"
          >
            <Menu size={20} />
          </button>
        )}

        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
            <GraduationCap size={20} className="text-white" />
          </span>
          <span className="text-white font-semibold text-base tracking-tight hidden sm:block">Agora</span>
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-md mx-auto relative hidden sm:block" role="search">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search discussions…"
            aria-label="Search discussions"
            className="w-full bg-white/10 border border-white/15 text-white placeholder:text-white/40 rounded-lg py-1.5 pl-9 pr-3 text-sm outline-none focus:bg-white/15 focus:border-white/30 transition-all"
          />
        </form>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={toggle}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
            className="text-white/70 hover:text-white p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {token ? (
            <>
              <NotificationBell />
              <Link
                to="/resources/upload"
                className="hidden sm:flex items-center gap-1.5 bg-accent hover:bg-accent/90 text-white text-sm px-3 py-1.5 rounded-lg transition-colors font-medium"
              >
                <Upload size={14} /> Upload
              </Link>
              <Link
                to="/profile"
                title="Your profile"
                className="rounded-full border-2 border-accent/50 hover:border-accent transition-colors"
              >
                <Avatar name={fullName || "?"} solid />
              </Link>
              <button
                onClick={handleLogout}
                title="Log out"
                className="inline-flex items-center gap-1 text-sm text-white/70 hover:text-white px-2 py-1.5 rounded-md hover:bg-white/10 transition-colors"
              >
                <LogOut size={16} />
                <span className="sr-only">Log Out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-white/80 hover:text-white text-sm px-3 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="bg-accent hover:bg-accent/90 text-white text-sm px-4 py-1.5 rounded-lg transition-colors font-medium"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Sidebar (desktop) */}
      {showSidebar && (
        <aside className="fixed left-0 top-14 bottom-0 w-56 bg-sidebar border-r border-sidebar-border hidden lg:flex flex-col z-40">
          <SidebarLinks />
          {userCard}
        </aside>
      )}

      {/* Sidebar drawer (mobile) */}
      {showSidebar && drawerOpen && (
        <>
          <div onClick={() => setDrawerOpen(false)} className="fixed inset-0 bg-black/50 z-50 lg:hidden" aria-hidden="true" />
          <aside className="fixed left-0 top-0 bottom-0 w-60 bg-sidebar z-50 flex flex-col lg:hidden shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-sidebar-border">
              <span className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                  <GraduationCap size={16} className="text-white" />
                </span>
                <span className="font-semibold text-sidebar-foreground">Agora</span>
              </span>
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="text-muted-foreground hover:text-foreground p-1"
              >
                <X size={20} />
              </button>
            </div>
            <SidebarLinks onNavigate={() => setDrawerOpen(false)} />
            <div className="px-4 pb-2">
              <Link
                to="/resources/upload"
                className="flex items-center justify-center gap-1.5 bg-accent text-white text-sm px-3 py-2 rounded-lg font-medium"
              >
                <Upload size={14} /> Upload resource
              </Link>
            </div>
            {userCard}
          </aside>
        </>
      )}
    </>
  );
}

export default Navbar;
