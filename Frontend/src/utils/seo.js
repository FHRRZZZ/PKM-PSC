import { useEffect } from 'react';

const DEFAULT_TITLE = 'PSC 119 Depok | Layanan Ambulans & Kegawatdaruratan Medis 24 Jam';
const DEFAULT_DESCRIPTION =
  'UPTD PSC 119 Dinas Kesehatan Kota Depok. Layanan ambulans, evakuasi kegawatdaruratan medis 24 jam, panggilan darurat 119, panduan pertolongan pertama, dan layanan klinik Kota Depok.';
const DEFAULT_IMAGE = '/image/logo.png';
const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function upsertMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (!href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function truncateDescription(text, maxLength = 158) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return DEFAULT_DESCRIPTION;
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 3).trimEnd()}...`;
}

export function usePageSeo({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  type = 'website',
  noindex = false,
  canonicalPath,
  jsonLd = null,
} = {}) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const finalTitle = title || DEFAULT_TITLE;
    const finalDescription = truncateDescription(description);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const resolvedCanonical =
      canonicalPath !== undefined
        ? `${origin}${canonicalPath}`
        : typeof window !== 'undefined'
          ? `${origin}${window.location.pathname}${window.location.search}`
          : '';
    const resolvedImage =
      image && /^https?:\/\//i.test(image)
        ? image
        : `${origin}${image || DEFAULT_IMAGE}`;

    document.title = finalTitle;
    upsertMeta('name', 'description', finalDescription);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : DEFAULT_ROBOTS);
    upsertCanonical(resolvedCanonical);

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', finalTitle);
    upsertMeta('property', 'og:description', finalDescription);
    upsertMeta('property', 'og:url', resolvedCanonical);
    upsertMeta('property', 'og:image', resolvedImage);

    upsertMeta('name', 'twitter:title', finalTitle);
    upsertMeta('name', 'twitter:description', finalDescription);
    upsertMeta('name', 'twitter:image', resolvedImage);

    const existingScript = document.head.querySelector('script[data-page-seo="true"]');
    if (serializedJsonLd) {
      const script = existingScript || document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-page-seo', 'true');
      script.textContent = serializedJsonLd;
      if (!existingScript) document.head.appendChild(script);
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const staleScript = document.head.querySelector('script[data-page-seo="true"]');
      if (staleScript) staleScript.remove();
    };
  }, [title, description, image, type, noindex, canonicalPath, serializedJsonLd]);
}
