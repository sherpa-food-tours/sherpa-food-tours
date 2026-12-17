// components/NavBarWrapper.tsx
"use client";

import { usePathname } from "next/navigation";
import { useFareHarbor } from "@/context/fareharbor-context";
import NavBar from "./nav-bar";


export default function NavBarWrapper({ cities, tours }: { cities: { id: number; city: string; slug: string; flag: { img: string; alt: string }; fareharborLink?: string | null; tourCount?: number }[]; tours?: { slug: string; fareharborLink: string | null; isPrivate?: boolean }[] }) {
  const pathname = usePathname();
  const { fareharborLink: contextLink } = useFareHarbor();

  // Derive fareharbor link from cities/tours data based on current page
  let fareharborLink: string | null = contextLink;
  let isPrivateTour = false;
  const citySlugMatch = pathname.match(/^\/city\/([^/]+)/);
  const tourSlugMatch = pathname.match(/^\/tour\/([^/?]+)/);
  if (citySlugMatch) {
    const citySlug = citySlugMatch[1];
    const city = cities.find(c => c.slug === citySlug);
    if (city?.fareharborLink) {
      fareharborLink = city.fareharborLink;
    }
  } else if (tourSlugMatch && tours) {
    const tourSlug = tourSlugMatch[1];
    const tour = tours.find(t => t.slug === tourSlug);
    // Los privados se piden por el formulario, como en el resto de la página. Su link de
    // FareHarbor en ACF no es confiable: en varios apunta al privado de Buenos Aires.
    if (tour?.isPrivate) {
      isPrivateTour = true;
    } else if (tour?.fareharborLink) {
      fareharborLink = tour.fareharborLink;
    }
  }

  return <NavBar currentPath={pathname} cities={cities} fareharborLink={fareharborLink} isPrivateTour={isPrivateTour} />;
}
