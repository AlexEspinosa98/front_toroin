import { API_URL, tokenActual } from "@/lib/server";
import { SLUG_VALIDO } from "@/lib/branding";

export const dynamic = "force-dynamic";

type MarcaPublica = { slug: string; nombre: string; nombre_app: string | null; color_primario: string | null; icono: string | null };

/** Marca de la empresa: la del enlace (?empresa=) o, si no hay, la de la sesión. */
async function marcaDe(slug: string | null): Promise<MarcaPublica | null> {
  try {
    if (slug) {
      const r = await fetch(`${API_URL}/public/empresas/${encodeURIComponent(slug)}/marca`, { cache: "no-store" });
      return r.ok ? await r.json() : null;
    }
    const token = await tokenActual();
    if (!token) return null;
    const r = await fetch(`${API_URL}/auth/me`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
    return r.ok ? (await r.json()).empresa ?? null : null;
  } catch { return null; }
}

// Manifiesto de la app instalable. Con empresa, la app instalada queda amarrada a ella:
// abre en su enlace (/codigo), con su nombre, color e ícono, y nunca pide el código de empresa.
export async function GET(req: Request) {
  const pedido = new URL(req.url).searchParams.get("empresa")?.trim().toLowerCase() ?? "";
  const m = await marcaDe(SLUG_VALIDO.test(pedido) ? pedido : null);
  const nombre = m ? m.nombre_app || m.nombre : "Gestión de obra";
  const color = m?.color_primario || "#19185A";
  const inicio = m ? `/${m.slug}` : "/";
  const iconos = m?.icono
    ? [{ src: `/api/icono?empresa=${m.slug}`, sizes: "192x192", type: "image/png", purpose: "any" }, { src: `/api/icono?empresa=${m.slug}`, sizes: "512x512", type: "image/png", purpose: "any" }]
    : [{ src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }, { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }];
  return Response.json({
    id: inicio, name: nombre, short_name: nombre.slice(0, 12), description: "Gestión de obra, personal y finanzas", lang: "es",
    start_url: inicio, scope: "/", display: "standalone", orientation: "portrait", background_color: "#f6f7fb", theme_color: color, icons: iconos,
  }, { headers: { "content-type": "application/manifest+json", "cache-control": "private, no-store" } });
}
