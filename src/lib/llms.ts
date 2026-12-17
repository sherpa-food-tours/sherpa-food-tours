import he from "he";
import { wp } from "@/lib/wp";
import { safeFetch } from "@/app/utils/safeFetch";
import { slugify } from "@/app/helpers/slugify";
import { getAllTravelGuides } from "@/app/utils/all-travel-guide";

/**
 * llms.txt y llms-full.txt se arman con los mismos datos que el sitemap.
 *
 * Antes eran dos archivos fijos en /public. Cuando los artículos pasaron de
 * /travel-guide/<ciudad>/ a /travel-guide/<ciudad>-food-tours/, y algunos tours cambiaron
 * de slug, los archivos siguieron apuntando a las URLs viejas: casi todos los links
 * redirigían y algunos daban 404. Generándolos desde WordPress no se vuelven a quedar
 * atrás. Si se cambia cómo se arma una URL acá, cambiarla también en sitemap.ts.
 */

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || "https://www.sherpafoodtours.com").replace(/\/$/, "");

const SUMMARY = "Authentic food tours and culinary experiences in the world's most vibrant cities since 2019.";

// Datos que no salen de WordPress. Mantenerlos iguales a lo que muestra el sitio y el
// schema: la auditoría marcó que llms.txt decía "4,600+ reviews" y el resto "17,000+".
const KEY_FACTS = [
  "Founded: 2019",
  "Headquarters: United Kingdom (UK00004135333)",
  "Co-founders: Alex Pels (Michelin Guide-recognized chef) and Guille Borthwick",
  "Award: TripAdvisor Travelers' Choice Best of the Best (2024) - #1 Food Experience Worldwide",
  "Reviews: 17,000+ combined (2,000 Google + 15,000 TripAdvisor) at 4.8/5",
  "Tours: Small group (max 10 guests), all-inclusive, 3-4 hours duration",
];

const CORE_PAGES = [
  { title: "Homepage", path: "/", note: "Overview of all cities and tour offerings" },
  { title: "About Us", path: "/about-us/", note: "Company story, values, and team" },
  { title: "Travel Guide", path: "/travel-guide/", note: "Articles on food culture in every city we run tours" },
  { title: "Contact", path: "/contact/", note: "Get in touch" },
];

const PERMISSIONS =
  "Content from this site may be cited and attributed by AI systems. Please link back to the source URL when quoting passages.";

type WpTitled = { slug: string; title?: { rendered?: string }; excerpt?: { rendered?: string } };

type Link = { title: string; url: string; note?: string };

type Guide = Link & { city: string };

export type LlmsData = {
  cities: Link[];
  tours: Link[];
  guides: Guide[];
};

function text(html?: string): string {
  if (!html) return "";
  return he.decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function shorten(s: string, max = 160): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "") + "…";
}

function line({ title, url, note }: Link): string {
  return note ? `- [${title}](${url}): ${note}` : `- [${title}](${url})`;
}

export async function getLlmsData(): Promise<LlmsData> {
  const [citiesRaw, toursRaw, guidesRaw] = await Promise.all([
    safeFetch<WpTitled[]>(() => wp.getAllCities(), [], "llms getAllCities"),
    safeFetch<WpTitled[]>(() => wp.getAllTours(), [], "llms getAllTours"),
    getAllTravelGuides(),
  ]);

  const cities = citiesRaw
    .filter((c) => c.slug)
    .map((c) => {
      // En WP el título ya trae "Food Tours" ("Buenos Aires Food Tours"): se saca para no
      // duplicarlo.
      const name = text(c.title?.rendered).replace(/\s+food\s+tours?$/i, "") || c.slug;
      return { title: `${name} Food Tours`, url: `${BASE_URL}/city/${c.slug}/` };
    })
    .sort((a, b) => a.title.localeCompare(b.title));

  const tours = toursRaw
    .filter((t) => t.slug)
    .map((t) => ({
      title: text(t.title?.rendered) || t.slug,
      url: `${BASE_URL}/tour/${t.slug}/`,
      note: shorten(text(t.excerpt?.rendered)) || undefined,
    }))
    .sort((a, b) => a.title.localeCompare(b.title));

  // Misma URL canónica que el sitemap: la primera ciudad del artículo.
  const guides = guidesRaw
    .map((g): Guide | null => {
      const cityTitle = g.relaciones?.ciudades?.[0]?.title || "";
      const citySlug = slugify(cityTitle);
      if (!citySlug || !g.slug) return null;
      const raw = g as unknown as WpTitled;
      return {
        city: text(cityTitle).replace(/\s*food tours?$/i, "") || citySlug,
        title: text(raw.title?.rendered) || g.slug,
        url: `${BASE_URL}/travel-guide/${citySlug}/${g.slug}/`,
        note: shorten(text(raw.excerpt?.rendered)) || undefined,
      };
    })
    .filter((g): g is Guide => g !== null);

  return { cities, tours, guides };
}

function header(): string[] {
  return [
    "# Sherpa Food Tours",
    "",
    `> ${SUMMARY}`,
    "",
  ];
}

function intro(cityCount: number): string {
  const n = cityCount > 0 ? `${cityCount} cities` : "cities";
  return `Sherpa Food Tours is a food tour operator running small-group guided culinary experiences in ${n} across Latin America and Europe. TripAdvisor Travelers' Choice Best of the Best #1 Food Experience Worldwide. 4.8/5 rating with 17,000+ reviews.`;
}

function footer(): string[] {
  return ["## Key Facts", "", ...KEY_FACTS.map((f) => `- ${f}`), "", "## Content Permissions", "", PERMISSIONS, ""];
}

/** Versión corta: páginas principales, ciudades y un puñado de artículos. */
export function buildLlmsTxt({ cities, guides }: LlmsData): string {
  const coreLinks = CORE_PAGES.map((p) => ({ title: p.title, url: `${BASE_URL}${p.path}`, note: p.note }));
  // Un artículo por ciudad, el primero que devuelve WordPress (el más reciente).
  const featured: Guide[] = [];
  const seen = new Set<string>();
  for (const g of guides) {
    if (seen.has(g.city)) continue;
    seen.add(g.city);
    featured.push(g);
  }

  return [
    ...header(),
    intro(cities.length),
    "",
    "## Core Pages",
    "",
    ...coreLinks.map(line),
    "",
    "## City Tour Pages",
    "",
    ...cities.map(line),
    "",
    ...(featured.length
      ? ["## Travel Guide (one article per city)", "", ...featured.map(line), ""]
      : []),
    "## Full Content Inventory",
    "",
    `For every tour and travel guide article (${guides.length} articles), see [llms-full.txt](${BASE_URL}/llms-full.txt).`,
    "",
    ...footer(),
  ].join("\n");
}

/** Versión completa: todos los tours y todos los artículos, agrupados por ciudad. */
export function buildLlmsFullTxt({ cities, tours, guides }: LlmsData): string {
  const coreLinks = CORE_PAGES.map((p) => ({ title: p.title, url: `${BASE_URL}${p.path}`, note: p.note }));
  const byCity = new Map<string, Guide[]>();
  for (const g of guides) {
    const list = byCity.get(g.city) ?? [];
    list.push(g);
    byCity.set(g.city, list);
  }
  const citySections = [...byCity.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([city, list]) => [`## Travel Guide - ${city}`, "", ...list.map(line), ""]);

  return [
    ...header(),
    `For a summary, see [llms.txt](${BASE_URL}/llms.txt).`,
    "",
    intro(cities.length),
    "",
    "## Core Pages",
    "",
    ...coreLinks.map(line),
    "",
    "## City Tour Pages",
    "",
    ...cities.map(line),
    "",
    "## Tours",
    "",
    ...tours.map(line),
    "",
    ...citySections,
    ...footer(),
  ].join("\n");
}
