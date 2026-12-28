import { wp } from "@/lib/wp";
import { slugify } from "../helpers/slugify";
import { formatPostFromEmbed, filterValidPosts, type PostWithImageData } from "../utils/formatPostWithEmbed";

// Datos de la página hub de cada ciudad del travel guide: /travel-guide/<ciudad>-food-tours/.
// Trello "Architecture Issues" (y de rebote "Site directory structure" y "HTML Sitemap"):
// la carpeta de ciudad de las URLs de artículos devolvía 404 y no había una página por
// ciudad que enlazara todos sus artículos.
//
// El segmento de ciudad sale del título de la ciudad en WP (slugify("Buenos Aires Food
// Tours") = "buenos-aires-food-tours"), igual que en las URLs de los artículos.

type WpCity = { id: number; slug: string; title: { rendered: string } };

const apiUrl = `${process.env.NEXT_PUBLIC_WP_URL}/wp-json/wp/v2`;

export function cityHubPath(cityTitle: string): string {
    return `/travel-guide/${slugify(cityTitle)}/`;
}

/** Busca la ciudad por segmento. `null` si no existe; `redirectTo` si vino con el slug corto de WP. */
export async function findHubCity(segment: string): Promise<{ city: WpCity | null; redirectTo?: string }> {
    const cities: WpCity[] = await wp.getAllCities();
    const bySegment = cities.find((c) => slugify(c.title.rendered) === segment);
    if (bySegment) return { city: bySegment };
    // /travel-guide/buenos-aires/ (slug de WP) -> /travel-guide/buenos-aires-food-tours/
    const bySlug = cities.find((c) => c.slug === segment);
    if (bySlug) return { city: null, redirectTo: cityHubPath(bySlug.title.rendered) };
    return { city: null };
}

/** Artículos cuya URL canónica cuelga de este hub (primera ciudad del artículo = esta). */
export async function getCityHubPosts(city: WpCity): Promise<PostWithImageData[]> {
    // Dos pedidos por hub: la ciudad (trae los IDs de sus artículos) y los artículos con
    // _embed. Si WordPress falla se tira, para que ISR conserve la versión anterior en vez
    // de cachear un hub vacío.
    const cityRes = await fetch(`${apiUrl}/cities/${city.id}`, { next: { revalidate: 3600 } });
    if (!cityRes.ok) throw new Error(`WordPress respondio ${cityRes.status} al pedir la ciudad ${city.id}`);
    const cityData = await cityRes.json();
    const ids: number[] = (cityData.posts || []).map((p: { id: number }) => p.id);
    if (ids.length === 0) return [];

    const postsRes = await fetch(`${apiUrl}/posts?include=${ids.join(",")}&_embed&per_page=100`, {
        next: { revalidate: 3600 },
    });
    if (!postsRes.ok) throw new Error(`WordPress respondio ${postsRes.status} al pedir los posts de la ciudad ${city.id}`);
    const raw = await postsRes.json();

    const segment = slugify(city.title.rendered);
    return filterValidPosts(raw.map(formatPostFromEmbed))
        .filter((post) => slugify(post.relaciones.ciudades[0]?.title || "") === segment)
        // Más nuevos primero, como el listado general.
        .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
