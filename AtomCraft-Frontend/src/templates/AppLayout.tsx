import { Suspense } from "react";
import { SkipLink, Spinner } from "@atomscraft/react";
import { Outlet } from "react-router-dom";
import { AiAssistant } from "@/organisms/AiAssistant";
import { GlobalSearch } from "@/organisms/GlobalSearch";
import { LiveRegion } from "@/organisms/LiveRegion";
import { SiteFooter } from "@/organisms/SiteFooter";
import { SiteHeader } from "@/organisms/SiteHeader";
import { UpsellDialog } from "@/organisms/UpsellDialog";

/** The page frame: skip links, header, routed content, footer and global overlays. */
export function AppLayout() {
  return (
    <div className="studio-shell">
      <nav aria-label="Skip links">
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <SkipLink href="#site-navigation">Skip to navigation</SkipLink>
      </nav>
      <SiteHeader />
      <main id="main-content" className="studio-main" tabIndex={-1}>
        <Suspense
          fallback={
            <div className="studio-route-loading">
              <Spinner size="lg" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
      <LiveRegion />
      <AiAssistant />
      <UpsellDialog />
      <GlobalSearch />
    </div>
  );
}
