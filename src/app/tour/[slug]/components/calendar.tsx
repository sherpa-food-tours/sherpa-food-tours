"use client";

import { useEffect, useRef, useState } from "react";
import { withAffiliateRef } from "@/lib/affiliate";

const FAREHARBOR_ORIGIN = "https://fareharbor.com";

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

  useEffect(() => {
    setSrcLink(withAffiliateRef(link));
  }, [link]);

  // Al elegir un horario, el calendario de FareHarbor no abre nada por su cuenta: le manda
  // un postMessage {type: "fareharbor.open", url} a la página. El script de FareHarbor sólo
  // atiende esos mensajes de los iframes que crea él mismo con su script de embed, y este
  // iframe lo armamos nosotros, así que el mensaje se perdía y el widget no respondía al
  // click. Lo atendemos acá.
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
      const { type, url } = data as { type?: unknown; url?: unknown };
      if (type === "fareharbor.open" && typeof url === "string") {
        openFareharborLightframe(url);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className="fareharbor-calendar-wrap" style={{ minHeight: "600px" }}>
      <iframe
        ref={iframeRef}
        key={srcLink}
        src={srcLink}
        frameBorder="0"
        width="100%"
        height="600"
        title="FareHarbor Calendar"
        style={{ border: "0" }}
        allow="payment"
      />
    </div>
  );
}
