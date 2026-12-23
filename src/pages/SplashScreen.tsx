import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/language-context";
import { Logo } from "@/components/mentor-connect/Logo";
import { LanguageToggle } from "@/components/mentor-connect/LanguageToggle";
import { getHomeRoute } from "@/lib/navigation";
import { industries } from "@/lib/constants";
import { ArrowRight, CheckCircle2, Megaphone, Star } from "lucide-react";
import api from "@/lib/api";

interface PublicMentor {
  _id: string;
  name: string;
  company?: string;
  industry?: string;
  avatar?: string;
  averageRating?: number;
}

interface CmsPayload {
  heroTitle?: string;
  heroSubtitle?: string;
  announcementEnabled?: boolean;
  announcementText?: string;
  announcementLink?: string;
  featuredIndustries?: string[];
  faqs?: { _id?: string; question: string; answer: string }[];
}

export default function SplashScreen() {
  const navigate = useNavigate();
  const { setRole, isAuthenticated, user, isInitialized, isNewUser } = useAuth();
  const { t } = useLanguage();
  const [cms, setCms] = useState<CmsPayload | null>(null);
  const [topMentors, setTopMentors] = useState<PublicMentor[]>([]);

  useEffect(() => {
    if (isInitialized && isAuthenticated && user) {
      if (user.role === "admin") {
        navigate(getHomeRoute("admin"), { replace: true });
      } else if (isNewUser) {
        navigate(`/onboarding/${user.role}`, { replace: true });
      } else {
        navigate(getHomeRoute(user.role as "student" | "mentor" | "industry_coordinator" | "admin"), { replace: true });
      }
    }
  }, [isInitialized, isAuthenticated, user, isNewUser, navigate]);

  useEffect(() => {
    api.get("/cms")
      .then((res) => {
        if (res.data?.data) setCms(res.data.data);
      })
      .catch(() => {});

    api.get("/users/leaderboard")
      .then((res) => {
        if (Array.isArray(res.data?.data)) {
          setTopMentors(res.data.data.slice(0, 4));
        }
      })
      .catch(() => {});
  }, []);

  const handleRoleSelection = (role: "student" | "mentor") => {
    if (setRole) setRole(role);
    navigate("/login?mode=signup");
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayIndustries = cms?.featuredIndustries?.length ? cms.featuredIndustries : industries;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Announcement Strip (CMS-controlled) */}
      {cms?.announcementEnabled && cms?.announcementText && (
        <div className="bg-primary text-primary-foreground text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
            <Megaphone size={14} className="shrink-0" />
            <span>{cms.announcementText}</span>
          </div>
        </div>
      )}

      {/* Top Website Header */}
      <header className="sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Logo size="md" />
          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <button
              type="button"
              onClick={() => document.getElementById("industries")?.scrollIntoView({ behavior: "smooth" })}
              className="hover:text-foreground transition-colors"
            >
              Industries
            </button>
            <button
              type="button"
              onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })}
              className="hover:text-foreground transition-colors"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" })}
              className="hover:text-foreground transition-colors"
            >
              FAQ
            </button>
          </nav>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <button
              onClick={() => navigate("/login")}
              className="btn-ghost text-sm"
            >
              {t("signIn")}
            </button>
            <button
              onClick={() => handleRoleSelection("student")}
              className="btn-primary text-sm"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                Nashik Local Industry Mentorship
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] leading-[1.1] text-foreground font-medium">
                {cms?.heroTitle || t("splash.title")}
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
                {cms?.heroSubtitle || t("splash.subtitle")}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => handleRoleSelection("student")}
                  className="btn-primary h-11 px-6 text-sm"
                >
                  I'm a Student — Find a Mentor <ArrowRight size={16} />
                </button>
                <button
                  onClick={() => handleRoleSelection("mentor")}
                  className="btn-outline h-11 px-6 text-sm"
                >
                  I'm a Mentor — Join Network
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-primary" /> 80+ verified industry mentors
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-primary" /> 8 core local fields
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-primary" /> 24/7 Gemini AI Mentor
                </span>
              </div>
            </div>

            {/* Right: Live Mentor Snapshot */}
            <div className="lg:col-span-5">
              <div className="surface-elevated p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Active Mentors in Nashik</h2>
                    <p className="text-xs text-muted-foreground">Verified practitioners ready for 1-on-1 guidance</p>
                  </div>
                  <button
                    onClick={() => navigate("/login")}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Browse all
                  </button>
                </div>

                <div className="divide-y divide-border">
                  {topMentors.length > 0 ? (
                    topMentors.map((mentor) => (
                      <div key={mentor._id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={
                              mentor.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(mentor.name)}&background=0D5C54&color=ffffff`
                            }
                            alt={mentor.name}
                            className="w-10 h-10 rounded-full object-cover border border-border shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{mentor.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {mentor.company || "Nashik Industry"} · {mentor.industry || "Software"}
                            </p>
                          </div>
                        </div>
                        <div className="inline-flex items-center gap-1 text-xs font-medium text-foreground shrink-0">
                          <Star size={13} className="fill-amber-500 text-amber-500" />
                          <span>{(mentor.averageRating || 4.8).toFixed(1)}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-xs text-muted-foreground text-center">
                      Sign in to explore mentors across all 8 industries.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Industries Strip */}
        <section id="industries" className="border-y border-border bg-card">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-semibold text-foreground">Industries Covered</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  10 dedicated mentors per field across Nashik's growing sectors.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {displayIndustries.map((ind) => (
                <button
                  key={ind}
                  onClick={() => handleRoleSelection("student")}
                  className="px-3 py-2.5 rounded-md border border-border bg-background hover:border-primary hover:text-primary text-sm font-medium text-foreground transition-colors text-center"
                >
                  {ind}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <h2 className="text-2xl font-semibold text-foreground mb-8">How MentorConnect works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Pick your field & goals",
                desc: "Create a student or coordinator account and tell us which industry skills you want to build.",
              },
              {
                step: "02",
                title: "Connect with local mentors",
                desc: "Browse verified practitioners from Nashik companies, join field communities, or book 1-on-1 meetings.",
              },
              {
                step: "03",
                title: "Use AI Mentor anytime",
                desc: "Get instant portfolio feedback, interview prep, and 90-day career roadmaps from our Gemini AI Mentor.",
              },
            ].map((item) => (
              <div key={item.step} className="surface-card p-6 space-y-2">
                <span className="text-xs font-mono font-semibold text-primary">{item.step}</span>
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CMS FAQs */}
        {cms?.faqs && cms.faqs.length > 0 && (
          <section id="faq" className="border-t border-border bg-card">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
              <h2 className="text-2xl font-semibold text-foreground mb-6">Frequently asked questions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {cms.faqs.map((faq, idx) => (
                  <div key={faq._id || idx} className="p-5 rounded-lg border border-border bg-background space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">{faq.question}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>MentorConnect · Nashik Local Industry Network</span>
          <span>Connecting students with verified industry practitioners</span>
        </div>
      </footer>
    </div>
  );
}
