import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Briefcase, Building2, Eye, EyeOff, GraduationCap, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/language-context";
import { getHomeRoute } from "@/lib/navigation";
import { Logo } from "@/components/mentor-connect/Logo";
import { LanguageToggle } from "@/components/mentor-connect/LanguageToggle";
import { OtpVerification } from "@/components/auth/OtpVerification";
import api from "@/lib/api";

type AuthTab = "signin" | "signup";
type RoleTab = "student" | "mentor" | "industry_coordinator";

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, signInWithGoogle, signUp, role: contextRole, isAuthenticated, user, sendOtp, verifyOtp } = useAuth();
  const { t } = useLanguage();
  const [authTab, setAuthTab] = useState<AuthTab>((searchParams.get("mode") as AuthTab) || "signin");
  const [roleTab, setRoleTab] = useState<RoleTab>(contextRole === "mentor" ? "mentor" : "student");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [linkedinProfile, setLinkedinProfile] = useState("");
  const [officeIdCard, setOfficeIdCard] = useState<File | null>(null);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [googleClientId, setGoogleClientId] = useState<string>(import.meta.env.VITE_GOOGLE_CLIENT_ID || "");
  const [gsiReady, setGsiReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (googleClientId) return;
    api.get("/auth/google/config")
      .then((res) => {
        if (res.data?.clientId) setGoogleClientId(res.data.clientId);
      })
      .catch(() => {});
  }, [googleClientId]);

  useEffect(() => {
    if (!googleClientId) return;

    const initGsi = () => {
      const g = (window as unknown as { google?: any }).google;
      if (!g?.accounts?.id) return;

      g.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response: { credential?: string }) => {
          if (!response?.credential) {
            toast.error("Google did not return a credential.");
            return;
          }
          const res = await signInWithGoogle({
            idToken: response.credential,
            role: authTab === "signup" ? roleTab : undefined,
          });
          if (res.error) toast.error(res.error.message);
          else toast.success("Signed in with Google!");
        },
      });

      if (googleBtnRef.current) {
        googleBtnRef.current.innerHTML = "";
        g.accounts.id.renderButton(googleBtnRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          width: googleBtnRef.current.offsetWidth || 360,
        });
      }
      setGsiReady(true);
    };

    const existing = document.getElementById("google-gsi-script") as HTMLScriptElement | null;
    if (existing) {
      if ((window as unknown as { google?: any }).google?.accounts?.id) {
        initGsi();
      } else {
        existing.addEventListener("load", initGsi);
        return () => existing.removeEventListener("load", initGsi);
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "google-gsi-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    document.head.appendChild(script);
  }, [googleClientId, authTab, roleTab, signInWithGoogle]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    if (!user.onboarding_completed && (user.role === "student" || user.role === "mentor" || user.role === "industry_coordinator")) {
      navigate(`/onboarding/${user.role === "industry_coordinator" ? "student" : user.role}`);
      return;
    }
    navigate(getHomeRoute(user.role));
  }, [isAuthenticated, navigate, user]);

  const clearError = (field: string) => setErrors((previous) => ({ ...previous, [field]: "" }));

  /** Reset OTP verification state whenever role changes so stale OTPs are not carried over. */
  const handleRoleChange = (newRole: RoleTab) => {
    setRoleTab(newRole);
    setEmailVerified(false);
    setPhoneVerified(false);
    setErrors({});
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (authTab === "signup" && !name.trim()) nextErrors.name = t("auth.nameRequired");
    if (!/\S+@\S+\.\S+/.test(email.trim())) nextErrors.email = t("auth.invalidEmail");
    if (authTab === "signup" && !/^\+?[1-9]\d{9,14}$/.test(phone.trim())) {
      nextErrors.phone = "Enter a valid phone number including country code";
    }
    if (!password) nextErrors.password = t("auth.passwordRequired");
    else if (password.length < 6) nextErrors.password = t("auth.passwordShort");
    if (authTab === "signup" && roleTab === "mentor" && !linkedinProfile.trim()) nextErrors.linkedinProfile = "LinkedIn profile link is required";
    if (authTab === "signup" && roleTab === "mentor" && !officeIdCard) nextErrors.officeIdCard = "Office ID card photo is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading || !validate()) return;
    if (authTab === "signup" && (!emailVerified || !phoneVerified)) {
      toast.error("Verify both email and phone OTPs before continuing.");
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();
      const result = authTab === "signin"
        ? await signIn(cleanEmail, password, cleanPhone || undefined)
        : await signUp(
            roleTab === "mentor"
              ? (() => {
                  const formData = new FormData();
                  formData.set("name", name.trim());
                  formData.set("email", cleanEmail);
                  formData.set("phone", cleanPhone);
                  formData.set("role", roleTab);
                  formData.set("linkedinProfile", linkedinProfile.trim());
                  if (officeIdCard) formData.set("officeIdCard", officeIdCard);
                  return formData;
                })()
              : { name: name.trim(), email: cleanEmail, phone: cleanPhone, role: roleTab },
            password
          );

      if (result.error) {
        toast.error(result.error.message || "Unable to continue.");
        return;
      }

      toast.success(authTab === "signin" ? t("auth.loginSuccess") : t("auth.signupSuccess"));
    } finally {
      setLoading(false);
    }
  };

  const switchTab = (tab: AuthTab) => {
    setAuthTab(tab);
    setErrors({});
    setEmailVerified(false);
    setPhoneVerified(false);
  };

  const roleTabs: { value: RoleTab; label: string; Icon: React.ElementType }[] = [
    { value: "student",              label: t("auth.roleStudent"), Icon: GraduationCap },
    { value: "mentor",               label: t("auth.roleMentor"),  Icon: Briefcase },
    { value: "industry_coordinator", label: "Coordinator",         Icon: Users },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button onClick={() => navigate("/")} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <ArrowLeft size={17} className="text-muted-foreground" />
            <Logo size="sm" />
          </button>
          <LanguageToggle />
        </div>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="hidden lg:block lg:col-span-5 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Nashik Industry Network
          </p>
          <h2 className="font-editorial text-4xl leading-tight text-foreground">
            Real mentorship from people building in your city.
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Sign in to message verified industry mentors, join local communities, track courses, or get instant guidance from the Gemini AI Mentor.
          </p>
          <div className="border-t border-border pt-4 space-y-2 text-xs text-muted-foreground">
            <p>• 80+ active mentors across 8 industries</p>
            <p>• 1-on-1 scheduled sessions and field communities</p>
            <p>• Verified mentor profiles with LinkedIn & office ID checks</p>
          </div>
        </div>

        <div className="lg:col-span-7 w-full max-w-md mx-auto lg:ml-auto lg:mr-0">

        <div className="flex rounded-xl border border-border bg-muted p-1 mb-6">
          {(["signin", "signup"] as AuthTab[]).map((tab) => (
            <button key={tab} type="button" onClick={() => switchTab(tab)} className={`flex-1 py-2.5 rounded-lg text-body font-medium transition-all ${authTab === tab ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              {tab === "signin" ? t("signIn") : t("signUp")}
            </button>
          ))}
        </div>

        <div className="bg-card rounded-2xl border border-border shadow-card p-6 space-y-5">
          <div>
            <h1 className="text-h2 text-foreground">{authTab === "signin" ? t("auth.signInTitle") : t("auth.signUpTitle")}</h1>
            <p className="text-body text-muted-foreground mt-1">{authTab === "signin" ? t("auth.signInSubtitle") : t("auth.signUpSubtitle")}</p>
          </div>

          {authTab === "signup" && (
            <div className="grid grid-cols-3 gap-2">
              {roleTabs.map(({ value, label, Icon }) => (
                <button key={value} type="button" onClick={() => handleRoleChange(value)} className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all ${roleTab === value ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-muted-foreground"}`}>
                  <Icon size={22} />
                  <span className="text-caption font-medium text-center">{label}</span>
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {authTab === "signup" && (
              <div>
                <input value={name} onChange={(event) => { setName(event.target.value); clearError("name"); }} placeholder={t("fullName")} className={`w-full px-4 py-3 rounded-lg border ${errors.name ? "border-destructive" : "border-input"} bg-background text-foreground text-body focus:ring-2 focus:ring-primary/30 outline-none transition-all`} />
                {errors.name && <p className="text-caption text-destructive mt-1">{errors.name}</p>}
              </div>
            )}

            {authTab === "signup" && roleTab === "mentor" && (
              <div className="space-y-4 rounded-xl border border-border bg-muted/30 p-4">
                <div>
                  <label className="text-caption font-medium text-muted-foreground">LinkedIn Profile Link</label>
                  <input type="url" value={linkedinProfile} onChange={(event) => { setLinkedinProfile(event.target.value); clearError("linkedinProfile"); }} placeholder="https://www.linkedin.com/in/your-profile" className={`mt-2 w-full px-4 py-3 rounded-lg border ${errors.linkedinProfile ? "border-destructive" : "border-input"} bg-background text-foreground text-body focus:ring-2 focus:ring-primary/30 outline-none transition-all`} />
                  {errors.linkedinProfile && <p className="text-caption text-destructive mt-1">{errors.linkedinProfile}</p>}
                </div>
                <div>
                  <label className={`block w-full px-4 py-3 rounded-lg border ${errors.officeIdCard ? "border-destructive" : "border-input"} bg-background text-body text-foreground cursor-pointer`}>
                    <span>{officeIdCard ? officeIdCard.name : "Choose office ID card image"}</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(event) => { setOfficeIdCard(event.target.files?.[0] || null); clearError("officeIdCard"); }} />
                  </label>
                  {errors.officeIdCard && <p className="text-caption text-destructive mt-1">{errors.officeIdCard}</p>}
                </div>
              </div>
            )}

            <div>
              <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); clearError("email"); }} placeholder={t("email")} className={`w-full px-4 py-3 rounded-lg border ${errors.email ? "border-destructive" : "border-input"} bg-background text-foreground text-body focus:ring-2 focus:ring-primary/30 outline-none transition-all`} />
              {errors.email && <p className="text-caption text-destructive mt-1">{errors.email}</p>}
            </div>

            {authTab === "signup" && (
              <>
                <div>
                  <input type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); clearError("phone"); }} placeholder="Phone number with country code (e.g. +919876543210)" className={`w-full px-4 py-3 rounded-lg border ${errors.phone ? "border-destructive" : "border-input"} bg-background text-foreground text-body focus:ring-2 focus:ring-primary/30 outline-none transition-all`} />
                  {errors.phone && <p className="text-caption text-destructive mt-1">{errors.phone}</p>}
                </div>

                <OtpVerification
                  identifier={email}
                  type="email"
                  purpose="signup"
                  onVerifiedChange={setEmailVerified}
                  sendOtp={sendOtp}
                  verifyOtp={verifyOtp}
                />
                <OtpVerification
                  identifier={phone}
                  type="phone"
                  purpose="signup"
                  onVerifiedChange={setPhoneVerified}
                  sendOtp={sendOtp}
                  verifyOtp={verifyOtp}
                />
              </>
            )}

            <div>
              <div className="relative">
                <input type={showPass ? "text" : "password"} value={password} onChange={(event) => { setPassword(event.target.value); clearError("password"); }} placeholder={t("password")} className={`w-full px-4 py-3 pr-11 rounded-lg border ${errors.password ? "border-destructive" : "border-input"} bg-background text-foreground text-body focus:ring-2 focus:ring-primary/30 outline-none transition-all`} />
                <button type="button" onClick={() => setShowPass((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPass ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
              {errors.password && <p className="text-caption text-destructive mt-1">{errors.password}</p>}
            </div>

            <button type="submit" disabled={loading || (authTab === "signup" && (!emailVerified || !phoneVerified))} className="btn-primary w-full">
              {loading ? "Continuing..." : authTab === "signin" ? t("signIn") : "Create Account"}
            </button>
            {authTab === "signup" && (!emailVerified || !phoneVerified) && (
              <p className="text-caption text-muted-foreground text-center">Verify both email and phone OTPs to continue.</p>
            )}
          </form>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <div ref={googleBtnRef} className={gsiReady ? "w-full flex justify-center" : "hidden"} />

          {!gsiReady && (
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                const g = (window as unknown as { google?: any }).google;
                if (!googleClientId) {
                  toast.info("Google Client ID is not configured yet.");
                  return;
                }
                if (g?.accounts?.oauth2?.initCodeClient) {
                  const client = g.accounts.oauth2.initCodeClient({
                    client_id: googleClientId,
                    scope: "openid email profile",
                    ux_mode: "popup",
                    callback: async (resp: { code?: string; error?: string }) => {
                      if (resp?.error || !resp?.code) {
                        toast.error(resp?.error || "Google sign-in was cancelled.");
                        return;
                      }
                      const res = await signInWithGoogle({
                        code: resp.code,
                        redirectUri: "postmessage",
                        role: authTab === "signup" ? roleTab : undefined,
                      });
                      if (res.error) toast.error(res.error.message);
                      else toast.success("Signed in with Google!");
                    },
                  });
                  client.requestCode();
                  return;
                }
                toast.error("Google Sign-In script is still loading or blocked by browser. Please disable ad-blockers and refresh.");
              }}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-border bg-background hover:bg-muted/60 text-foreground text-sm font-medium transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google
            </button>
          )}

          <p className="pt-2 text-caption text-muted-foreground text-center">
            {authTab === "signup" ? t("alreadyHaveAccount") : t("dontHaveAccount")}{" "}
            <button type="button" onClick={() => switchTab(authTab === "signup" ? "signin" : "signup")} className="text-primary font-medium hover:underline">
              {authTab === "signup" ? t("signIn") : t("signUp")}
            </button>
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
