import { Metadata } from "next";
import { notFound } from "next/navigation";
import TravelGuideListing from "../../listing";
import { travelGuidePagePath } from "../../pagination";

// /travel-guide/page/<n>/ (n >= 2). /travel-guide/page/1/ redirige a /travel-guide/
// (src/lib/redirects.ts). El segmento estatico "page" le gana a [city], asi que no choca
// con /travel-guide/<ciudad>/<articulo>/.

function parsePage(n: string): number | null {
    if (!/^\d+$/.test(n)) return null;
    const page = Number(n);
    return page >= 2 ? page : null;
}

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
    const { n } = await params;
    const page = parsePage(n);
    if (!page) return {};

    const url = `https://www.sherpafoodtours.com${travelGuidePagePath(page)}`;
    const title = `Food Tour & Travel Guide - Page ${page} | Sherpa Food Tours`;
    const description = `Page ${page} of the Sherpa Food Tours travel guide: local food, drinks and unique experiences, with tips on authentic flavors and hidden gems.`;

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            url,
            siteName: "Sherpa Food Tours",
            images: [{ url: "/imagen-de-portada.webp", width: 1200, height: 630, alt: "Sherpa Food Tours Travel Guide" }],
            locale: "en_US",
            type: "website",
        },
        // Cada pagina es canonica de si misma: apuntarlas a la 1 le diria a Google que
        // ignore los articulos que solo aparecen aca.
        alternates: { canonical: url },
        robots: { index: true, follow: true },
    };
}

// Sin paginas pregeneradas: cada una se arma la primera vez que se pide y queda en
// cache (ISR). Asi el build no le suma pedidos a Hostinger.
export async function generateStaticParams() {
    return [];
}

export default async function TravelGuidePaged({ params }: { params: Promise<{ n: string }> }) {
    const { n } = await params;
    const page = parsePage(n);
    if (!page) notFound();

    return <TravelGuideListing page={page} />;
}

export const revalidate = 86400;
