// Propiedad GA4 oficial del sitio: G-KJV962ZQ3V, la misma a la que FareHarbor manda las
// reservas desde su propia integración. Lo pidió el equipo de RevOps vía Propellic (Trello
// "GSC Y GA4", 2 dic 2026): con el sitio midiendo en otra propiedad, GA4 no veía la visita
// de origen y tomaba la página de FareHarbor como landing de la reserva.
//
// Está en el código y no en NEXT_PUBLIC_GA_ID a propósito: el measurement id es público,
// y así el cambio queda revisado en un PR en vez de depender de una variable de Vercel que
// puede quedar desincronizada entre entornos. NEXT_PUBLIC_GA_ID ya no se lee.
export const GA_ID = "G-KJV962ZQ3V";

// Propiedades anteriores que siguen recibiendo los page_view en paralelo durante la
// transición, para no cortar de golpe los reportes ni las campañas de paid media que
// cuelgan de ellas. G-F4ECJKFD9Z es "Sherpa Food Tours", la que medía el sitio hasta acá.
// Para dejar de mandarle, vaciar la lista.
export const GA_LEGACY_IDS: readonly string[] = ["G-F4ECJKFD9Z"];

export const GA_ALL_IDS: readonly string[] = [GA_ID, ...GA_LEGACY_IDS];

export const pageview = (url: string): void => {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  for (const id of GA_ALL_IDS) {
    window.gtag("config", id, {
      page_path: url,
    });
  }
};

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}
