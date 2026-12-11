"use client";
import { useEffect, useMemo, useState } from "react";
import { Building2, Copy, Search } from "lucide-react";
import { api } from "@/lib/client";
import { fmtNum } from "@/lib/format";
import type { ActividadT } from "@/lib/types";
import { Aviso, Boton, Campo, Chip, Esqueleto, Input, useAviso } from "./ui";

/** Una fila nueva de subítem, tal como la edita el panel de subítems. */
export type FilaNueva = { nombre: string; ubicacion: string; um: string; cantidad: string; equivale: string; aporta_avance: boolean; tarifa: string };

const MAX_GENERADOS = 400;

/** Nombre del apartamento: piso seguido del número con dos dígitos (piso 2, apto 1 → 201; piso 17, apto 4 → 1704). */
export const nombreApto = (prefijo: string, piso: number, apto: number) => `${prefijo}${piso}${String(apto).padStart(2, "0")}`;

/**
 * Crea de una vez los subítems de una torre: un subítem por apartamento de cada piso.
 * No guarda: agrega las filas a la lista para que el usuario las revise y pulse Guardar.
 */
export function GeneradorSubitems({ um, falta, existentes, onAgregar, onCancelar }: {
  um: string; falta: number; existentes: string[]; onAgregar: (filas: FilaNueva[]) => void; onCancelar: () => void;
}) {
  const [f, setF] = useState({ pisoDesde: "2", pisoHasta: "17", aptoDesde: "1", aptoHasta: "4", prefijo: "", um: "UND", equivale: "", tarifa: "" });
  const set = (c: Partial<typeof f>) => setF((x) => ({ ...x, ...c }));

  const plan = useMemo(() => {
    const [p1, p2, a1, a2] = [f.pisoDesde, f.pisoHasta, f.aptoDesde, f.aptoHasta].map((v) => Math.trunc(Number(v)));
    if (![p1, p2, a1, a2].every((n) => Number.isFinite(n) && n >= 0) || p2 < p1 || a2 < a1 || a2 > 99) return null;
    const ya = new Set(existentes.map((n) => n.trim().toLowerCase()));
    const filas: { nombre: string; ubicacion: string }[] = [];
    let repetidos = 0;
    for (let p = p1; p <= p2; p++) for (let a = a1; a <= a2; a++) {
      const nombre = nombreApto(f.prefijo, p, a);
      if (ya.has(nombre.trim().toLowerCase())) { repetidos++; continue; }
      filas.push({ nombre, ubicacion: `Piso ${p}` });
    }
    return { filas, repetidos, total: (p2 - p1 + 1) * (a2 - a1 + 1) };
  }, [f, existentes]);

  const n = plan?.filas.length ?? 0;
  // Si no se escribe la equivalencia, se reparte lo que falta del ítem en partes iguales (redondeando hacia abajo).
  const auto = n && falta > 0 ? Math.floor((falta / n) * 10000) / 10000 : 0;
  const equivale = f.equivale === "" ? auto : Number(f.equivale) || 0;
  const pasa = equivale * n > falta + 1e-6;
  const demasiados = n > MAX_GENERADOS;

  function agregar() {
    if (!plan || !n || demasiados) return;
    // En reparto automático el último absorbe el residuo del redondeo, para que el ítem quede repartido exacto.
    const ultimo = f.equivale === "" && auto ? Math.round((falta - auto * (n - 1)) * 10000) / 10000 : equivale;
    onAgregar(plan.filas.map((x, k) => {
      const v = k === n - 1 ? ultimo : equivale;
      return { ...x, um: f.um.trim() || "UND", cantidad: "1", equivale: v ? String(v) : "", aporta_avance: true, tarifa: f.tarifa };
    }));
  }

  return (
    <div className="space-y-3 rounded-xl border border-marca/30 bg-marca-50 p-3">
      <p className="flex items-center gap-2 font-semibold text-tinta"><Building2 className="size-4" aria-hidden /> Generar apartamentos por piso</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Campo etiqueta="Piso desde"><Input data-autofocus type="number" inputMode="numeric" min={0} className="num" value={f.pisoDesde} onChange={(e) => set({ pisoDesde: e.target.value })} /></Campo>
        <Campo etiqueta="Piso hasta"><Input type="number" inputMode="numeric" min={0} className="num" value={f.pisoHasta} onChange={(e) => set({ pisoHasta: e.target.value })} /></Campo>
        <Campo etiqueta="Apto desde"><Input type="number" inputMode="numeric" min={0} max={99} className="num" value={f.aptoDesde} onChange={(e) => set({ aptoDesde: e.target.value })} /></Campo>
        <Campo etiqueta="Apto hasta"><Input type="number" inputMode="numeric" min={0} max={99} className="num" value={f.aptoHasta} onChange={(e) => set({ aptoHasta: e.target.value })} /></Campo>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_6rem]">
        <Campo etiqueta="Antes del número (opcional)" ayuda={`Así quedan: ${nombreApto(f.prefijo, Number(f.pisoDesde) || 0, Number(f.aptoDesde) || 0)}, ${nombreApto(f.prefijo, Number(f.pisoDesde) || 0, (Number(f.aptoDesde) || 0) + 1)}…`}>
          <Input maxLength={40} value={f.prefijo} placeholder="Apto " onChange={(e) => set({ prefijo: e.target.value })} />
        </Campo>
        <Campo etiqueta="Unidad"><Input maxLength={12} value={f.um} onChange={(e) => set({ um: e.target.value })} /></Campo>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Campo etiqueta={`Cada uno equivale a (${um})`} ayuda={f.equivale === "" ? (auto ? `Vacío: se reparte lo que falta, ${fmtNum(auto)} ${um} a cada uno` : "Ya no queda nada por repartir del ítem") : undefined}>
          <Input type="number" min={0} step="any" inputMode="decimal" className="num" value={f.equivale} placeholder={auto ? String(auto) : "0"} onChange={(e) => set({ equivale: e.target.value })} />
        </Campo>
        <Campo etiqueta={`Tarifa por ${f.um || "unidad"} (opcional)`}>
          <Input type="number" min={0} inputMode="numeric" className="num" value={f.tarifa} onChange={(e) => set({ tarifa: e.target.value })} />
        </Campo>
      </div>

      {!plan ? <Aviso tono="error">Revise los pisos y apartamentos: el «hasta» no puede ser menor que el «desde», y los apartamentos van de 0 a 99.</Aviso> : (
        <p className="text-sm text-suave">
          Se agregan <strong className="text-tinta">{n}</strong> subítems
          {n > 0 && <> ({plan.filas[0].nombre}{n > 1 && <> … {plan.filas[n - 1].nombre}</>})</>}
          {plan.repetidos > 0 && <>; {plan.repetidos} ya existían y se saltan</>}.
          {n > 0 && equivale > 0 && <> En total suman {fmtNum(equivale * n)} {um} del ítem.</>}
        </p>)}
      {pasa && <Aviso tono="error">Suman más de lo que falta por repartir ({fmtNum(falta)} {um}). Baje la equivalencia o déjela vacía.</Aviso>}
      {demasiados && <Aviso tono="error">Son más de {MAX_GENERADOS} subítems de una vez. Genérelos por tramos de pisos.</Aviso>}
      {n > 0 && equivale === 0 && <Aviso tono="alerta">Quedan sin equivalencia: complétela en cada uno o use «Repartir parejo» antes de guardar.</Aviso>}

      <div className="flex flex-wrap gap-2">
        <Boton type="button" disabled={!n || pasa || demasiados} onClick={agregar}>Agregar {n || ""} a la lista</Boton>
        <Boton type="button" variante="secundario" onClick={onCancelar}>Cancelar</Boton>
      </div>
      <p className="text-xs text-suave">Se agregan a la lista sin guardar: revíselos y pulse Guardar.</p>
    </div>
  );
}

/** Copia los subítems ya guardados del ítem a otros ítems de la obra que todavía no tienen. */
export function CopiarSubitems({ obraId, item, cuantos, onListo, onCancelar }: {
  obraId: string; item: ActividadT; cuantos: number; onListo: () => void; onCancelar: () => void;
}) {
  const aviso = useAviso();
  const [items, setItems] = useState<ActividadT[] | null>(null);
  const [error, setError] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [buscar, setBuscar] = useState("");
  const [tarifas, setTarifas] = useState(false);
  const [copiando, setCopiando] = useState(false);

  useEffect(() => {
    let vivo = true;
    api<{ actividades: ActividadT[] }>(`obras/${obraId}/contrato`)
      .then((d) => { if (vivo) setItems(d.actividades.filter((a) => !a.padre_id && a.id !== item.id)); })
      .catch((e) => vivo && setError(e.message));
    return () => { vivo = false; };
  }, [obraId, item.id]);

  const t = buscar.trim().toLowerCase();
  const vistos = (items ?? []).filter((a) => !t || `${a.item} ${a.nombre} ${a.capitulo}`.toLowerCase().includes(t));
  const libres = vistos.filter((a) => !a.subitems);
  const alternar = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const ejemplo = (items ?? []).find((a) => sel.has(a.id));

  async function copiar() {
    setCopiando(true);
    try {
      const r = await api<{ items: number; subitems: number }>(`obras/${obraId}/actividades/${item.id}/subitems/copiar`, {
        method: "POST", body: { destinos: [...sel], copiar_tarifa: tarifas } });
      aviso(`Copiados ${r.subitems} subítems a ${r.items} ítem(s).`);
      onListo();
    } catch (x) { aviso(x instanceof Error ? x.message : "No se pudo copiar", "error"); } finally { setCopiando(false); }
  }

  return (
    <div className="space-y-3 rounded-xl border border-marca/30 bg-marca-50 p-3">
      <p className="flex items-center gap-2 font-semibold text-tinta"><Copy className="size-4" aria-hidden /> Copiar estos {cuantos} subítems a otros ítems</p>
      <p className="text-sm text-suave">Se copian nombres, ubicación y unidades. La equivalencia se ajusta a la cantidad de cada ítem. Solo se puede copiar a ítems que todavía no tienen subítems.</p>
      {error && <Aviso tono="error">{error}</Aviso>}
      {!items && !error && <Esqueleto className="h-32" />}
      {items && <>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-suave" aria-hidden />
          <Input aria-label="Buscar ítem" className="pl-9" placeholder="Buscar ítem del contrato" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Boton type="button" tam="sm" variante="secundario" disabled={!libres.length} onClick={() => setSel(new Set([...sel, ...libres.map((a) => a.id)]))}>Marcar los {libres.length} disponibles</Boton>
          {sel.size > 0 && <Boton type="button" tam="sm" variante="fantasma" onClick={() => setSel(new Set())}>Desmarcar todo</Boton>}
        </div>
        <ul className="max-h-72 divide-y divide-borde overflow-y-auto rounded-lg border border-borde bg-tarjeta">
          {vistos.length === 0 && <li className="p-3 text-sm text-suave">Ningún ítem coincide.</li>}
          {vistos.map((a) => (
            <li key={a.id}>
              <label className={`flex min-h-12 items-center gap-3 px-3 py-2 ${a.subitems ? "text-suave" : "cursor-pointer hover:bg-marca-50"}`}>
                <input type="checkbox" className="size-5" disabled={!!a.subitems} checked={sel.has(a.id)} onChange={() => alternar(a.id)} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{a.nombre}</span>
                  <span className="text-xs text-suave">{a.item ? `${a.item} · ` : ""}{fmtNum(a.cantidad)} {a.um}</span></span>
                {!!a.subitems && <Chip tono="neutro">Ya tiene {a.subitems}</Chip>}
              </label>
            </li>))}
        </ul>
        <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-5" checked={tarifas} onChange={(e) => setTarifas(e.target.checked)} />
          Copiar también las tarifas (normalmente cambian de un ítem a otro)
        </label>
        {ejemplo && item.cantidad > 0 && <p className="text-sm text-suave">Ejemplo: en «{ejemplo.nombre}» ({fmtNum(ejemplo.cantidad)} {ejemplo.um}) lo repartido pasa a escala ×{fmtNum(ejemplo.cantidad / item.cantidad)}.</p>}
        <div className="flex flex-wrap gap-2">
          <Boton type="button" cargando={copiando} disabled={!sel.size} onClick={copiar}>Copiar a {sel.size} ítem(s)</Boton>
          <Boton type="button" variante="secundario" onClick={onCancelar}>Cancelar</Boton>
        </div>
      </>}
    </div>
  );
}
