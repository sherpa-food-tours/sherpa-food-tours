import { buildLlmsFullTxt, getLlmsData } from "@/lib/llms";

// Igual que el sitemap: se regenera cada hora con lo que haya en WordPress.
export const revalidate = 3600;

export async function GET() {
  const body = buildLlmsFullTxt(await getLlmsData());
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
