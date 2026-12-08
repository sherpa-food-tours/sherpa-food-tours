"use client";

import { withAffiliateRef } from "@/lib/affiliate";
import { generateEventId, sendServerEvent } from "@/lib/tiktok-client";

// Sin ga4t a propósito: el script de FareHarbor (autolightframe) lo agrega solo al abrir el
// lightframe, con el clientId y el sessionId reales del visitante para cada propiedad GA4
// que carga la página. Un ga4t fijo en la URL le gana a ese y pega todas las reservas al
// mismo visitante, así que GA4 no puede unir la reserva con la visita de origen.
const FAREHARBOR_BOOK_URL =
  "https://fareharbor.com/embeds/book/sherpafoodtours_argentina/?flow=1413860&language=en-us&full-items=yes&back=https://www.sherpafoodtours.com/&g4=yes";

/**
 * Saca el ga4t de cualquier URL de FareHarbor para que lo complete el script de FareHarbor.
 *
 * La URL está copiada en más de un lugar: NEXT_PUBLIC_DEFAULT_FAREHARBOR_LINK, que el navbar
 * pasa como `link`, y los links de cada tour y ciudad en ACF. Si alguna trae un ga4t viejo
 * o con un clientId fijo, se descarta acá.
 */
function withoutFixedGa4t(url: string): string {
  return url.replace(/([?&])ga4t=[^&]*&?/i, "$1").replace(/[?&]$/, "");
}

export default function BookNowButton({ link, data_tour }: { link?: string; data_tour?: string }) {
  const href = withoutFixedGa4t(link || FAREHARBOR_BOOK_URL);

  return (
    <button
      className="book-now-button cursor-pointer"
      type="button"
      data-fareharbor-lightframe={data_tour}
      onClick={(e) => {
        e.preventDefault();
        const eventId = generateEventId();
        if (typeof window.rdt === "function") {
          window.rdt("track", "AddToCart");
        }
        if (typeof window.ttq?.track === "function") {
          window.ttq.track("AddToCart", { event_id: eventId });
        }
        sendServerEvent("AddToCart", eventId, {
          content_type: "product",
          content_id: data_tour || "general",
        });
        const tempAnchor = document.createElement("a");
        // El código de afiliado se lee recién acá, en el click: en el render del server
        // no hay cookie. AffiliateTracker también lo agregaría, esto lo deja explícito.
        tempAnchor.href = withAffiliateRef(href);
        if (data_tour) {
          tempAnchor.setAttribute("data-fareharbor-lightframe", data_tour);
        }
        tempAnchor.style.display = "none";
        document.body.appendChild(tempAnchor);
        tempAnchor.click();
        tempAnchor.remove();
      }}
    >
      Book Now
    </button>
  );
}
