/** Piezas visuales que muestran lo que devuelve el modelo orientador (explicaciones, presupuesto, mercado). */
import { money } from "@rumbo/engine";
import { Card, Note, Tag } from "../ui";
import { NIVEL_TEXTO } from "../orientador";
import { arr, type IaMercado, type IaRec, type IaResultado } from "../orientador";

const ESTADO_TONO: Record<string, "lago" | "sol" | "magenta" | "ink"> = { cabe_en_cualquiera: "lago", solo_economica_o_publica: "sol", fuera: "magenta", sin_dato: "ink" };
const soles = (n?: number | null) => (n == null ? "—" : money(n));

export const primerPorQue = (r: IaRec) => {
  const p = r.por_que_te_encaja?.[0];
  return p ? `Te encaja porque ${p.rasgo.charAt(0).toLowerCase()}${p.rasgo.slice(1)}${p.evidencia ? ` (tú dijiste: «${p.evidencia}»)` : ""}.` : "";
};

/** Resumen corto para la tarjeta de “Tus 3 rumbos”. */
export function IaTarjeta({ r }: { r: IaRec }) {
  const tono = ESTADO_TONO[r.presupuesto?.estado ?? "sin_dato"] ?? "ink";
  const d = r.mercado?.demanda_texto;
  return (
    <div className="rumbo-card-finances mt-3 grid gap-2">
      <div className="rumbo-pension"><p className="rumbo-section-label">Pensión referencial</p><p><strong>{r.pension ? `${soles(r.pension.min)}–${soles(r.pension.max)}` : "Por confirmar"}</strong>{r.pension && <span> al mes</span>}</p></div>
      {r.presupuesto?.mensaje && <p className={`rumbo-budget rumbo-budget--${tono}`}>{r.presupuesto.mensaje}</p>}
      <p className="rumbo-market-note">{d || "Demanda laboral: por confirmar"}</p>
    </div>
  );
}

function Lista({ titulo, items }: { titulo: string; items: string[] }) {
  if (!items.length) return null;
  return <><h3 className="mt-3 text-lg font-extrabold">{titulo}</h3><ul className="mt-1 list-disc space-y-1 pl-5">{items.map((t) => <li key={t}>{t}</li>)}</ul></>;
}

/** Pestaña “¿Es para mí?”: la explicación completa del modelo. */
export function IaExplica({ r }: { r: IaRec }) {
  const ra = r.ruta_alterna;
  return (
    <>
      <Card className="career-info-card">
        <h2 className="text-xl font-extrabold">Por qué podría encajarte</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          {(r.por_que_te_encaja ?? []).map((p, i) => <li key={i}><b>{p.rasgo}</b>{p.evidencia && <span className="block text-ink2">Tú dijiste: «{p.evidencia}»</span>}</li>)}
        </ul>
        <div className="mt-3 grid gap-2">{arr(r.ten_en_cuenta).map((t) => <Note key={t} tone="magenta">{t}</Note>)}</div>
        {r.responde_a_tu_preocupacion && <><h3 className="mt-3 text-lg font-extrabold">Sobre lo que te preocupa</h3><p className="mt-1">{r.responde_a_tu_preocupacion}</p></>}
        <Lista titulo="Cómo explorarla" items={arr(r.como_explorarla)} />
      </Card>
      {ra?.nombre && (
        <Card className="career-info-card">
          <h2 className="text-xl font-extrabold">Otra ruta hacia lo mismo</h2>
          <p className="mt-1"><b>{ra.nombre}</b>{ra.tipo ? ` · ${ra.tipo}` : ""}{ra.duracion_anios ? ` · ${ra.duracion_anios} años` : ""}</p>
          {ra.pension_min != null && <p className="text-sm text-ink2">Pensión referencial {soles(ra.pension_min)}–{soles(ra.pension_max)} al mes.</p>}
          {ra.presupuesto_mensaje && <p className="mt-1 text-sm">{ra.presupuesto_mensaje}</p>}
        </Card>
      )}
      {r.resumen_familia && <Card className="career-info-card"><h2 className="text-xl font-extrabold">Para conversar en familia</h2><p className="mt-1">{r.resumen_familia}</p></Card>}
    </>
  );
}

const ing = (x?: { promedio: number; p10: number; p90: number } | null) => (x ? `${soles(x.promedio)} al mes (la mayoría entre ${soles(x.p10)} y ${soles(x.p90)})` : null);

/** Pestaña “¿Vale la pena?”: pensión, ingresos y demanda con su fuente. */
export function IaMercado({ r, res }: { r: IaRec; res: IaResultado | null }) {
  const m: IaMercado = r.mercado ?? {};
  return (
    <>
      <Card className="career-info-card">
        <h2 className="text-xl font-extrabold">Lo que cuesta</h2>
        {r.pension && <p className="mt-1">Pensión referencial: <b>{soles(r.pension.min)}–{soles(r.pension.max)}</b> al mes.</p>}
        {r.presupuesto?.mensaje && <p className="mt-1 text-sm">{r.presupuesto.mensaje}</p>}
      </Card>
      <Card className="career-info-card">
        <h2 className="text-xl font-extrabold">Datos del mercado laboral (referenciales)</h2>
        {ing(m.ingreso_primer_anio) && <p className="mt-2">Ingreso en el primer año: <b>{ing(m.ingreso_primer_anio)}</b></p>}
        {ing(m.ingreso_egresados_2018_2022) && <p className="mt-1">Egresados 2018–2022: <b>{ing(m.ingreso_egresados_2018_2022)}</b></p>}
        {!m.ingreso_primer_anio && !m.ingreso_egresados_2018_2022 && <p className="mt-2 text-ink2">No hay una cifra de ingreso propia para esta carrera en las fuentes que usamos.</p>}
        {m.demanda_texto && <p className="mt-2">{m.demanda_texto}</p>}
        {m.nota && <div className="mt-3"><Note tone="sol">{m.nota}</Note></div>}
        {m.calidad_dato === "aproximado" && <div className="mt-3"><Note tone="sol">Dato aproximado: viene de un grupo de carreras parecidas. Tómalo como pista.</Note></div>}
        <FuentesAlcance res={res} />
      </Card>
      <Note tone="lago">Son promedios del empleo formal de egresados recientes, no lo que ganarás tú. Elige también por lo que disfrutas.</Note>
    </>
  );
}

const NIVEL_TONO: Record<string, "lago" | "sol" | "ink"> = { alto: "lago", medio: "sol", exploratorio: "ink" };
export const tonoNivel = (n?: string) => NIVEL_TONO[n ?? ""] ?? "ink";

/** Explica los colores de cada rumbo: qué significa el nivel de encaje y el color del costo. */
export function LeyendaEncaje() {
  const fila = (tono: "lago" | "sol" | "ink" | "magenta", titulo: string, texto: string) => (
    <li className="grid gap-1"><span><Tag tone={tono}>{titulo}</Tag></span><span className="text-sm">{texto}</span></li>
  );
  return (
    <details className="mb-4 rounded-2xl border-2 border-line bg-white p-3">
      <summary className="cursor-pointer text-base font-extrabold">¿Qué significan los colores y el orden? <span className="font-normal text-ink2">Toca para ver</span></summary>
      <p className="mt-2 text-sm text-ink2">Los rumbos van ordenados del que más encaja con lo que me contaste al que menos. El color de la etiqueta indica cuánto encaja.</p>
      <ul className="mt-2 grid list-none gap-2 pl-0">
        {fila("lago", NIVEL_TEXTO.alto!, "Coincide con varias cosas que dijiste: tus gustos y lo que buscas.")}
        {fila("sol", NIVEL_TEXTO.medio!, "Coincide con algunas cosas, pero no con todas. Vale la pena compararla.")}
        {fila("ink", NIVEL_TEXTO.exploratorio!, "Coincide en parte. Es una pista para explorar, no una conclusión.")}
      </ul>
      <p className="mt-3 text-sm font-bold">Color de la pensión</p>
      <ul className="mt-1 grid list-none gap-2 pl-0">
        {fila("lago", "Pensión", "Cabe en tu presupuesto en cualquier institución.")}
        {fila("sol", "Pensión", "Cabe solo en una institución pública o más económica.")}
        {fila("magenta", "Pensión", "Queda fuera de tu presupuesto sin una beca o apoyo.")}
        {fila("ink", "Pensión", "No hay dato suficiente.")}
      </ul>
    </details>
  );
}

/** Avisos y fuentes, plegados para no cargar la pantalla. */
export function FuentesAlcance({ res }: { res: IaResultado | null }) {
  return (
    <details className="mt-3 rounded-2xl border-2 border-line bg-white p-3">
      <summary className="cursor-pointer text-sm font-extrabold">Fuentes y alcance</summary>
      <FuentesContenido res={res} />
    </details>
  );
}

export function FuentesContenido({ res }: { res: IaResultado | null }) {
  return (
      <div className="mt-2 grid gap-2 text-sm text-ink2">
        {res?.aviso && <p>{res.aviso}</p>}
        {!res && <p>Esta orientación es un punto de partida para explorar, no una decisión. Los ingresos corresponden al empleo formal y no son una promesa de lo que ganarás.</p>}
        {res?.fuentes && <p>Fuentes: {Object.values(res.fuentes).join(" · ")}.</p>}
        {!res && <p>Fuentes: Minedu y Pronabec, «Ingresos laborales esperados de egresados de la educación superior en el sector formal por familia de carrera» (publicado en diciembre de 2024; datos de 2023). Los datos pueden corresponder a grupos de carreras. El gris indica que no hay información suficiente; no significa baja demanda.</p>}
        <p>Rumbo orienta, no decide: la decisión es tuya y de tu familia. Las cifras de pensión, ingresos y demanda son referenciales.</p>
      </div>
  );
}
