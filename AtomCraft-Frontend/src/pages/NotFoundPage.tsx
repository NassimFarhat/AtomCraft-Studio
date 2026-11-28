import { Button, EmptyState } from "@atomscraft/react";
import { NavLink } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";

/** The 404 page. It explains what happened and offers the three useful ways out. */
export function NotFoundPage() {
  usePageTitle("Page not found");
  return (
    <div className="studio-container studio-section">
      <EmptyState
        title="404: this page does not exist"
        description="The link may be old or mistyped. Here is where most people want to go."
        actions={
          <span className="studio-toolbar-row">
            <Button asChild>
              <NavLink to="/explorer">Browse components</NavLink>
            </Button>
            <Button asChild variant="outline" tone="neutral">
              <NavLink to="/studio">Open the Studio</NavLink>
            </Button>
            <Button asChild variant="ghost" tone="neutral">
              <NavLink to="/">Go home</NavLink>
            </Button>
          </span>
        }
      />
    </div>
  );
}
