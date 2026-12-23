import { Home, Search, Users, Briefcase, User, LayoutDashboard, MessageSquare, MessagesSquare, LogOut, Menu, X, BookOpen, Bot } from "lucide-react";
import { useState } from "react";
import { useNavigate, useLocation, NavLink } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/language-context";
import { Logo } from "@/components/mentor-connect/Logo";
import { Calendar } from "lucide-react";
import { LanguageToggle } from "@/components/mentor-connect/LanguageToggle";

export function BottomNav() {
  const location = useLocation();
  const { user, role: contextRole } = useAuth();
  const role = user?.role || contextRole || "student";
  const { t } = useLanguage();

  const studentTabs = [
    { path: "/dashboard", icon: Home, label: t("nav.home") },
    { path: "/student/explore", icon: Search, label: t("nav.explore") },
    { path: "/student/communities", icon: Users, label: t("nav.communities") },
    { path: "/student/leaderboard", icon: Briefcase, label: t("nav.leaderboard") }, // Swapping briefcase from jobs to leaderboard
    { path: "/student/courses", icon: BookOpen, label: "Courses" },
    { path: "/ai-mentor", icon: Bot, label: "AI Mentor" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
  ];

  const mentorTabs = [
    { path: "/mentor/dashboard", icon: LayoutDashboard, label: t("nav.dashboard") },
    { path: "/mentor/explore", icon: Search, label: t("nav.explore") },
    { path: "/mentor/communities", icon: Users, label: t("nav.communities") },
    { path: "/mentor/community", icon: MessageSquare, label: t("nav.community") },
    { path: "/mentor/courses", icon: BookOpen, label: "Courses" },
    { path: "/ai-mentor", icon: Bot, label: "AI Mentor" },
    { path: "/mentor/profile", icon: User, label: t("nav.profile") },
  ];

  const adminTabs = [
    { path: "/admin/dashboard", icon: LayoutDashboard, label: "Admin" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
  ];

  let tabs = studentTabs;
  if (role === "mentor") tabs = mentorTabs;
  if (role === "admin") tabs = adminTabs;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 lg:hidden">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.path || (tab.path !== "/" && location.pathname.startsWith(tab.path));
          const Icon = tab.icon;
          const activeColor = role === "mentor" ? "text-mentor" : "text-primary";
          
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={`flex flex-col items-center gap-1 px-3 py-1 transition-colors ${isActive ? activeColor : "text-muted-foreground"}`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileTopNav() {
  const location = useLocation();
  const { user, role: contextRole, logout } = useAuth();
  const role = user?.role || contextRole || "student";
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const studentTabs = [
    { path: "/dashboard", icon: Home, label: t("nav.home") },
    { path: "/student/explore", icon: Search, label: t("nav.explore") },
    { path: "/student/communities", icon: Users, label: t("nav.communities") },
    { path: "/student/leaderboard", icon: Briefcase, label: t("nav.leaderboard") },
    { path: "/student/courses", icon: BookOpen, label: "Courses" },
    { path: "/ai-mentor", icon: Bot, label: "AI Mentor" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
    { path: "/student/profile", icon: User, label: t("nav.profile") },
  ];

  const mentorTabs = [
    { path: "/mentor/dashboard", icon: LayoutDashboard, label: t("nav.dashboard") },
    { path: "/mentor/explore", icon: Search, label: t("nav.explore") },
    { path: "/mentor/communities", icon: Users, label: t("nav.communities") },
    { path: "/mentor/community", icon: MessageSquare, label: t("nav.community") },
    { path: "/mentor/courses", icon: BookOpen, label: "Courses" },
    { path: "/mentor/meetings", icon: Calendar, label: t("nav.meetings") },
    { path: "/ai-mentor", icon: Bot, label: "AI Mentor" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
    { path: "/mentor/profile", icon: User, label: t("nav.profile") },
  ];

  const adminTabs = [
    { path: "/admin/dashboard", icon: LayoutDashboard, label: "Admin Dashboard" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
  ];

  let tabs = studentTabs;
  if (role === "mentor") tabs = mentorTabs;
  if (role === "admin") tabs = adminTabs;

  return (
    <>
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-card/95 backdrop-blur border-b border-border z-50">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size="sm" variant={role === "mentor" ? "mentor" : "student"} />
            <span className="text-caption text-muted-foreground">{t("nav.nashik")}</span>
          </div>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="w-9 h-9 rounded-xl border border-border flex items-center justify-center text-foreground hover:bg-muted transition-colors"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {open && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute top-14 left-0 right-0 bg-card border-b border-border shadow-xl">
            <div className="px-4 py-3 border-b border-border">
              <LanguageToggle />
            </div>
            <nav className="px-2 py-3">
              {tabs.map((tab) => {
                const isActive = location.pathname === tab.path || (tab.path !== "/" && location.pathname.startsWith(tab.path));
                const Icon = tab.icon;
                const activeClass = role === "mentor"
                  ? "bg-mentor/10 text-mentor"
                  : "bg-primary/10 text-primary";

                return (
                  <NavLink
                    key={tab.path}
                    to={tab.path}
                    onClick={() => setOpen(false)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-body font-bold transition-all ${isActive ? activeClass : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"}`}
                  >
                    <Icon size={20} />
                    <span>{tab.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="px-4 py-4 border-t border-border">
              <button
                onClick={() => { setOpen(false); logout(); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-body font-bold text-destructive hover:bg-destructive/10 transition-all"
              >
                <LogOut size={20} />
                <span>{t("logout")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function DesktopTopNav() {
  const location = useLocation();
  const { user, role: contextRole, logout } = useAuth();
  const role = user?.role || contextRole || "student";
  const { t } = useLanguage();

  const studentTabs = [
    { path: "/dashboard", icon: Home, label: t("nav.home") },
    { path: "/student/explore", icon: Search, label: t("nav.explore") },
    { path: "/student/communities", icon: Users, label: t("nav.communities") },
    { path: "/student/leaderboard", icon: Briefcase, label: t("nav.leaderboard") },
    { path: "/student/courses", icon: BookOpen, label: "Courses" },
    { path: "/ai-mentor", icon: Bot, label: "AI Mentor" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
  ];

  const mentorTabs = [
    { path: "/mentor/dashboard", icon: LayoutDashboard, label: t("nav.dashboard") },
    { path: "/mentor/explore", icon: Search, label: t("nav.explore") },
    { path: "/mentor/communities", icon: Users, label: t("nav.communities") },
    { path: "/mentor/community", icon: MessageSquare, label: t("nav.community") },
    { path: "/mentor/courses", icon: BookOpen, label: "Courses" },
    { path: "/mentor/meetings", icon: Calendar, label: t("nav.meetings") },
    { path: "/ai-mentor", icon: Bot, label: "AI Mentor" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
  ];

  const adminTabs = [
    { path: "/admin/dashboard", icon: LayoutDashboard, label: "Admin Panel" },
    { path: "/messages", icon: MessagesSquare, label: t("nav.messages") },
  ];

  let tabs = studentTabs;
  if (role === "mentor") tabs = mentorTabs;
  if (role === "admin") tabs = adminTabs;

  const profilePath = role === "mentor" ? "/mentor/profile" : role === "admin" ? "/admin/dashboard" : "/student/profile";

  return (
    <header className="hidden lg:block sticky top-0 z-50 bg-card/95 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8 min-w-0">
          <NavLink to={tabs[0]?.path || "/"} className="flex items-center gap-2.5 shrink-0">
            <Logo size="sm" variant={role === "mentor" ? "mentor" : "student"} />
            <span className="text-xs text-muted-foreground border-l border-border pl-2.5 hidden xl:inline">
              {t("nav.nashik")}
            </span>
          </NavLink>

          <nav className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => {
              const isActive =
                location.pathname === tab.path ||
                (tab.path !== "/" && location.pathname.startsWith(tab.path));
              return (
                <NavLink
                  key={tab.path}
                  to={tab.path}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  {tab.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <LanguageToggle />
          {role !== "admin" && (
            <NavLink
              to={profilePath}
              className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-1.5 border border-border transition-colors ${
                location.pathname === profilePath
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              <User size={15} />
              <span>{user?.name?.split(" ")[0] || t("nav.profile")}</span>
            </NavLink>
          )}
          <button
            onClick={logout}
            className="px-3 py-1.5 rounded-md text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors flex items-center gap-1.5"
            title={t("logout")}
          >
            <LogOut size={15} />
            <span className="hidden xl:inline">{t("logout")}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
