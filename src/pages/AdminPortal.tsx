import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Eye, EyeOff, ArrowLeft, Lock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { Logo } from "@/components/mentor-connect/Logo";

export default function AdminPortal() {
  const navigate = useNavigate();
  const { signIn, isAuthenticated, user, isInitialized, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isInitialized && isAuthenticated && user?.role === "admin") {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [isInitialized, isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Enter admin email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await signIn(email.trim().toLowerCase(), password);
      if (res.error) {
        toast.error(res.error.message || "Admin sign-in failed.");
        return;
      }

      const stored = localStorage.getItem("user");
      const parsed = stored ? JSON.parse(stored) : null;
      if (parsed?.role !== "admin") {
        toast.error("This account does not have administrator privileges.");
        logout();
        return;
      }

      toast.success("Welcome to the Admin Control Panel");
      navigate("/admin/dashboard", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={16} /> Public Website
          </button>
          <Logo size="sm" />
        </div>

        <div className="surface-elevated p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h1 className="text-h2 text-foreground">Admin Control Portal</h1>
              <p className="text-caption text-muted-foreground">
                Sign in to manage CMS content, mentors, and platform operations
              </p>
            </div>
          </div>

          {isAuthenticated && user && user.role !== "admin" && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center justify-between gap-2">
              <span>Signed in as {user.email} ({user.role}). Admin role required.</span>
              <button type="button" onClick={logout} className="font-semibold underline shrink-0">
                Switch
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mentorconnect.local"
                className="w-full px-3.5 py-2.5 rounded-lg border border-input bg-background text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/25"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-input bg-background text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              <Lock size={15} />
              {loading ? "Verifying..." : "Open Admin Panel"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
