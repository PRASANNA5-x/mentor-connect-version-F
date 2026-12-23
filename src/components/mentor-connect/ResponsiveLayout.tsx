import { ReactNode } from "react";
import { BottomNav, DesktopTopNav, MobileTopNav } from "./BottomNav";
import { useAuth } from "@/lib/auth-context";

interface ResponsiveLayoutProps {
  children: ReactNode;
  hideNav?: boolean;
}

export function ResponsiveLayout({ children, hideNav }: ResponsiveLayoutProps) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated || hideNav) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <DesktopTopNav />
      <MobileTopNav />
      <main className="flex-1 pt-14 lg:pt-0 pb-20 lg:pb-10">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
