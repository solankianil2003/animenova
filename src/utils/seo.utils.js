function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(url) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", url);
}

function upsertJsonLd(data) {
  const id = "dynamic-seo-ld";
  let script = document.getElementById(id);
  if (!data) {
    script?.remove();
    return;
  }
  if (!script) {
    script = document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

/**
 * Updates document title, meta description, Open Graph, Twitter cards,
 * canonical URL (using window.location.origin so domain TLD changes work automatically),
 * and JSON-LD structured data for Google Search.
 */
export function updatePageSeo({
  title,
  description,
  keywords,
  image,
  type = "website",
  robots = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  canonicalPath,
  jsonLd,
}) {
  if (typeof document === "undefined" || typeof window === "undefined") return;

  const origin = window.location.origin;
  const canonicalUrl = `${origin}${canonicalPath ?? window.location.pathname}`;
  const absoluteImage = image
    ? image.startsWith("http")
      ? image
      : `${origin}${image.startsWith("/") ? image : `/${image}`}`
    : `${origin}/homepage.png`;

  if (title) {
    document.title = title;
    upsertMeta("property", "og:title", title);
    upsertMeta("name", "twitter:title", title);
  }

  if (description) {
    const cleanDesc = String(description).replace(/\s+/g, " ").trim().slice(0, 160);
    upsertMeta("name", "description", cleanDesc);
    upsertMeta("property", "og:description", cleanDesc);
    upsertMeta("name", "twitter:description", cleanDesc);
  }

  if (keywords) {
    upsertMeta("name", "keywords", keywords);
  }

  upsertMeta("name", "robots", robots);
  upsertMeta("property", "og:type", type);
  upsertMeta("property", "og:url", canonicalUrl);
  upsertMeta("property", "og:image", absoluteImage);
  upsertMeta("name", "twitter:image", absoluteImage);
  upsertCanonical(canonicalUrl);
  upsertJsonLd(jsonLd);
}
