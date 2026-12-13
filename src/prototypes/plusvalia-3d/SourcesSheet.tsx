import type { ReactNode } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { districts, meta } from "./lib/metrics"

const BCRP_SERIES = "https://estadisticas.bcrp.gob.pe/estadisticas/series/trimestrales/resultados"

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="font-display text-base font-semibold">{title}</h3>
      <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-2">
      {children}
    </a>
  )
}

export function SourcesSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="proto-root w-full space-y-6 overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="font-display text-xl font-extrabold">Fuentes y método</SheetTitle>
          <SheetDescription>
            De dónde sale cada número de este prototipo y qué tan lejos puedes llevarlo.
          </SheetDescription>
        </SheetHeader>

        <Section title="Precios por distrito">
          <p>
            <Ext href={meta.sourceUrl}>BCRPData — mercado inmobiliario</Ext>. Mediana trimestral del precio de oferta
            de departamentos, en US$ corrientes por m², para los 12 distritos que monitorea el BCRP. Datos
            descargados el {meta.retrievedAt}.
          </p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
            {districts.map((d) => (
              <li key={d.id} className="flex justify-between gap-2">
                <span className="truncate">{d.name}</span>
                <Ext href={`${BCRP_SERIES}/${d.code}/html`}>{d.code}</Ext>
              </li>
            ))}
          </ul>
          <p>
            Diez distritos tienen datos desde el cuarto trimestre de 2007; Barranco y Surquillo, desde 2013.
          </p>
        </Section>

        <Section title="Soles y dólares">
          <p>
            El BCRP publica las series distritales solo en dólares. Para pasarlas a soles usamos el tipo de cambio
            de cada trimestre que resulta de dividir sus propios agregados en soles y en dólares (series{" "}
            {meta.fxCodes.join(", ")}). Nunca aplicamos el tipo de cambio de hoy a precios del pasado.
          </p>
          <p>Todas las cifras son nominales: no descuentan la inflación.</p>
        </Section>

        <Section title="Precio de hoy y plusvalía histórica">
          <p>
            «Hoy» es el promedio de los últimos 4 trimestres publicados y el precio de compra es el promedio del año
            elegido. Promediamos porque la mediana de un solo trimestre se mueve mucho de un trimestre a otro.
          </p>
          <p>
            Plusvalía = precio de hoy ÷ precio de compra − 1. La tasa anual es el crecimiento anual compuesto entre
            ambos momentos.
          </p>
          <p>
            Antes de 2007 solo existe un agregado de 5 distritos (<Ext href={`${BCRP_SERIES}/${meta.agg5Code}/html`}>{meta.agg5Code}</Ext>,
            1998–2018). Para La Molina, Miraflores, San Borja, San Isidro y Surco estimamos el precio de esos años
            con la variación del agregado hasta 2008. Esos valores llevan el signo ≈ y no son datos observados del
            distrito.
          </p>
        </Section>

        <Section title="Si compro hoy: escenarios">
          <p>
            No existe un pronóstico público y validado por distrito. Los escenarios pesimista, central y optimista
            son los percentiles 25, 50 y 75 de lo que subió cada distrito, por año, en todos los periodos pasados de
            la misma duración que el horizonte elegido.
          </p>
          <p>
            Son hipótesis basadas en la historia, no predicciones ni intervalos de confianza. Para 10 años hay muy
            pocos periodos independientes y la historia incluye el auge de 2007–2013, que no tiene por qué repetirse.
          </p>
        </Section>

        <Section title="Límites de estos datos">
          <ul className="list-disc space-y-1 pl-4">
            <li>Son precios de oferta (avisos), no precios de cierre.</li>
            <li>Cubren 12 distritos; no representan a toda Lima.</li>
            <li>La plusvalía no incluye alquiler, impuestos, gastos de venta ni el efecto de tu hipoteca.</li>
            <li>Describen el distrito, no un departamento en particular.</li>
          </ul>
        </Section>

        <Section title="Mapa">
          <p>
            Límites distritales del IGN, vía{" "}
            <Ext href="https://github.com/joseluisq/peru-geojson-datasets">joseluisq/peru-geojson-datasets</Ext>{" "}
            (Apache-2.0 / MIT), versión simplificada.
          </p>
        </Section>
      </SheetContent>
    </Sheet>
  )
}
