import { API_URL, tokenActual } from "@/lib/server";
import { SLUG_VALIDO } from "@/lib/branding";

export const dynamic = "force-dynamic";

// Ícono de la empresa (guardado como data URI) servido como imagen; si no hay, el de la plataforma.
// Con ?empresa=codigo sirve el de esa empresa sin sesión (lo usa la app instalada desde el enlace de la empresa).
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("empresa")?.trim().toLowerCase() ?? "";
  try {
    let uri: string | null = null;
    if (SLUG_VALIDO.test(slug)) {
      const r = await fetch(`${API_URL}/public/empresas/${encodeURIComponent(slug)}/marca`, { cache: "no-store" });
      uri = r.ok ? (await r.json()).icono : null;
    } else {
      const token = await tokenActual();
      if (token) {
        const r = await fetch(`${API_URL}/auth/me`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
        uri = r.ok ? (await r.json()).empresa?.icono : null;
      }
    }
    const m = uri?.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (m) return new Response(Buffer.from(m[2], "base64"), { headers: { "content-type": m[1], "cache-control": slug ? "public, max-age=3600" : "private, max-age=3600" } });
  } catch { /* ícono por defecto */ }
  return Response.redirect(new URL("/icon-512.png", req.url), 302);
}
