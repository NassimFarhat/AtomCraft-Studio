import { useEffect } from "react";

const SITE_NAME = "AtomCraft Studio";
const ORIGIN = "https://atom-craft.tech";
const DEFAULT_DESCRIPTION =
  "Explore every AtomCraft component, tune real props, compose interfaces and export working code. Light and dark, ten themes, density, shape and contrast — applied live.";

function upsertMeta(selector: string, attr: "name" | "property", key: string, content: string): HTMLMetaElement {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
  return el;
}

function upsertCanonical(href: string): HTMLLinkElement {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
  return el;
}

/**
 * Sets the document title and the visibility metadata for the current page
 * (description, canonical URL, Open Graph and Twitter tags), restoring the
 * previous values on unmount so client-side navigation stays accurate.
 */
export function usePageTitle(title: string, description: string = DEFAULT_DESCRIPTION): void {
  useEffect(() => {
    const fullTitle = `${title} | ${SITE_NAME}`;
    const path = window.location.pathname;
    const url = `${ORIGIN}${path}`;

    const previousTitle = document.title;
    document.title = fullTitle;

    const nodes = [
      upsertMeta('meta[name="description"]', "name", "description", description),
      upsertMeta('meta[property="og:title"]', "property", "og:title", fullTitle),
      upsertMeta('meta[property="og:description"]', "property", "og:description", description),
      upsertMeta('meta[property="og:url"]', "property", "og:url", url),
      upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", fullTitle),
      upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", description),
      upsertCanonical(url),
    ];
    const previous = nodes.map((node) => node.getAttribute("content") ?? node.getAttribute("href"));

    return () => {
      document.title = previousTitle;
      nodes.forEach((node, index) => {
        const value = previous[index];
        if (value === null || value === undefined) {
          node.removeAttribute("content");
          node.removeAttribute("href");
        } else if (node.tagName === "LINK") {
          node.setAttribute("href", value);
        } else {
          node.setAttribute("content", value);
        }
      });
    };
  }, [title, description]);
}