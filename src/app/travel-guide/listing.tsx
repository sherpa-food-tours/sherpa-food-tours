import { wp } from "@/lib/wp";
import Link from "next/link";
import { notFound } from "next/navigation";
import { slugify } from "../helpers/slugify";
import React from "react";
import PageInteractivity from "./components/page-interactivity";
import { formatPostFromEmbed, filterValidPosts } from "../utils/formatPostWithEmbed";
import { buildBreadcrumbSchema, getBaseUrl } from "@/lib/schema";
import Breadcrumbs from "@/ui/components/breadcrumbs";
import { absoluteOptimizedUrl } from "@/lib/wp-media";
import type { PostWithImage } from "./page";
import { PER_PAGE, travelGuidePagePath } from "./pagination";

// Listado del travel guide, compartido por /travel-guide/ (pagina 1) y
// /travel-guide/page/<n>/. Trello "Architecture Issues" / "Site accessible without
// Javascript - travel guide. Pagination optimization": el "Show More" solo cargaba por
// JavaScript, asi que los buscadores veian 10 de los 74 articulos. Ahora cada pagina se
// renderiza en el servidor y se enlaza con links reales.

export default async function TravelGuideListing({ page }: { page: number }) {

    // Get cities for dropdown
    let cities = await wp.getAllCities();
    cities = cities.map((city: { id: number; slug: string; title: { rendered: string } }) => {
        return { id: city.id, slug: city.slug, city: city.title.rendered }
    });

    // 10 articulos por pagina con _embed (una sola llamada trae imagen y autor). La pagina 1
    // es /travel-guide/; las siguientes, /travel-guide/page/<n>/ (ver page/[n]/page.tsx).
    const apiUrl = `${process.env.NEXT_PUBLIC_WP_URL}/wp-json/wp/v2`;
    const postsRes = await fetch(`${apiUrl}/posts?per_page=${PER_PAGE}&page=${page}&_embed`, {
        next: { revalidate: 3600 }
    });
    // WordPress responde 400 (rest_post_invalid_page_number) si la pagina no existe.
    if (page > 1 && postsRes.status === 400) {
        notFound();
    }
    // Si WordPress falla, se tira. Antes esto degradaba a [] y ahi esta el problema: la
    // pagina renderizaba "bien", con cero articulos, y esa version vacia quedaba cacheada
    // como buena por revalidate. Con un throw, la revalidacion falla y Next sigue sirviendo
    // el ultimo render bueno -- el que si tiene los articulos.
    //
    // Contrapartida: si WordPress esta caido durante un build desde cero, esta pagina no
    // se genera. Es a proposito. Un listado de blog vacio no se nota, se cachea, y se
    // queda asi hasta el proximo deploy; una pagina que falta se ve enseguida.
    if (!postsRes.ok) {
        throw new Error(`WordPress respondio ${postsRes.status} al pedir los posts del travel guide`);
    }
    const totalPages = Math.max(1, Number(postsRes.headers.get("X-WP-TotalPages")) || 1);
    const rawPosts = await postsRes.json();
    const formattedPosts = filterValidPosts(rawPosts.map(formatPostFromEmbed));

    // Generate JSON-LD structured data for SEO
    const baseUrl = getBaseUrl();

    const pageUrl = travelGuidePagePath(page);
    const breadcrumbItems = [
        { name: "Home", url: baseUrl + "/" },
        { name: "Travel Guide", url: `${baseUrl}/travel-guide/` },
        ...(page > 1 ? [{ name: `Page ${page}`, url: `${baseUrl}${pageUrl}` }] : []),
    ];

    const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbItems);

    const webPageSchema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Travel Guide - Food, Drinks & Experiences",
        "description": "Discover the ultimate travel guide for food, drinks, and unique experiences around the world.",
        "url": `${baseUrl}${pageUrl}`,
        "publisher": {
            "@type": "Organization",
            "@id": "https://www.sherpafoodtours.com/#organization",
            "name": "Sherpa Food Tours",
            "logo": {
                "@type": "ImageObject",
                "url": `${baseUrl}/sherpa-complete-logo.webp`
            }
        },
        "mainEntity": {
            "@type": "ItemList",
            "itemListElement": formattedPosts.slice(0, 9).map((post: PostWithImage, index: number) => {
                const citySlug = post.relaciones?.ciudades?.[0]?.title ? slugify(post.relaciones.ciudades[0].title) : null;
                const postUrl = citySlug ? `${baseUrl}/travel-guide/${citySlug}/${post.slug}/` : `${baseUrl}/travel-guide/`;

                return {
                    "@type": "ListItem",
                    "position": index + 1,
                    "url": postUrl,
                    "name": post.title.rendered.replace(/<[^>]*>/g, ''),
                    "image": post.image?.img ? absoluteOptimizedUrl(post.image.img, 1200) : undefined
                };
            })
        }
    };




    return (
        <>
            {/* JSON-LD Structured Data for SEO */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
            />

            <Breadcrumbs items={breadcrumbItems} />
            <article>
                <section className="travel-guide-first-section">
                    <div
                        className="imgs-galleries"
                        style={{
                            backgroundImage: "url('/imagen-de-portada.webp')",
                            backgroundRepeat: "no-repeat",
                            backgroundSize: "cover",
                        }}
                        role="img"
                        aria-label="Sherpa Food Tours Travel Guide header image"
                    >
                    </div>
                    <div className="titles-container">
                        {/* El texto del h1 es exactamente "Sherpa Food Tours Travel Guide", como pide
                            la auditoria (Sheet "Create OP Recs"). El logo sigue siendo la palabra
                            "Sherpa" del titular: su alt aporta "Sherpa Food Tours" al heading, sin
                            "logo", y se cae el "The" que quedaba fuera del texto pedido. */}
                        <h1>
                            <span className="inline-flex px-3 w-[140px] shrink-0 items-center md:w-[180px] lg:w-[220px]">
                                <img src="/sherpa-white.webp" alt="Sherpa Food Tours" width={236} height={96} className="block !w-full h-auto object-contain" />
                            </span>
                            Travel Guide
                        </h1>
                        <h2>Experiences made to be remembered</h2>
                        <Link
                            href="#travel-guide"
                            className="inline-block w-fit rounded-[3.5px] bg-white px-4 py-[0.4rem] font-excelsior text-[var(--subtitle-color)] transition-transform duration-300 ease-out hover:-translate-y-0.5 hover:scale-[1.02] !cursor-pointer md:mx-auto md:px-5 md:py-[0.5rem] md:text-xl"
                            aria-label="Explore the Sherpa Food Tours travel guide"
                        >
                            Explore The Guide
                        </Link>
                    </div>
                </section>
                <PageInteractivity
                    cities={cities}
                    formattedPosts={formattedPosts}
                    currentPage={page}
                    totalPages={totalPages}
                />
            </article>
        </>
    )
}
