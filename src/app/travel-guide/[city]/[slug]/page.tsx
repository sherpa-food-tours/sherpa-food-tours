
import { slugify } from "@/app/helpers/slugify";
import { wp, WpUnavailableError } from "@/lib/wp";
import { absoluteOptimizedUrl, optimizedUrl } from "@/lib/wp-media";
import { WPPost } from "@/types/post";
// import "./travel-guide-slug.css";
import { getNotReadyToBookSection } from "@/app/utils/getNotReadyToBookSection";
import NotReadyToBook from "@/app/components/not-ready-to-book";
import TravelGuideCardsSection from "@/ui/components/travel-guide-cards-section";
import { TourRelationship } from "@/types/tour";
import { cleanExcerpt } from "@/app/helpers/cleanExcerpt";
import { Metadata } from "next";
import he from "he";
import { permanentRedirect, notFound } from "next/navigation";
import ContentWithGalleries from "@/app/travel-guide/[city]/[slug]/components/content-with-galleries";
import TableOfContents from "@/app/travel-guide/[city]/[slug]/components/table-of-contents";
import { extractHeadings } from "@/app/helpers/extractHeadings";
import Link from "next/link";
import { buildBreadcrumbSchema, cityLocality } from "@/lib/schema";
import Breadcrumbs from "@/ui/components/breadcrumbs";
import { siteTitle, metaDescription } from "@/app/helpers/seo";
import { articleDateTime, formatArticleDate } from "@/app/helpers/article-date";


// ----------------------
// SEO
// ----------------------
export async function generateMetadata({ params }: { params: Promise<{ city: string; slug: string }> }): Promise<Metadata> {
    const { city, slug } = await params;  
    const post = await wp.getPostInfo(slug);
    
    // Si no hay datos válidos, retornar metadata por defecto
    if (!post || !post.title || post.title.trim() === "" || !post.content) {
        return {
            title: "Article Not Found | Sherpa Food Tours",
            description: "Article not found",
        };
    }

    const { img, alt } = await wp.getPostImage(post.featured_media);

    // Igual que en ciudades y tours: si el grupo ACF "metadata" esta cargado, el <title>
    // y la description salen de ahi y no del titulo/excerpt del post. Con eso el SEO
    // title puede acortarse sin tocar el titular visible (h1), que sigue siendo post.title.
    // Rank Math no se lee: el sitio nunca lo leyo, y lo que se cargue ahi no llega.
    const meta = (post.acf?.metadata ?? {}) as { title?: string; description?: string };
    const rawDescription = meta.description?.trim() || post.excerpt || post.content.slice(0, 300);
    const description = metaDescription(rawDescription);
    
    const imageUrl = absoluteOptimizedUrl(img || "https://www.sherpafoodtours.com/imagen-de-portada.webp", 1200);
    const title = he.decode(post.title);
    const pageTitle = siteTitle(meta.title?.trim() || title);
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://www.sherpafoodtours.com').replace(/\/$/, '');
    // Usar la ciudad real del post (no el param de la URL) para el canonical
    const realCitySlug = post.relaciones?.ciudades?.[0]?.title
        ? slugify(post.relaciones.ciudades[0].title)
        : city;
    const articleUrl = `${baseUrl}/travel-guide/${realCitySlug}/${slug}/`;

    // Get city name for keywords
    const cityName = post.relaciones?.ciudades?.[0]?.title || city;

    // Extract main topics from content for keywords
    const contentText = post.content.replace(/<[^>]+>/g, '').toLowerCase();
    const foodRelatedKeywords = [];
    
    // Add contextual keywords based on content
    if (contentText.includes('restaurant')) foodRelatedKeywords.push('restaurants');
    if (contentText.includes('bar') || contentText.includes('drink')) foodRelatedKeywords.push('bars', 'drinks');
    if (contentText.includes('cafe') || contentText.includes('coffee')) foodRelatedKeywords.push('cafes', 'coffee');
    if (contentText.includes('food')) foodRelatedKeywords.push('food guide', 'local food');
    if (contentText.includes('market')) foodRelatedKeywords.push('food markets');
    if (contentText.includes('street food')) foodRelatedKeywords.push('street food');

    return {
        title: pageTitle,
        description,
        keywords: [
            cityName, // "Buenos Aires"
            `${cityName} food tours`, // "Buenos Aires food tours" ⭐
            `food tours ${cityName}`, // "food tours Buenos Aires" ⭐
            `${cityName} guide`,
            `${cityName} food`,
            `${cityName} travel`,
            `${cityName} culinary tours`,
            `best food tours ${cityName}`,
            'travel guide',
            'food guide',
            'culinary guide',
            'local experiences',
            ...foodRelatedKeywords,
            'authentic experiences',
            'local recommendations',
            'travel tips',
            'food tours',
            'culinary tours'
        ].filter(Boolean),
        authors: [{ name: "Sherpa Food Tours" }],
        openGraph: {
            title: pageTitle,
            description,
            url: articleUrl,
            siteName: "Sherpa Food Tours",
            type: "article",
            publishedTime: post.date,
            modifiedTime: post.modified,
            authors: ["Sherpa Food Tours"],
            section: "Travel Guide",
            tags: [cityName, 'food', 'travel', 'guide'],
            images: [
                {
                    url: imageUrl,
                    width: 1200,
                    height: 630,
                    alt: alt?.trim().length > 0 ? alt : title,
                },
            ],
            locale: "en_US",
        },
        twitter: {
            card: "summary_large_image",
            title: pageTitle,
            description,
            images: [imageUrl],
            creator: "@sherpafoodtours",
        },
        alternates: {
            canonical: articleUrl,
        },
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                'max-video-preview': -1,
                'max-image-preview': 'large',
                'max-snippet': -1,
            },
        },
    };
}



// ----------------------
// BUILD TIME
// ----------------------
export async function generateStaticParams() {
    const posts = await wp.getAllPost();


    const formattedPosts = posts.map((post: WPPost) => ({
        slug: post.slug,
        city: post.relaciones.ciudades[0]?.title ? slugify(post.relaciones.ciudades[0].title) : "default-city",
    }));

    return formattedPosts
}

// ----------------------
// DATA
// ----------------------
export default async function BlogPost({ params }: { params: Promise<{ city: string, slug: string }> }) {

    const { city, slug } = await params;

    const postData = await wp.getPostInfo(slug);

    // Si no hay datos válidos (artículo borrado o inexistente), 404
    if (!postData || !postData.title || postData.title.trim() === "" || !postData.content) {
        notFound();
    }

    // Ciudad real del post (primera asignada en WordPress)
    const correctCity = postData.relaciones?.ciudades?.[0]?.title
        ? slugify(postData.relaciones.ciudades[0].title)
        : null;

    // 301 si el city param no coincide con la ciudad real del post
    // (incluye URLs viejas con "undefined" indexadas por buscadores)
    if (correctCity && city !== correctCity) {
        permanentRedirect(`/travel-guide/${correctCity}/${slug}/`);
    }
    if (city === 'undefined') {
        permanentRedirect('/travel-guide/');
    }

    const { title, featured_media, excerpt, date, modified, relaciones, author } = postData;
    const { headings, htmlWithIds } = extractHeadings(postData.content);
    const { img, alt } = await wp.getPostImage(featured_media);

    

    const { tours } = relaciones;

    const toursData = (await Promise.all(
        tours.map(async (tour: TourRelationship) => {
            if (!tour || !tour.id) return null; // ⬅️ devolvés null

            try {
                const tourData = await wp.getTourById(tour.id);
                const tourImage = await wp.getPostImage(tourData.featured_media);

                return {
                    ...tourData,
                    image: tourImage
                };
            } catch (error) {
                if (error instanceof WpUnavailableError) throw error;
                console.error("Error fetching tour:", tour?.id, error);
                return null;
            }
        })
    )).filter(Boolean); 





    const imageUrl = absoluteOptimizedUrl(img || "https://www.sherpafoodtours.com/imagen-de-portada.webp", 1200);
    const description = excerpt?.replace(/<[^>]+>/g, "") || postData.content.replace(/<[^>]+>/g, "").slice(0, 150);
    const cleanDescription = cleanExcerpt(description);

    const not_ready_to_book_section = await getNotReadyToBookSection();

    // Generate structured data for SEO
    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://www.sherpafoodtours.com').replace(/\/$/, '');
    const articleUrl = `${baseUrl}/travel-guide/${correctCity || city}/${slug}/`;
    const cityDisplayName = relaciones?.ciudades?.[0]?.title || city.replace(/-/g, ' ');

    // Ensure dates have timezone offset (append Z if no timezone present)
    const ensureTimezone = (dateStr: string) => {
        if (!dateStr) return dateStr;
        if (/[Zz]$/.test(dateStr) || /[+-]\d{2}:\d{2}$/.test(dateStr)) return dateStr;
        return dateStr + '+00:00';
    };

    // Enhanced Article Schema with more details
    const articleSchema = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": title,
        "description": cleanDescription,
        "image": [imageUrl],
        "datePublished": ensureTimezone(date),
        "dateModified": ensureTimezone(modified),
        "author": {
            "@type": "Person",
            "@id": author?.slug ? `${baseUrl}/author/${author.slug}/#person` : undefined,
            "name": author?.name ?? "Sherpa Food Tours",
            "url": author?.slug ? `${baseUrl}/author/${author.slug}/` : baseUrl
        },
        "publisher": {
            "@type": "Organization",
            "@id": "https://www.sherpafoodtours.com/#organization",
            "name": "Sherpa Food Tours",
            "logo": {
                "@type": "ImageObject",
                "url": `${baseUrl}/sherpa-complete-logo.webp`
            }
        },
        "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": articleUrl,
        },
        "articleSection": "Travel Guide",
        "about": {
            "@type": "Place",
            "name": cityDisplayName,
            "description": `Food and travel guide for ${cityDisplayName}`
        }
    };

    // Breadcrumb Schema
    // El nivel de ciudad apunta al hub /travel-guide/{city}/ (travel-guide/[city]/page.tsx).
    const breadcrumbItems = [
        { name: "Home", url: baseUrl + "/" },
        { name: "Travel Guide", url: `${baseUrl}/travel-guide/` },
        ...(correctCity ? [{ name: cityLocality(cityDisplayName), url: `${baseUrl}/travel-guide/${correctCity}/` }] : []),
        { name: title, url: articleUrl }
    ];

    const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbItems);


    return (
        <>
            {/* JSON-LD Structured Data for SEO */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            <Breadcrumbs items={breadcrumbItems} />

            {/* ARTICLE */}
            <article className="sherpa-article">

                <header className="main-img-container">
                    <img
                        src={optimizedUrl(img, 1920)}
                        alt={alt || `${title} - ${cityDisplayName}`}
                        loading="eager"
                        width="1200"
                        height="600"
                    />
                </header>

                <div className="article-content">
                    <h1>{he.decode(title)}</h1>
                    {formatArticleDate(modified) && (
                        <p className="article-updated">
                            Updated{" "}
                            <time dateTime={articleDateTime(modified)}>
                                {formatArticleDate(modified)}
                            </time>
                        </p>
                    )}
                    <TableOfContents headings={headings} />
                    <ContentWithGalleries htmlContent={htmlWithIds} />
                    {author?.name && (
                        <p className="article-author">
                            By:{" "}
                            {author.slug ? (
                                <Link
                                    href={`/author/${author.slug}/`}
                                    className="article-author-link"
                                >
                                    {author.name}
                                </Link>
                            ) : (
                                author.name
                            )}
                        </p>
                    )}
                </div>
                
                {(toursData && toursData.length > 0) && (
                    <section aria-label="Related tours">
                        <TravelGuideCardsSection tours={toursData} />
                    </section>
                )}
                
                <aside style={{ marginTop: '4rem', marginBottom: '4rem' }} aria-label="More travel guides">
                    <NotReadyToBook
                        titles={not_ready_to_book_section.titles}
                        posts={not_ready_to_book_section.posts}
                    />
                </aside>
            </article>
        </>
    )

}

export const revalidate = 86400;