import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useCallback,
} from "react";
import api from "./api";
import { Role, User } from "./types";
import { sendFirebasePhoneOtp, verifyFirebasePhoneOtp } from "./firebase";
import { executeRecaptcha } from "./recaptcha";

interface AuthContextType {
  user: User | null;
  role: Role;
  setRole: (role: Role) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  isNewUser: boolean;
  signIn: (email: string, password: string, phone?: string) => Promise<{ success: boolean; error?: { message: string } }>;
  signInWithGoogle: (payload: { idToken?: string; code?: string; redirectUri?: string; role?: string }) => Promise<{ success: boolean; error?: { message: string } }>;
  signUp: (userData: any, password: string) => Promise<{ success: boolean; error?: { message: string } }>;
  sendOtp: (identifier: string, type: "email" | "phone", purpose: "signup" | "login") => Promise<{ success: boolean; message?: string; error?: { message: string } }>;
  verifyOtp: (identifier: string, type: "email" | "phone", purpose: "signup" | "login", otp: string) => Promise<{ success: boolean; message?: string; error?: { message: string } }>;
  updateUser: (data: Partial<User> | FormData) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Maps a raw API payload to the local User shape. */
function mapPayloadToUser(payload: any): User {
  const followersCount =
    typeof payload.followersCount === "number"
      ? payload.followersCount
      : Array.isArray(payload.followers)
        ? payload.followers.length
        : typeof payload.followers === "number"
          ? payload.followers
          : 0;
  const followingCount =
    typeof payload.followingCount === "number"
      ? payload.followingCount
      : Array.isArray(payload.following)
        ? payload.following.length
        : typeof payload.following === "number"
          ? payload.following
          : 0;

  return {
    id: payload._id || payload.id,
    name: payload.name || "",
    email: payload.email || "",
    phone: payload.phone || "",
    role: payload.role as Role,
    avatar: payload.avatar,
    isActive: payload.isActive,
    industries: payload.industries || [],
    skills: payload.skills || [],
    goals: payload.goals,
    company: payload.company,
    experience: payload.experience,
    guidance: payload.guidance,
    followersCount,
    followingCount,
    onboarding_completed: payload.onboarding_completed ?? false,
    following: payload.following || [],
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRoleState] = useState<Role>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const setRole = useCallback((newRole: Role) => {
    setRoleState(newRole);
  }, []);

  const logout = useCallback(() => {
    localStorage.clear();
    setUser(null);
    setRoleState(null);
    window.location.href = "/login";
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setUser(null);
      setRoleState(null);
      setIsInitialized(true);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.get("/users/profile");
      const payload = res.data?.data || res.data?.user;

      if (payload) {
        const mappedUser = mapPayloadToUser(payload);
        setUser(mappedUser);
        setRoleState(mappedUser.role);
        localStorage.setItem("user", JSON.stringify(mappedUser));
      }
    } catch (err) {
      console.warn("Profile refresh failed, maintaining local state.");
      const stored = localStorage.getItem("user");
      if (stored) {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        setRoleState(parsed.role);
      }
    } finally {
      setIsInitialized(true);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const signIn = async (email: string, password: string, phone?: string) => {
    setIsLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password, ...(phone ? { phone } : {}) });
      const { token, user: loggedUser } = res.data || {};

      if (token && loggedUser) {
        localStorage.setItem("token", token);
        await refreshUser();
        return { success: true };
      }
      return { success: false, error: { message: "Invalid response from server" } };
    } catch (err: any) {
      return {
        success: false,
        error: { message: err?.response?.data?.message || "Login failed" },
      };
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithGoogle = async (payload: { idToken?: string; code?: string; redirectUri?: string; role?: string }) => {
    setIsLoading(true);
    try {
      const res = await api.post("/auth/google", payload);
      const { token, user: loggedUser } = res.data || {};

      if (token && loggedUser) {
        localStorage.setItem("token", token);
        await refreshUser();
        return { success: true };
      }
      return { success: false, error: { message: "Invalid response from server" } };
    } catch (err: any) {
      return {
        success: false,
        error: { message: err?.response?.data?.message || "Google authentication failed" },
      };
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (userData: any, password: string) => {
    setIsLoading(true);
    try {
      const payload = userData instanceof FormData ? userData : { ...userData, password };

      if (payload instanceof FormData) {
        payload.set("password", password);
      }

      const res = await api.post("/auth/register", payload);
      const { token, user: newUser } = res.data || {};

      if (token && newUser) {
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(newUser));
        setUser(newUser);
        setRoleState(newUser.role);
        return { success: true };
      }
      return { success: false, error: { message: "Signup failed" } };
    } catch (err: any) {
      return {
        success: false,
        error: { message: err?.response?.data?.message || "Signup failed" },
      };
    } finally {
      setIsLoading(false);
    }
  };

  // ── OTP helpers ──────────────────────────────────────────────────────────
  // These do NOT set isLoading because OTP send/verify is a background action
  // on the auth form – setting global loading blocks the entire form UI.

  const sendOtp = async (
    identifier: string,
    type: "email" | "phone",
    purpose: "signup" | "login"
  ) => {
    try {
      const recaptchaToken = await executeRecaptcha(type === "email" ? "EMAIL_OTP_SEND" : "PHONE_OTP_SEND");
      if (type === "phone") {
        await sendFirebasePhoneOtp(identifier);
        return { success: true, message: "Phone OTP sent." };
      }
      const res = await api.post("/otp/send", { identifier, type, purpose, recaptchaToken });
      return { success: true, message: res.data?.message };
    } catch (err: any) {
      return {
        success: false,
        error: { message: err?.response?.data?.message || "Failed to send OTP" },
      };
    }
  };

  const verifyOtp = async (
    identifier: string,
    type: "email" | "phone",
    purpose: "signup" | "login",
    otp: string
  ) => {
    try {
      const firebaseIdToken = type === "phone" ? await verifyFirebasePhoneOtp(otp) : undefined;
      const res = await api.post("/otp/verify", { identifier, type, purpose, otp, firebaseIdToken });
      return { success: true, message: res.data?.message };
    } catch (err: any) {
      return {
        success: false,
        error: { message: err?.response?.data?.message || "Verification failed" },
      };
    }
  };

  const updateUser = async (data: Partial<User> | FormData) => {
    try {
      const res =
        data instanceof FormData
          ? await api.put("/users/profile", data, {
              headers: { "Content-Type": "multipart/form-data" },
            })
          : await api.put("/users/profile", data);

      const payload = res.data?.data || res.data?.user;
      if (payload) {
        const mappedUser = mapPayloadToUser(payload);
        setUser(mappedUser);
        setRoleState(mappedUser.role);
        localStorage.setItem("user", JSON.stringify(mappedUser));
      }
    } catch (err) {
      console.error("Update user failed:", err);
      throw err;
    }
  };

  const isNewUser = !!user && user.onboarding_completed === false;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        setRole,
        logout,
        isAuthenticated: !!user,
        isInitialized,
        isLoading,
        isNewUser,
        signIn,
        signInWithGoogle,
        signUp,
        sendOtp,
        verifyOtp,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
