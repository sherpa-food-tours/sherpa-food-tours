// Optimizado: usar ISR (Incremental Static Regeneration) en lugar de force-dynamic
// Esto reduce significativamente el uso de CPU al cachear las páginas
export const revalidate = 3600; // Revalidar cada hora (1 hora = 3600 segundos)


import OurExperiencesSection from "@/app/components/our-experiences";
import { siteTitle, metaDescription } from "@/app/helpers/seo";
// import "./city.css";
import { fetchImages } from "@/app/utils/fetchImages";
import { wp, WpUnavailableError } from "@/lib/wp";
import { absoluteOptimizedUrl, optimizedUrl } from "@/lib/wp-media";
import AsFeaturedIn from "@/ui/components/as-featured-in";
import BookNowButton from "@/ui/components/book-now";
import MainImage from "@/ui/components/main-image";
import { articleDateTime, formatArticleDate } from "@/app/helpers/article-date";
import JustRelax from "@/ui/components/just-relax";
import TravelGuideCardsSection from "@/ui/components/travel-guide-cards-section";
import CommentElement from "@/ui/components/comment";
import MeetLocalGuides from "@/ui/components/meet-local-guides";
import Link from "next/link";
import { formatFaqs } from "@/app/utils/formatFaqs";
import FaqSection from "@/ui/components/faq-section";
import NextAdventure from "@/ui/components/redy-next-adventure";
import { LocalGuide, LocalGuideRaw } from "@/types/local-guide";
import { extractDescription } from "@/app/helpers/extractDescription";
import ShowMoreBtn from "./show-more";
import { FormContact } from "@/ui/components/form-contact";
import { slugify } from "@/app/helpers/slugify";
import { buildBreadcrumbSchema, CITY_LOCAL_DATA, cityLocality, getOrganizationData, ORGANIZATION_ID } from "@/lib/schema";
import he from "he";
import NotReadyToBook from "@/app/components/not-ready-to-book";
import { FormattedWpPost } from "@/types/post";
import TallyForm from "@/ui/components/tally-form";
import { notFound } from "next/navigation";
import FareHarborSetter from "@/context/fareharbor-setter";


// Book Now entre secciones, con el link de FareHarbor de la ciudad
function CityBookNowCta({ link }: { link: string | null }) {
    return (
        <div className="city-book-now-cta">
            <BookNowButton link={link ?? undefined} />
        </div>
    );
}


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;

    const cityBySlug = await wp.getCityBySlug(slug);

    // Si no hay datos válidos, retornar metadata por defecto
    if (!cityBySlug.acf || !cityBySlug.city_name || cityBySlug.city_name.trim() === "") {
        return {
            title: "City Not Found | Sherpa Food Tours",
            description: "City page not found",
        };
    }

    // Title de ACF gana si existe; el fallback sólo suma la marca si entra
    // en 60. La description se normaliza a 157 venga de ACF o del content.
    // El title de ACF tambien pasa por siteTitle: cargado a mano en WP no lo valida nadie,
    // y las ocho paginas de ciudad venian con 69-72 caracteres contra el limite de 60.
    const title = cityBySlug.acf.metadata?.title?.trim().length > 0
        ? siteTitle(cityBySlug.acf.metadata.title)
        : siteTitle(`${cityBySlug.city_name} Food Tours`);
    const image = await wp.getPostImage(cityBySlug.featured_media);
    const description = metaDescription(cityBySlug.acf.metadata?.description?.trim().length > 0 ? cityBySlug.acf.metadata.description : extractDescription(cityBySlug.content))

    // Generate SEO keywords with focus on city name + food tours
    const cityName = cityBySlug.city_name;
    const keywords = [
        cityName, // "Buenos Aires"
        `${cityName} food tours`, // "Buenos Aires food tours" ⭐
        `food tours ${cityName}`, // "food tours Buenos Aires" ⭐
        `${cityName} culinary tours`,
        `best food tours ${cityName}`,
        `walking food tours ${cityName}`,
        `${cityName} local food`,
        `${cityName} street food`,
        `authentic food experiences ${cityName}`,
        `${cityName} food guide`,
        "food tours",
        "culinary tours",
        "local food tours",
        "authentic food experiences",
        "walking food tours",
        "street food tours",
        "food and culture tours"
    ];

    return {
        title,
        description,
        keywords,
        openGraph: {
            title,
            description,
            url: `https://www.sherpafoodtours.com/city/${slug}/`,
            type: "article",
            images: [
                {
                    url: absoluteOptimizedUrl(image.img, 1200),
                    width: 1200,
                    height: 630,
                    alt: image.alt?.trim().length > 0 ? image.alt : title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [absoluteOptimizedUrl(image.img, 1200)],
        },
        alternates: {
            canonical: `https://www.sherpafoodtours.com/city/${slug}/`,
        },
    }

}
export async function generateStaticParams() {
    // Traer todos los slugs de las ciudades desde WP
    const cities = await wp.getAllCities(); // <--- función que devuelva [{slug: 'mexico-city'}, ...]

    const citiesFormatted = cities.map((city: { slug: string }) => ({
        slug: city.slug
    }));

    return citiesFormatted
}


export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {

    const { slug } = await params;

    const cityData = await wp.getCityBySlug(slug);
    const { acf, featured_media, content } = cityData;

    // Si no hay datos válidos, 404
    if (!acf || !cityData.city_name || cityData.city_name.trim() === "") {
        notFound();
    }


    const baseUrl = (process.env.NEXT_PUBLIC_BASE_URL || 'https://www.sherpafoodtours.com').replace(/\/$/, '');
    const cityUrl = `${baseUrl}/city/${slug}/`;

    const asFeatureInImagesId = [
        acf?.first_img,
        acf?.second_img,
        acf?.third_img
    ]

    const mainImageId = [featured_media]

    const mainImage = await fetchImages(mainImageId);
    // Alt de respaldo de la hero. El título de las ciudades en WP ya termina en "Food Tours":
    // concatenarlo de nuevo daba "Rio de Janeiro Food Tours Food Tours".
    const heroAlt = `${cityData.city_name.replace(/\s+food tours$/i, "")} Food Tours - Sherpa Food Tours`;
    const asFeatureInImages = await fetchImages(asFeatureInImagesId);


    let embedSectionsData = null;
    if (acf?.embed_section) {
        embedSectionsData = await Promise.all(acf.embed_section.map((id: number) => wp.getEmbedSectionInfoById(id)))
    }

    let data_our_experiences_section = null;

    // getEmbedSectionInfoById devuelve acf: null cuando el fetch falla, así que hay que
    // chequear acf y no sólo que el array traiga algo: sin esta guarda, un hipo de WP
    // durante el prerender tumbaba el build entero (ver entrada "build de producción" en
    // la bitácora). La home ya lo hacía bien; acá faltaba. Los items se filtran uno por uno
    // porque una sección a medio cargar en WP tiene que degradar, no romper.
    const embedSection = embedSectionsData?.[0];

    if (embedSection?.acf) {
        const sectionAcf = embedSection.acf;
        const rawItems = [sectionAcf.first_item, sectionAcf.second_item, sectionAcf.third_item];

        const items = await Promise.all(
            rawItems
                .filter((item) => item?.title)
                .map(async (item) => ({
                    title: item.title,
                    description: item.description,
                    image: await wp.getPostImage(item.image),
                }))
        );

        if (items.length > 0) {
            data_our_experiences_section = {
                title: sectionAcf.title,
                items,
            };
        }
    }


    let tours = [];

    if (acf?.tour) {

        tours = await Promise.all(acf.tour.map((tour_id: number) => wp.getTourById(tour_id)))

        // Filtrar tours privados o que no se pudieron obtener
        tours = tours.filter((tour) => tour.title && tour.slug)

        tours = await Promise.all(tours.map(async (tour) => {
            const tour_image = tour.featured_media;
            const tour_image_data = await wp.getPostImage(tour_image);
            return {
                ...tour,
                image: tour_image_data
            }


        }))
    }


    let comments: { stars: number; title: string; content: string; author: string; date: string; }[] = [];
    let localGuidesRaw = []
    let localGuides: LocalGuide[] = [];

    if (acf) {
        comments = Object.entries(acf).filter(([key]) => key.includes("review")).map(([, value]) => value as { stars: number; title: string; content: string; author: string; date: string; }).filter((v) => v.title && v.title.trim().length > 0).slice(0, 6);
        localGuidesRaw = await Promise.all(
            Object.entries(acf)
                .filter(([key]) => key.includes("local_guide"))
                .map(([, value]) => value as LocalGuideRaw)
                .filter(Boolean)
                .map(async (localGuide) => {
                    if (!localGuide.profile_picture || !localGuide.country_flag) return null;

                    const profile_picture = await wp.getPostImage(localGuide.profile_picture) as { img: string; alt: string };

                    const countryFlag = await wp.getPostImage(localGuide.country_flag) as { img: string; alt: string };

                    return {
                        ...localGuide,
                        profile_picture,
                        country_flag: countryFlag
                    };
                })
        ) as LocalGuide[];

        localGuides = localGuidesRaw.filter(Boolean);
    }

    let posts = [];

    let getToKnowTheCity: { titles: { title: string; content?: string; featured_media?: number }; posts: FormattedWpPost[] } = { titles: { title: "" }, posts: [] }


    if (acf?.posts) {
        // const info = await Promise.all(acf.posts.map(async (id: number) => {            
        //     const postInfo = await wp.getPostInfoById(id);
        //     const postImage = await wp.getPostImage(postInfo.featured_media);
        //     const author = await wp.getAuthor(postInfo.author);

        //     if (!postInfo.acf.ciudades) {
        //         return null;
        //     }
        //     const city_name = await wp.getCity(postInfo.acf.ciudades[0])


        //     return {
        //         ...postInfo,
        //         featured_media: postImage,
        //         author: author,
        //         city: city_name,
        //     }

        // }));

        const info = await Promise.all(acf.posts.map(async (id: number) => {
            try {
                const postInfo = await wp.getPostInfoById(id);
                if (!postInfo) return null;

                const postImage = await wp.getPostImage(postInfo.featured_media);
                const author = await wp.getAuthor(postInfo.author);

                const ciudades = postInfo?.acf?.ciudades;
                if (!Array.isArray(ciudades) || ciudades.length === 0) return null;

                const city_name = await wp.getCity(ciudades[0]);
                if (!city_name) return null;

                return {
                    ...postInfo,
                    featured_media: postImage,
                    author,
                    city: city_name,
                };
            } catch (e) {
                // Con WordPress caído la página no se regenera (queda la anterior); sin
                // esto el artículo desaparecía de "Get to know the city" por una hora.
                if (e instanceof WpUnavailableError) throw e;
                console.warn("❗ Error cargando post", id, e);
                return null;
            }
        }));
        posts = info.filter(Boolean);

    }

    if (posts.length > 0) {
        getToKnowTheCity = {
            titles: { title: "Get to know the city" },
            posts: posts.map((post) => {
                return {
                    ...post,
                    title: { rendered: post.title },
                    author_name: post.author,
                    image: post.featured_media,
                    city: post.city_name,
                    city_slug: post.relaciones.ciudades[0]?.title ? slugify(post.relaciones.ciudades[0]?.title) : "sin-ciudad",
                    key: post.acf.key
                }
            }).slice(0, 3)
        }
    }



    let faqs = null;

    if (acf?.faq) {

        const { acf: faqRaw } = await wp.getFaqById(acf.faq);

        faqs = formatFaqs(faqRaw);
    }



    let fareharborLink = null;

    if (acf?.fareharbor_city_link) {
        fareharborLink = acf.fareharbor_city_link;
    }





    if (acf?.title === "") {
        return (
            <main>
                <section className="city-not-found">
                    <div className="main-section-container">
                        <div className="image-container">
                            <MainImage src={mainImage[0].img} alt={mainImage[0].alt || heroAlt} />
                        </div>
                    </div>
                    <div className="data-container">
                        <div className="data">
                            <div className="data-info">
                                <h1>Ciudad en construcción...</h1>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        )
    }

    // Generate structured data for SEO
    const cityImageData = await wp.getPostImage(featured_media);

    // Las migas visibles se sacaron de esta pagina a pedido: el hero vuelve a ser el primer
    // elemento del flujo. El BreadcrumbList del JSON-LD se mantiene porque es solo para SEO.
    const breadcrumbItems = [
        { name: "Home", url: baseUrl + "/" },
        { name: acf.title || cityData.city_name, url: cityUrl }
    ];

    const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbItems);

    // Trello "On-Page Tagging/Markup Issues", punto 3: corrección de Jeff (Propellic) del
    // 23/12 con su JSON de ejemplo para Buenos Aires: el nodo local pasa de TourOperator a
    // TravelAgency, los dos nodos van en un @graph con @id, y las ofertas llevan precio y
    // apuntan al @id #tour de cada tour. Horario, región y hasMap solo donde hay dato.
    const localData = CITY_LOCAL_DATA[slug];
    const organizationData = await getOrganizationData();
    const place = cityLocality(he.decode(cityData.city_name));
    const cityImage = absoluteOptimizedUrl(cityImageData.img, 1200);
    const offers = tours.map((tour: { title: string; slug: string; acf?: { price?: unknown; heading_section?: { price?: unknown } } }) => {
        const rawPrice = tour.acf?.heading_section?.price || tour.acf?.price;
        // Mismo criterio que el tour: un campo ACF vacío llega como "", null o false.
        const price = rawPrice && !isNaN(Number(rawPrice)) && Number(rawPrice) > 0 ? Number(rawPrice) : null;
        const tourUrl = `${baseUrl}/tour/${tour.slug}/`;
        return {
            "@type": "Offer",
            ...(price !== null ? { "price": price, "priceCurrency": "USD" } : {}),
            "url": tourUrl,
            "itemOffered": {
                "@type": "TouristTrip",
                "@id": `${tourUrl}#tour`,
                "name": he.decode(tour.title),
                "url": tourUrl
            }
        };
    });
    const prices = offers.map((o: { price?: number }) => o.price).filter((p: number | undefined): p is number => typeof p === "number");
    const priceRange = prices.length > 0
        ? (Math.min(...prices) === Math.max(...prices)
            ? `USD ${Math.min(...prices)}`
            : `USD ${Math.min(...prices)} to USD ${Math.max(...prices)}`)
        : null;

    const cityGraphSchema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "TravelAgency",
                "@id": `${cityUrl}#travelagency`,
                "name": `Sherpa Food Tours ${place}`,
                "description": acf.subheadline || `Authentic food tours in ${place}`,
                "url": cityUrl,
                "image": cityImage,
                ...(localData?.telephone ? { "telephone": localData.telephone } : {}),
                "email": organizationData.email,
                ...(priceRange ? { "priceRange": priceRange } : {}),
                "address": {
                    "@type": "PostalAddress",
                    "addressLocality": place,
                    ...(localData?.region ? { "addressRegion": localData.region } : {}),
                    ...(localData?.country ? { "addressCountry": localData.country } : {})
                },
                "areaServed": {
                    "@type": "City",
                    "name": place,
                    ...(localData?.wikipedia ? { "sameAs": localData.wikipedia } : {})
                },
                ...(localData?.hours ? {
                    "openingHoursSpecification": {
                        "@type": "OpeningHoursSpecification",
                        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                        "opens": localData.hours.opens,
                        "closes": localData.hours.closes
                    }
                } : {}),
                ...(localData?.hasMap ? { "hasMap": localData.hasMap } : {}),
                // La ficha de Tripadvisor de la marca es la de Buenos Aires: en las otras
                // ciudades diría que la sede local es esa misma ficha.
                "sameAs": [
                    ...(localData?.sameAs ?? []),
                    ...organizationData.sameAs.filter((url) => slug === "buenos-aires" || !url.includes("tripadvisor.")),
                ],
                "parentOrganization": {
                    "@type": "Organization",
                    "@id": ORGANIZATION_ID,
                    "name": "Sherpa Food Tours",
                    "url": baseUrl + "/"
                },
                ...(offers.length > 0 ? { "makesOffer": offers } : {})
            },
            {
                "@type": "TouristDestination",
                "@id": `${cityUrl}#destination`,
                "name": place,
                "description": acf.subheadline || extractDescription(content),
                "url": cityUrl,
                "image": cityImage,
                "touristType": "Food Lovers",
                ...(localData?.wikipedia ? { "sameAs": localData.wikipedia } : {})
            }
        ]
    };

    const faqSchema = faqs && faqs.faqs.length > 0 ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqs.faqs.map((faq: { question: string; answer: string }) => ({
            "@type": "Question",
            "name": faq.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": faq.answer
            }
        }))
    } : null;

    return (
        <>
            <FareHarborSetter link={fareharborLink} />
            {/* JSON-LD Structured Data for SEO */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(cityGraphSchema).replace(/</g, "\\u003c") }}
            />
            {faqSchema &&
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
                />
            }

            <main>
                <section>
                    <div className="main-section-container">
                        <div className="image-container">
                            <MainImage src={mainImage[0].img} alt={mainImage[0].alt || heroAlt} />
                        </div>
                        <div className="data-container">
                            <div className="data">
                                <div className="data-info">
                                    <h1>{acf.title}</h1>
                                    <p>{acf.subheadline}</p>
                                </div>
                                <div className="ctas">
                                    <BookNowButton link={fareharborLink} />

                                    <Link href="#tour-experiences" className="view-the-experience">View the experience</Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                <section>
                    <AsFeaturedIn asFeatureInImages={asFeatureInImages} />
                </section>
                {/* Tours arriba: antes quedaban a casi tres pantallas de scroll */}
                <section className="fourth-section" id="tour-experiences">
                    <JustRelax />
                    <TravelGuideCardsSection tours={tours} />
                </section>
                <section className="third-section">
                    <div className="content" dangerouslySetInnerHTML={{ __html: content }}>
                    </div>
                </section>
                {data_our_experiences_section &&
                    <OurExperiencesSection
                        title={data_our_experiences_section.title}
                        items={data_our_experiences_section.items}
                    >
                        <CityBookNowCta link={fareharborLink} />
                    </OurExperiencesSection>
                }

                {(comments && comments.length > 0) &&
                    <section className="city-comments-section">
                        <h2 className="city-comments-title font-dk-otago text-center text-[1.5rem] leading-none md:text-[2rem]">What our guests say</h2>
                        <div className="city-comments-container">
                            {comments.slice(0, 3).map((comment, i) => (
                                <CommentElement key={i} comment={comment} />
                            ))}
                        </div>

                        <ShowMoreBtn comments={comments} />
                        <CityBookNowCta link={fareharborLink} />
                    </section>
                }

                {localGuides.length > 0 &&
                    <section className="local-guide-section">
                        <div className="local-guide-container">
                            <MeetLocalGuides localGuides={localGuides} />
                        </div>
                        <CityBookNowCta link={fareharborLink} />
                    </section>
                }


                {(getToKnowTheCity && getToKnowTheCity.posts.length > 0) &&
                    <section className="home-fifth-section not-ready-to-book">
                        {/* <NotReadyToBook titles={getToKnowTheCity.titles} posts={getToKnowTheCity.posts} /> */}
                        {/* <section className="home-fifth-section not-ready-to-book" > */}
                        <div className="title-section">
                            <h4>{getToKnowTheCity.titles.title}</h4>
                            {getToKnowTheCity.titles.content &&
                                <div className="subtitle" dangerouslySetInnerHTML={{ __html: getToKnowTheCity.titles.content }}></div>
                            }
                        </div>
                        <div className="preview-wrapper">
                            {getToKnowTheCity.posts.map((post, i) => {
                                // Usar city_slug del post en lugar del slug de la ciudad actual
                                const citySlug = post.city_slug && post.city_slug !== 'undefined' && post.city_slug !== 'sin-ciudad'
                                    ? post.city_slug
                                    : null;
                                // El segmento de ciudad del artículo sale del título de la ciudad,
                                // no del slug de esta página (rio-de-janeiro-food-tours y no
                                // rio-de-janeiro): con el slug, cada link pasaba por un 308.
                                const href = `/travel-guide/${citySlug ?? slug}/${post.slug}/`

                                return (
                                    <Link
                                        className="preview-item"
                                        key={post.image.img + i}
                                        href={href}
                                    >
                                        <div className="preview-image-container">
                                            <img src={optimizedUrl(post.image.img, 640)} width={post.image.width} height={post.image.height} alt={post.image.alt} loading="lazy" />
                                            {post.city &&
                                                <p className="preview-city">{post.city}</p>
                                            }
                                        </div>
                                        <div className="preview-data">
                                            <span className="preview-key">{post.key}</span>
                                            <h3 dangerouslySetInnerHTML={{ __html: post.title.rendered }}></h3>
                                            <div className="preview-author">
                                                <span>By:</span> {post.author_name.name}
                                            </div>
                                            {/* Trello #9: la misma fecha que las cards del travel guide. */}
                                            {formatArticleDate(post.modified) && (
                                                <p className="preview-updated">
                                                    Updated <time dateTime={articleDateTime(post.modified)}>{formatArticleDate(post.modified)}</time>
                                                </p>
                                            )}
                                        </div>
                                    </Link>
                                )
                            })}
                        </div>
                        {/* Al hub de la ciudad (Trello "Architecture Issues"): todos sus artículos, no solo estos 3. */}
                        <Link href={`/travel-guide/${slugify(cityData.city_name)}/`} className="preview-read-all">Read The {cityLocality(cityData.city_name)} Travel Guide</Link>
                    </section>
                    // </section>
                }

                {faqs && faqs.faqs.length > 0 &&
                    <section className="faq-section-city">
                        <FaqSection faqs={faqs} />
                    </section>
                }

                <section className="next-adventure-section">
                    <NextAdventure />
                </section>

                <section className="w-full max-w-3xl mx-auto py-8 px-5 font-dk-otago">
                    <h2 className="text-[1.5rem] font-bold uppercase text-center py-6">Got any questions? <span className="text-primary">Contact Us!</span></h2>
                    {/* <FormContact /> */}
                    <div className="max-w-[700px] mx-auto" id="askForIt">
                        <TallyForm />
                    </div>
                </section>

            </main>
        </>
    )
}

// export const revalidate = 86400;