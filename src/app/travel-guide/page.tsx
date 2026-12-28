
// import "./travel-guide.css";
import React from "react";
import { Metadata } from "next";
import { type PostWithImageData } from "../utils/formatPostWithEmbed";
import TravelGuideListing from "./listing";

export type PostWithImage = PostWithImageData;

export const metadata: Metadata = {
    title: "Food Tour & Travel Guide | Sherpa Food Tours",
    description: "Explore Sherpa Food Tours travel guides for local food, drinks and unique experiences, with tips on authentic flavors, hidden gems and places to explore.",
    keywords: [
        "travel guide",
        "food travel guide",
        "culinary travel guide",
        "best restaurants",
        "food experiences",
        "travel tips",
        "food and drink guide",
        "local food recommendations",
        "authentic food experiences",
        "world food guide",
        "culinary destinations",
        "food tourism",
        "restaurant recommendations",
        "local cuisine guide"
    ],
    authors: [{ name: "Sherpa Food Tours" }],
    openGraph: {
        title: "Food Tour & Travel Guide | Sherpa Food Tours",
        description: "Explore Sherpa Food Tours travel guides for local food, drinks and unique experiences, with tips on authentic flavors, hidden gems and places to explore.",
        url: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.sherpafoodtours.com'}/travel-guide/`,
        siteName: "Sherpa Food Tours",
        images: [
            {
                url: "/imagen-de-portada.webp",
                width: 1200,
                height: 630,
                alt: "Sherpa Food Tours Travel Guide",
            },
        ],
        locale: "en_US",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Food Tour & Travel Guide | Sherpa Food Tours",
        description: "Explore Sherpa Food Tours travel guides for local food, drinks and unique experiences, with tips on authentic flavors, hidden gems and places to explore.",
        images: ["/imagen-de-portada.webp"],
    },
    alternates: {
        canonical: `https://www.sherpafoodtours.com/travel-guide/`,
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
}

export default async function TravelGuidePage() {
    return <TravelGuideListing page={1} />;
}


export const revalidate = 86400;
