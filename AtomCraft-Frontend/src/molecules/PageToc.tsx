import { Link, Heading } from "@atomscraft/react";
import { focusSection } from "@/hooks/useHashFocus";
import type { SkipTarget } from "./SkipBar";

export interface PageTocProps {
  items: SkipTarget[];
  title?: string;
  /** Id for the nav landmark so it can be a skip target itself. */
  id?: string;
}

/** In-page table of contents: every entry is a real link to a section id. */
export function PageToc({ items, title = "On this page", id = "page-toc" }: PageTocProps) {
  const headingId = `${id}-heading`;
  return (
    <nav id={id} className="studio-toc" aria-labelledby={headingId}>
      <Heading id={headingId} level={2} size="5" data-section-heading="" tabIndex={-1}>
        {title}
      </Heading>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`#${item.id}`}
              onClick={(event) => {
                event.preventDefault();
                history.replaceState(null, "", `#${item.id}`);
                focusSection(item.id);
              }}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
