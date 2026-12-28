// Paginacion del travel guide. Va en un archivo aparte porque la usan el servidor
// (listing.tsx, page/[n]) y el cliente (infinite-scroll.tsx).

export const PER_PAGE = 10;

/** La pagina 1 es /travel-guide/; no existe /travel-guide/page/1/ (redirige). */
export function travelGuidePagePath(page: number): string {
    return page <= 1 ? "/travel-guide/" : `/travel-guide/page/${page}/`;
}
