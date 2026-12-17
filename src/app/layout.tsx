import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Footer from "../ui/components/footer";
import NavBarWrapper from "@/ui/components/nav-bar-wrapper";
import { wp } from "@/lib/wp";
import FareharborScript from "@/ui/components/FareharborScript";
import AffiliateTracker from "@/ui/components/affiliate-tracker";
import { FareHarborProvider } from "@/context/fareharbor-context";
import { Cookies } from "./Cookies";
import MarketingScripts from "@/ui/components/marketing-scripts";
import { Suspense } from "react";
import Script from "next/script";
import { GA_ID, GA_ALL_IDS } from "@/lib/gtag";
import MarqueeBanner from "@/ui/components/marquee-banner";
import WhatsAppButtonWrapper from "@/ui/components/whatsapp-button-wrapper";
// import { GoogleAnalytics } from '@next/third-parties/google'

const marqueeBanner = await wp.getMarqueeBanner();

const excelsior = localFont({
  src: [
    {
      path: "./fonts/Excelsior.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/Excelsior_Italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-excelsior",
  display: 'swap',
  fallback: ['system-ui', 'arial'],
  preload: true,
});

const dkOtago = localFont({
  src: "./fonts/DK_Otago.woff2",
  variable: "--font-dk-otago",
  weight: "400",
  style: "normal",
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial'],
});


export const metadata: Metadata = {
  title: "Sherpa Food Tours | Best Culinary Experiences Worldwide",
  description: "Experience authentic food tours around the world. Enjoy local flavors, cultural insights, and unique culinary adventures in top cities.",
  keywords: [
    "food tours",
    "culinary tours",
    "best food tours worldwide",
    "gourmet tours",
    "local food tours",
    "walking food tours",
    "street food tours",
    "food experiences",
    "authentic culinary experiences",
    "food and culture tours",
    "unique food tours",
    "food tours with local guides",
    "top city food tours",
    "culinary experiences in top cities",
    "international food tours",
    "cultural food tours",
    "food adventures",
    "food tastings",
    "food and wine tours",
    "food travel experiences"
  ],
  creator: "Guillermo Borthwick",
};


// Contenedor de Google Tag Manager de Propellic (Trello #35). GA4 se sigue cargando desde
// el código (ga-loader / ga-config, más abajo): el contenedor NO debe tener una etiqueta
// de GA4 de page_view, o cada visita se contaría dos veces. Comparte el dataLayer con el
// consent-default, así que respeta el Consent Mode v2 que ya está configurado.
const GTM_ID = "GTM-5KKNKJR";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  const [citiesRaw, toursRaw] = await Promise.all([
    wp.getAllCities(),
    wp.getAllTours().catch(() => []),
  ]);
  let cities: { id: number; city: string; slug: string; flag: { img: string; alt: string }; fareharborLink: string | null; tourCount: number }[] = [];

  if (citiesRaw && citiesRaw.length > 0) {
    cities = await Promise.all(
      citiesRaw.map(async (city: {
        id: number;
        title: { rendered: string };
        slug: string;
        acf: { country_flag: number; fareharbor_city_link?: string; tour?: number[] };
      }) => {
        return {
          id: city.id,
          city: city.title.rendered,
          slug: city.slug,
          flag: await wp.getPostImage(city.acf.country_flag),
          fareharborLink: city.acf?.fareharbor_city_link ?? null,
          tourCount: Array.isArray(city.acf?.tour) ? city.acf.tour.length : 0
        };
      })
    );
  }

  const tours: { slug: string; fareharborLink: string | null; isPrivate: boolean }[] = (toursRaw ?? []).map(
    (tour: { slug: string; acf?: { fareharbor?: { link?: string }; is_private?: boolean } }) => ({
      slug: tour.slug,
      fareharborLink: tour.acf?.fareharbor?.link ?? null,
      isPrivate: !!tour.acf?.is_private,
    })
  );

  return (
    <html lang="en">
      <head>
        <Script
          id="consent-default"
          strategy="beforeInteractive"
          data-cookieconsent="ignore"
        >
          {`
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('consent', 'default', {
      ad_personalization: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      analytics_storage: 'denied',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      security_storage: 'granted',
      wait_for_update: 500
    });
    gtag('set', 'ads_data_redaction', true);
  `}
        </Script>

        <Script
          id="gtm"
          strategy="afterInteractive"
          data-cookieconsent="ignore"
        >
          {`
    (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','${GTM_ID}');
  `}
        </Script>

        <Cookies />

        {/* Preconnect para recursos críticos de terceros */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://connect.facebook.net" />
        <link rel="preconnect" href="https://fareharbor.com" />
        <link rel="dns-prefetch" href="https://consent.cookiebot.com" />
        <link rel="dns-prefetch" href="https://www.redditstatic.com" />
        <link rel="dns-prefetch" href="https://analytics.tiktok.com" />
      </head>
      <body className={`${excelsior.variable} ${dkOtago.variable} antialiased`}>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <FareHarborProvider>
        {marqueeBanner.ok && marqueeBanner.data && marqueeBanner.data.length > 0 && (
          <MarqueeBanner bannerTitle={marqueeBanner.data[0].title.rendered} bannerLink={marqueeBanner.data[0].acf?.redirect_to} />
        )}

        <NavBarWrapper cities={cities} tours={tours} />

        {children}
        <Footer cities={cities} />
        <Suspense fallback={null}>
          <WhatsAppButtonWrapper />
        </Suspense>
        <FareharborScript />
        <AffiliateTracker />

        <Suspense fallback={null}>
          <MarketingScripts />
        </Suspense>

        <Script
          id="consent-update"
          strategy="afterInteractive"
        >
          {`
    (function() {
      function updateConsent() {
        if (!window.Cookiebot || typeof window.gtag !== 'function') return;

        const preferencesGranted = !!window.Cookiebot.consent?.preferences;
        const statisticsGranted = !!window.Cookiebot.consent?.statistics;
        const marketingGranted = !!window.Cookiebot.consent?.marketing;

        window.gtag('consent', 'update', {
          analytics_storage: statisticsGranted ? 'granted' : 'denied',
          ad_storage: marketingGranted ? 'granted' : 'denied',
          ad_user_data: marketingGranted ? 'granted' : 'denied',
          ad_personalization: marketingGranted ? 'granted' : 'denied',
          functionality_storage: preferencesGranted ? 'granted' : 'denied',
          personalization_storage: preferencesGranted ? 'granted' : 'denied',
        });
      }

      window.addEventListener('CookiebotOnConsentReady', updateConsent, false);
      window.addEventListener('CookiebotOnAccept', updateConsent, false);
      window.addEventListener('CookiebotOnDecline', updateConsent, false);

      updateConsent();
    })();
  `}
        </Script>

        <Script
          id="ga-loader"
          strategy="afterInteractive"
          data-cookieconsent="ignore"
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        />

        <Script
          id="ga-config"
          strategy="afterInteractive"
          data-cookieconsent="ignore"
        >
          {`
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    ${JSON.stringify(GA_ALL_IDS)}.forEach(function (id) {
      gtag('config', id, { anonymize_ip: true });
    });
  `}
        </Script>


        </FareHarborProvider>
      </body>
    </html>
  );
}
