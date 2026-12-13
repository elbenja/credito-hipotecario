import { useMemo, useRef, useState, useSyncExternalStore } from "react"
import { Box, BookOpen, LocateFixed, Map as MapIcon, RotateCcw, RotateCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PrototypeShell, useThemeMode } from "../PrototypeShell"
import { Controls } from "./Controls"
import { DistrictPanel } from "./DistrictPanel"
import { Scene3D, type SceneHandle, type SceneItem } from "./Scene3D"
import { SourcesSheet } from "./SourcesSheet"
import { rampColor, rampGradient, type ViewId } from "./lib/colors"
import {
  currentPrice,
  districts,
  formatMoney,
  formatPercent,
  futureGain,
  pastGain,
  type Currency,
  type District,
  type Scenario,
  type Segment,
} from "./lib/metrics"

export interface Settings {
  view: ViewId
  currency: Currency
  /** Año de compra para "Si compré en…". */
  year: number
  /** Horizonte en años para "Si compro hoy". */
  horizon: number
  scenario: Scenario
  /** Tamaño del depa de ejemplo, en m². */
  area: number
  priceMode: "m2" | "depa"
  segment: Segment | "todos"
}

export interface Row {
  district: District
  shortName: string
  /** Valor de la vista actual; null = sin datos. */
  value: number | null
  text: string
  color: string
  /** Largo de la barra, relativo al mayor valor de los 12 distritos. */
  share: number
  inFilter: boolean
}

/** A partir de xl los paneles flotan sobre el mapa (340 + 320 px más márgenes). */
const OVERLAY = window.matchMedia("(min-width: 1280px)")
const PANELS_WIDTH = 708
const useOverlayLayout = () =>
  useSyncExternalStore(
    (notify) => {
      OVERLAY.addEventListener("change", notify)
      return () => OVERLAY.removeEventListener("change", notify)
    },
    () => OVERLAY.matches
  )

const SHORT_NAMES: Record<string, string> = { surco: "Surco", magdalena: "Magdalena" }
/** La rampa arranca algo por encima de su tono más apagado para separarse del suelo del mapa. */
const RAMP_START = 0.2

function metric(d: District, s: Settings): { value: number | null; text: string } {
  if (s.view === "precio") {
    const price = currentPrice(d, s.currency) * (s.priceMode === "depa" ? s.area : 1)
    return { value: price, text: formatMoney(price, s.currency) }
  }
  if (s.view === "pasado") {
    const gain = pastGain(d, s.year, s.currency)
    if (!gain) return { value: null, text: "Sin datos" }
    return { value: gain.total, text: (gain.estimated ? "≈ " : "") + formatPercent(gain.total) }
  }
  const gain = futureGain(d, s.horizon, s.scenario, s.currency)
  return gain ? { value: gain.total, text: formatPercent(gain.total) } : { value: null, text: "Sin datos" }
}

export default function PlusvaliaMap() {
  const mode = useThemeMode()
  const overlay = useOverlayLayout()
  const sceneRef = useRef<SceneHandle>(null)
  const [settings, setSettings] = useState<Settings>({
    view: "pasado",
    currency: "PEN",
    year: 2010,
    horizon: 5,
    scenario: "central",
    area: 80,
    priceMode: "m2",
    segment: "todos",
  })
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [flat, setFlat] = useState(false)
  const [sourcesOpen, setSourcesOpen] = useState(false)

  const { rows, legend } = useMemo(() => {
    const { view, segment } = settings
    const metrics = districts.map((d) => ({ district: d, ...metric(d, settings) }))
    // La escala usa siempre los 12 distritos: filtrar no cambia el color ni la altura de los que quedan.
    const values = metrics.flatMap((m) => (m.value == null ? [] : [m.value]))
    const min = Math.min(...values)
    const max = Math.max(...values)
    const maxAbs = Math.max(Math.abs(min), Math.abs(max)) || 1
    // Altura: desde cero, para que las barras sean comparables. Color: reparte la rampa entre
    // la menor y la mayor ganancia para distinguir mejor los distritos; las pérdidas van aparte.
    const lowest = Math.max(0, min)
    const position = (v: number) =>
      v < 0
        ? -RAMP_START - (1 - RAMP_START) * (v / min)
        : RAMP_START + (1 - RAMP_START) * (max === lowest ? 1 : (v - lowest) / (max - lowest))

    const rows: Row[] = metrics.map((m) => ({
      ...m,
      shortName: SHORT_NAMES[m.district.id] ?? m.district.name,
      color: m.value == null ? "" : rampColor(view, mode, position(m.value)),
      share: m.value == null ? 0 : Math.abs(m.value) / maxAbs,
      inFilter: segment === "todos" || m.district.segment === segment,
    }))

    const format = (v: number) => (view === "precio" ? formatMoney(v, settings.currency) : formatPercent(v))
    return {
      rows,
      legend: {
        gradient: rampGradient(view, mode, position(min), position(max)),
        min: format(min),
        max: format(max),
      },
    }
  }, [settings, mode])

  const items = useMemo(
    () =>
      Object.fromEntries(
        rows.map((r): [string, SceneItem] => [
          r.district.id,
          { name: r.shortName, value: r.text, height: r.share, color: r.color, dimmed: r.value == null || !r.inFilter },
        ])
      ),
    [rows]
  )

  const legendTitle = {
    precio: settings.priceMode === "depa" ? `Precio de un depa de ${settings.area} m²` : "Precio por m²",
    pasado: `Plusvalía desde ${settings.year}`,
    futuro: `Plusvalía a ${settings.horizon} ${settings.horizon === 1 ? "año" : "años"} (hipótesis)`,
  }[settings.view]

  return (
    <PrototypeShell
      title="Mapa de plusvalía"
      actions={
        <Button variant="ghost" size="sm" aria-label="Fuentes y método" onClick={() => setSourcesOpen(true)}>
          <BookOpen />
          <span className="hidden sm:inline">Fuentes y método</span>
        </Button>
      }
    >
      <main className="xl:relative xl:h-[calc(100dvh-3.5rem)] xl:overflow-hidden">
        <div className="relative h-[56vh] xl:absolute xl:inset-0 xl:h-auto">
          <Scene3D
            ref={sceneRef}
            className="h-full w-full"
            items={items}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onHover={setHoveredId}
            onSelect={setSelectedId}
            flat={flat}
            mode={mode}
            coveredWidth={overlay ? PANELS_WIDTH : 0}
          />
        </div>

        <div className="flex flex-wrap items-end justify-center gap-2 p-3 pb-0 xl:pointer-events-none xl:absolute xl:inset-x-3 xl:bottom-3 xl:p-0 xl:[&>*]:pointer-events-auto">
          <div className="w-60 rounded-xl border bg-card p-3">
            <div className="text-xs font-medium">{legendTitle}</div>
            <div className="mt-2 h-2 rounded-full" style={{ background: legend.gradient }} />
            <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
              <span>{legend.min}</span>
              <span>{legend.max}</span>
            </div>
            <div className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
              {flat ? "El color indica el valor." : "La altura y el color indican el mismo valor."}
            </div>
          </div>

          <div className="flex gap-1 rounded-xl border bg-card p-1">
            <Button variant="ghost" size="sm" onClick={() => setFlat((f) => !f)}>
              {flat ? <Box /> : <MapIcon />}
              {flat ? "Ver en 3D" : "Ver en 2D"}
            </Button>
            <Button variant="ghost" size="icon" className="size-9" disabled={flat} aria-label="Girar a la izquierda" onClick={() => sceneRef.current?.rotate(-1)}>
              <RotateCcw />
            </Button>
            <Button variant="ghost" size="icon" className="size-9" disabled={flat} aria-label="Girar a la derecha" onClick={() => sceneRef.current?.rotate(1)}>
              <RotateCw />
            </Button>
            <Button variant="ghost" size="icon" className="size-9" aria-label="Volver a la vista inicial" onClick={() => sceneRef.current?.reset()}>
              <LocateFixed />
            </Button>
          </div>
        </div>

        <aside className="p-3 xl:absolute xl:left-4 xl:top-4 xl:max-h-[calc(100%-2rem)] xl:w-[340px] xl:overflow-y-auto xl:p-0">
          <Controls settings={settings} onChange={(patch) => setSettings((s) => ({ ...s, ...patch }))} />
        </aside>

        <aside className="p-3 pt-0 xl:absolute xl:right-4 xl:top-4 xl:max-h-[calc(100%-2rem)] xl:w-[320px] xl:overflow-y-auto xl:p-0">
          <DistrictPanel
            rows={rows}
            settings={settings}
            hoveredId={hoveredId}
            selectedId={selectedId}
            onHover={setHoveredId}
            onSelect={setSelectedId}
          />
        </aside>
      </main>

      <SourcesSheet open={sourcesOpen} onOpenChange={setSourcesOpen} />
    </PrototypeShell>
  )
}
