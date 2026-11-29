import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage } from "@atomscraft/react";
import { NavLink } from "react-router-dom";

export interface StudioBreadcrumbItem {
  label: string;
  to: string;
}

export interface StudioBreadcrumbProps {
  items?: readonly StudioBreadcrumbItem[];
  current: string;
}

/** Shared page trail for Studio surfaces, built from the published Breadcrumb molecule. */
export function StudioBreadcrumb({ items = [], current }: StudioBreadcrumbProps) {
  return (
    <Breadcrumb className="studio-page-breadcrumb">
      <BreadcrumbItem>
        <BreadcrumbLink asChild>
          <NavLink to="/">Home</NavLink>
        </BreadcrumbLink>
      </BreadcrumbItem>
      {items.map((item) => (
        <BreadcrumbItem key={item.to}>
          <BreadcrumbLink asChild>
            <NavLink to={item.to}>{item.label}</NavLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
      ))}
      <BreadcrumbItem>
        <BreadcrumbPage>{current}</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumb>
  );
}
