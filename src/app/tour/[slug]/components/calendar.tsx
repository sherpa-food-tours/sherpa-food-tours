"use client";

import { useEffect, useRef, useState } from "react";
import { withAffiliateRef } from "@/lib/affiliate";

const FAREHARBOR_ORIGIN = "https://fareharbor.com";
// Alto con el que arranca el iframe, antes de que el calendario avise cuánto mide.
const MIN_HEIGHT = 600;

/**
 * Abre el lightframe de FareHarbor para una URL relativa que manda el calendario.
 *
 * Se hace con un <a> temporal, igual que BookNowButton: el script de FareHarbor
 * (autolightframe) intercepta el click y abre el lightframe. Si el script no cargó,
 * el link navega a FareHarbor, que es mejor que un click que no hace nada.
 */
function openFareharborLightframe(path: string) {
  // Sólo rutas relativas: la URL viene en un postMessage y no tiene que poder llevar a otro host.
  if (!path.startsWith("/") || path.startsWith("//")) return;
  const anchor = document.createElement("a");
  anchor.href = withAffiliateRef(`${FAREHARBOR_ORIGIN}/embeds/book${path}`);
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export default function Calendar({link}: {link?: string}) {
  // const defaultLink = "https://fareharbor.com/embeds/calendar/sherpafoodtours_argentina/items/627977/?flow=1385081&full-items=yes&fallback=simple";
  // El código de afiliado vive en una cookie, que el server no ve: se agrega después de
  // montar para no romper la hidratación. Sólo recarga el iframe si hay un afiliado.
  const [srcLink, setSrcLink] = useState(link);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(MIN_HEIGHT);

  useEffect(() => {
    setSrcLink(withAffiliateRef(link));
  }, [link]);

  // Al elegir un horario, el calendario de FareHarbor no abre nada por su cuenta: le manda
  // un postMessage {type: "fareharbor.open", url} a la página. El script de FareHarbor sólo
  // atiende esos mensajes de los iframes que crea él mismo con su script de embed, y este
  // iframe lo armamos nosotros, así que el mensaje se perdía y el widget no respondía al
  // click. Lo atendemos acá.
  //
  // Lo mismo pasa con {type: "fareharbor.height", height}: el calendario avisa cuánto mide
  // (con los horarios de un día pasa los 800px) y, sin nadie que lo escuche, el iframe
  // quedaba fijo en 600px y los horarios de abajo se cortaban sin poder scrollear.
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== FAREHARBOR_ORIGIN) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      let data: unknown = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const { type, url, height } = data as { type?: unknown; url?: unknown; height?: unknown };
      if (type === "fareharbor.open" && typeof url === "string") {
        openFareharborLightframe(url);
      } else if (type === "fareharbor.height" && typeof height === "number" && Number.isFinite(height)) {
        // Nunca por debajo del alto inicial, para que la página no salte al cargar.
        setHeight(Math.max(MIN_HEIGHT, Math.ceil(height)));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className="fareharbor-calendar-wrap" style={{ minHeight: `${MIN_HEIGHT}px` }}>
      <iframe
        ref={iframeRef}
        key={srcLink}
        src={srcLink}
        frameBorder="0"
        width="100%"
        height={height}
        title="FareHarbor Calendar"
        style={{ border: "0" }}
        allow="payment"
      />
    </div>
  );
}
