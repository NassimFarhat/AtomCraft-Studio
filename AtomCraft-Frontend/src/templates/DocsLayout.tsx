import { SidebarProvider, SidebarTrigger } from "@atomscraft/react";
import { Outlet } from "react-router-dom";
import { ComponentNav } from "@/organisms/ComponentNav";

/** Component documentation frame: the library Sidebar beside the page (a drawer on small screens). */
export function DocsLayout() {
  return (
    <SidebarProvider>
      <div className="studio-docs">
        <ComponentNav />
        <div className="studio-docs__main">
          <div className="studio-docs__mobilebar">
            <SidebarTrigger aria-label="Browse components" />
          </div>
          <Outlet />
        </div>
      </div>
    </SidebarProvider>
  );
}
