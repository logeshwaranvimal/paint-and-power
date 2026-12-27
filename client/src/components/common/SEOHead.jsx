import { useEffect } from 'react';

export function SEOHead({ title, description, canonical, noIndex = false, jsonLd = null }) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | Paint & Power`
      : 'Paint & Power — Color Your World. Power Your Life.';
    document.title = fullTitle;

    const setMeta = (name, content, attr = 'name') => {
      if (!content) return;
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    if (description) {
      setMeta('description', description);
      setMeta('og:description', description, 'property');
    }
    setMeta('og:title', fullTitle, 'property');
    setMeta('og:type', 'website', 'property');
    setMeta('robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    if (canonical) {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', canonical);
    }

    let script = document.getElementById('pp-jsonld');
    if (jsonLd) {
      if (!script) {
        script = document.createElement('script');
        script.id = 'pp-jsonld';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    } else if (script) {
      script.remove();
    }
  }, [title, description, canonical, noIndex, jsonLd]);

  return null;
}
