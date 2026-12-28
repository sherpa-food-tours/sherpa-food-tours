import { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { buildBreadcrumbSchema, cityLocality, getBaseUrl } from "@/lib/schema";
import Breadcrumbs from "@/ui/components/breadcrumbs";
import { absoluteOptimizedUrl } from "@/lib/wp-media";
import InfiniteScroll from "../components/infinite-scroll";
import "../components/page-interactivity.css";
import { findHubCity, getCityHubPosts } from "../city-hub";

// Hub de ciudad del travel guide: /travel-guide/<ciudad>-food-tours/ lista, renderizados
// en el servidor, todos los artículos de esa ciudad (Trello "Architecture Issues").

type Params = { params: Promise<{ city: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { city: segment } = await params;
    const { city } = await findHubCity(segment);
    if (!city) return {};

    const place = cityLocality(city.title.rendered);
    const url = `https://www.sherpafoodtours.com/travel-guide/${segment}/`;
    const title = `${place} Food & Travel Guide | Sherpa Food Tours`;
    const description = `Every Sherpa Food Tours guide to ${place}: where to eat and drink, local dishes and tips from our local guides.`;

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            url,
            siteName: "Sherpa Food Tours",
            images: [{ url: "/imagen-de-portada.webp", width: 1200, height: 630, alt: `${place} travel guide` }],
            locale: "en_US",
            type: "website",
        },
        alternates: { canonical: url },
        robots: { index: true, follow: true },
    };
}

// Sin pregenerar: cada hub se arma la primera vez que se pide (ISR), sin sumar pedidos a
// WordPress en el build.
export async function generateStaticParams() {
    return [];
}

export default async function TravelGuideCityHub({ params }: Params) {
    const { city: segment } = await params;
    const { city, redirectTo } = await findHubCity(segment);
    if (redirectTo) permanentRedirect(redirectTo);
    if (!city) notFound();

    const posts = await getCityHubPosts(city);
    // Un hub sin artículos sería una página vacía: mejor 404 que contenido fino.
    if (posts.length === 0) notFound();

    const place = cityLocality(city.title.rendered);
    const baseUrl = getBaseUrl();
    const hubUrl = `${baseUrl}/travel-guide/${segment}/`;

    const breadcrumbItems = [
        { name: "Home", url: baseUrl + "/" },
        { name: "Travel Guide", url: `${baseUrl}/travel-guide/` },
        { name: place, url: hubUrl },
    ];
    const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbItems);

    const collectionSchema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": `${place} Food & Travel Guide`,
        "url": hubUrl,
        "about": { "@type": "City", "name": place },
        "publisher": { "@type": "Organization", "@id": "https://www.sherpafoodtours.com/#organization" },
        "mainEntity": {
            "@type": "ItemList",
            "itemListElement": posts.map((post, index) => ({
                "@type": "ListItem",
                "position": index + 1,
                "url": `${hubUrl}${post.slug}/`,
                "name": post.title.rendered.replace(/<[^>]*>/g, ""),
                "image": post.image?.img ? absoluteOptimizedUrl(post.image.img, 1200) : undefined,
            })),
        },
    };

    return (
        <>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }} />

            {/* El header es fijo: sin este espacio arriba, las migas de pan quedaban tapadas. */}
            <main style={{ paddingTop: "4.5rem" }}>
            <Breadcrumbs items={breadcrumbItems} />
            <article>
                <section className="travel-guide-second-section" style={{ textAlign: "center", padding: "1.5rem 1rem 0" }}>
                    <h1 style={{ fontFamily: "var(--font-excelsior)", fontSize: "clamp(2rem, 4vw, 2.75rem)", lineHeight: 1.15, color: "var(--title-color)" }}>
                        {place} Travel Guide
                    </h1>
                    <p style={{ maxWidth: "700px", margin: "1rem auto 0", fontFamily: "var(--font-excelsior)" }}>
                        Our guides to eating and drinking in {place}, written by the people who run our tours there.{" "}
                        <Link href={`/city/${city.slug}/`}>See our {place} food tours</Link>.
                    </p>
                </section>
                <hr className="travel-guide-separator" />
                <section className="travel-guide-third-section-main-container">
                    <InfiniteScroll initialPosts={posts} />
                </section>
            </article>
            </main>
        </>
    );
}

export const revalidate = 86400;
