import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import { ABOUT, FAQ, PERSON, SERVICES, SITE } from "./data";

// Used at build time only, by scripts/prerender.mjs.
export function render() {
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// schema.org data for the page head, built from the same content the page shows.
export function structuredData() {
  const id = (frag: string) => `${SITE.url}#${frag}`;
  const address = { "@type": "PostalAddress", addressLocality: PERSON.city, addressRegion: PERSON.city, addressCountry: "IR" };
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": id("website"), url: SITE.url, name: PERSON.name, inLanguage: "fa-IR" },
      {
        "@type": "ProfilePage",
        "@id": id("profile"),
        url: SITE.url,
        name: SITE.title,
        description: SITE.description,
        inLanguage: "fa-IR",
        isPartOf: { "@id": id("website") },
        mainEntity: { "@id": id("person") },
      },
      {
        "@type": "Person",
        "@id": id("person"),
        name: PERSON.name,
        alternateName: "Behzad Jamshidi",
        jobTitle: PERSON.role,
        url: SITE.url,
        // Switches to the portrait as soon as ABOUT.photo is set.
        image: ABOUT.photo ? `${SITE.url}${ABOUT.photo.replace(/^\//, "")}` : `${SITE.url}brand/logo-512.png`,
        email: `mailto:${PERSON.email}`,
        telephone: `+${PERSON.phoneIntl}`,
        address,
        knowsAbout: ["مشاوره کسب‌وکار", "توسعه کسب‌وکار", "دیجیتال مارکتینگ", "فروش آنلاین", "سیستم‌های پرداخت", "هویت برند", "CRM"],
        sameAs: [PERSON.socials.linkedin, PERSON.socials.instagram],
      },
      {
        "@type": "ProfessionalService",
        "@id": id("service"),
        name: `مشاوره کسب‌وکار و دیجیتال مارکتینگ ${PERSON.name}`,
        url: SITE.url,
        image: `${SITE.url}og-bj.jpg`,
        logo: `${SITE.url}brand/logo-512.png`,
        telephone: `+${PERSON.phoneIntl}`,
        email: PERSON.email,
        address,
        areaServed: [{ "@type": "City", name: PERSON.city }, { "@type": "Country", name: "ایران" }],
        founder: { "@id": id("person") },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "خدمات",
          itemListElement: SERVICES.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.title, description: s.description },
          })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": id("faq"),
        mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}
