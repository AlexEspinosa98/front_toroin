import { ProveedorAvisos } from "@/components/ui";
import { Shell } from "@/components/Shell";
import { SessionProvider } from "@/lib/session";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProveedorAvisos>
      {/* Con sesión, el manifiesto toma la empresa del usuario y la app instalada abre en su enlace */}
      <link rel="manifest" href="/api/manifest" crossOrigin="use-credentials" />
      <SessionProvider>
        <Shell>{children}</Shell>
      </SessionProvider>
    </ProveedorAvisos>
  );
}
