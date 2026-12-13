import type { ReactNode } from "react"
import { Card } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ViewId } from "./lib/colors"
import { CURRENT_LABEL, FIRST_YEAR, LAST_FULL_YEAR } from "./lib/metrics"
import type { Settings } from "./PlusvaliaMap"

interface Props {
  settings: Settings
  onChange: (patch: Partial<Settings>) => void
}

const SCENARIO_PERCENTILE = { pesimista: 25, central: 50, optimista: 75 }

function Segmented<T extends string>(props: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label={props.label}
      value={props.value}
      onValueChange={(value) => value && props.onChange(value as T)}
    >
      {props.options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          className="h-8 flex-1 px-2 text-xs data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

function Field({ label, value, children }: { label: string; value?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{label}</div>
        {value && <div className="text-sm font-semibold tabular-nums">{value}</div>}
      </div>
      {children}
    </div>
  )
}

export function Controls({ settings: s, onChange }: Props) {
  const currencyName = s.currency === "PEN" ? "soles" : "dólares"
  const years = `${s.horizon} ${s.horizon === 1 ? "año" : "años"}`
  const copy = {
    precio: {
      title: "¿Cuánto cuesta un depa en Lima hoy?",
      body: `Mediana de precios de oferta por m², promedio de los últimos 4 trimestres (${CURRENT_LABEL}).`,
    },
    pasado: {
      title: `Si hubieras comprado en ${s.year}, ¿cuánto habrías ganado?`,
      body: `Plusvalía acumulada del m² desde ${s.year} hasta hoy, en ${currencyName} corrientes. No incluye alquiler, gastos ni tu hipoteca.`,
    },
    futuro: {
      title: `Si compras hoy, ¿cuánto podrías ganar en ${years}?`,
      body: `Escenario ${s.scenario}: percentil ${SCENARIO_PERCENTILE[s.scenario]} de lo que subió cada distrito en periodos pasados de ${years}. Es una hipótesis, no una predicción.`,
    },
  }[s.view]

  return (
    <Card className="space-y-5 rounded-2xl p-5">
      <div>
        <h1 className="font-display text-xl font-extrabold leading-tight text-balance">{copy.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy.body}</p>
      </div>

      <Tabs value={s.view} onValueChange={(view) => onChange({ view: view as ViewId })}>
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="precio" className="px-1 text-xs">Precio hoy</TabsTrigger>
          <TabsTrigger value="pasado" className="px-1 text-xs">Si compré en…</TabsTrigger>
          <TabsTrigger value="futuro" className="px-1 text-xs">Si compro hoy</TabsTrigger>
        </TabsList>
      </Tabs>

      {s.view === "precio" && (
        <Field label="Mostrar">
          <Segmented
            label="Mostrar"
            value={s.priceMode}
            onChange={(priceMode) => onChange({ priceMode })}
            options={[
              { value: "m2", label: "Precio por m²" },
              { value: "depa", label: `Depa de ${s.area} m²` },
            ]}
          />
        </Field>
      )}

      {s.view === "pasado" && (
        <Field label="Año de compra" value={s.year}>
          <Slider
            aria-label="Año de compra"
            min={FIRST_YEAR}
            max={LAST_FULL_YEAR}
            step={1}
            value={[s.year]}
            onValueChange={([year]) => onChange({ year })}
          />
          <div className="flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{FIRST_YEAR}</span>
            <span>{LAST_FULL_YEAR}</span>
          </div>
          {s.year < 2013 && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {s.year < 2007
                ? "Antes de 2007 el BCRP solo publica un agregado de 5 distritos. Para ellos mostramos una estimación (≈); el resto no tiene datos."
                : "Barranco y Surquillo tienen datos desde 2013."}
            </p>
          )}
        </Field>
      )}

      {s.view === "futuro" && (
        <>
          <Field label="Horizonte">
            <Segmented
              label="Horizonte"
              value={String(s.horizon)}
              onChange={(horizon) => onChange({ horizon: Number(horizon) })}
              options={[1, 3, 5, 10].map((h) => ({ value: String(h), label: `${h} ${h === 1 ? "año" : "años"}` }))}
            />
          </Field>
          <Field label="Escenario">
            <Segmented
              label="Escenario"
              value={s.scenario}
              onChange={(scenario) => onChange({ scenario })}
              options={[
                { value: "pesimista", label: "Pesimista" },
                { value: "central", label: "Central" },
                { value: "optimista", label: "Optimista" },
              ]}
            />
          </Field>
        </>
      )}

      <div className="space-y-4 border-t pt-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Moneda">
            <Segmented
              label="Moneda"
              value={s.currency}
              onChange={(currency) => onChange({ currency })}
              options={[
                { value: "PEN", label: "S/" },
                { value: "USD", label: "US$" },
              ]}
            />
          </Field>
          <Field label="Sector BCRP">
            <Segmented
              label="Sector BCRP"
              value={s.segment}
              onChange={(segment) => onChange({ segment })}
              options={[
                { value: "todos", label: "Todos" },
                { value: "alto", label: "Alto" },
                { value: "medio", label: "Medio" },
              ]}
            />
          </Field>
        </div>
        <Field label="Tamaño del depa" value={`${s.area} m²`}>
          <Slider
            aria-label="Tamaño del depa en metros cuadrados"
            min={30}
            max={200}
            step={5}
            value={[s.area]}
            onValueChange={([area]) => onChange({ area })}
          />
        </Field>
      </div>
    </Card>
  )
}
