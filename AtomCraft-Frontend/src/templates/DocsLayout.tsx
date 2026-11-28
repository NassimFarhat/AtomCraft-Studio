import { Outlet } from "react-router-dom";
import { ComponentNav } from "@/organisms/ComponentNav";

/** Component documentation frame: a sticky component list beside the page. */
export function DocsLayout() {
  return (
    <div className="studio-container studio-container--wide studio-docs">
      <aside className="studio-docs__aside">
        <details className="studio-docs__toggle" open>
          <summary>Browse components</summary>
          <ComponentNav />
        </details>
      </aside>
      <div className="studio-docs__main">
        <Outlet />
      </div>
    </div>
  );
}
