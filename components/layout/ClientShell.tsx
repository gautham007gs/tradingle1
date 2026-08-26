"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/useTheme";
import { AuthProvider } from "@/hooks/useAuth";
import SiteStatusGate from "@/components/cms/SiteStatusGate";
import TopNav from "@/components/news/TopNav";
import QuickLinks from "@/components/news/QuickLinks";
import AuthModal from "@/components/news/AuthModal";
import CookieConsent from "@/components/news/CookieConsent";
import type { NavigationData } from "@/navData";

export default function ClientShell({
  children,
  navData,
}: {
  children: React.ReactNode;
  navData?: NavigationData | null;
}) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <SiteStatusGate>
            <a href="#main-content" className="skip-to-content">
              Skip to content
            </a>
            <AuthModal />
            <CookieConsent />
            <div className="trd-layout-page min-h-screen bg-background flex flex-col">
              <TopNav navData={navData} />
              <QuickLinks />
              <div className="flex flex-1 flex-col">{children}</div>
            </div>
          </SiteStatusGate>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
