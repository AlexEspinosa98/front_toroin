import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LoginEmpresa } from "@/components/LoginForm";
import { API_URL, tokenActual } from "@/lib/server";
import { SLUG_VALIDO } from "@/lib/branding";

type Props = { params: Promise<{ empresa: string }> };
type MarcaPublica = { slug: string; nombre: string; nombre_app: string | null; icono: string | null };

async function marca(slug: string): Promise<MarcaPublica | null> {
  if (!SLUG_VALIDO.test(slug)) return null;
  const r = await fetch(`${API_URL}/public/empresas/${encodeURIComponent(slug)}/marca`, { cache: "no-store" }).catch(() => null);
  return r?.ok ? r.json() : null;
}

// En iPhone el nombre y el ícono de la app instalada salen de estas etiquetas, no del manifiesto
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await marca((await params).empresa.toLowerCase());
  if (!m) return {};
  const nombre = m.nombre_app || m.nombre;
  return { title: nombre, appleWebApp: { capable: true, title: nombre, statusBarStyle: "default" }, icons: m.icono ? { apple: `/api/icono?empresa=${m.slug}` } : undefined };
}

// Enlace único de acceso de una empresa: https://<front>/<codigo>  (p. ej. /toroin).
// Fija la empresa (no se pide el código) y la app instalada desde aquí siempre abre en este enlace.
export default async function AccesoEmpresa({ params }: Props) {
  const slug = (await params).empresa.toLowerCase();
  const m = await marca(slug);
  if (!m) notFound();
  // Si ya hay sesión abierta en esta misma empresa, la app instalada entra directo al inicio
  const token = await tokenActual();
  if (token) {
    const r = await fetch(`${API_URL}/auth/me`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null);
    const yo = r?.ok ? await r.json() : null;
    if (yo?.empresa?.slug === slug) redirect("/");
  }
  return <><link rel="manifest" href={`/api/manifest?empresa=${slug}`} crossOrigin="use-credentials" /><LoginEmpresa slugFijo={slug} /></>;
}
