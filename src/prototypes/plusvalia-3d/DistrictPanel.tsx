import { X } from "lucide-react"
import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/utils/utils"
import {
  currentPrice,
  formatMoney,
  formatPercent,
  futureGain,
  history,
  pastGain,
  type District,
} from "./lib/metrics"
import type { Row, Settings } from "./PlusvaliaMap"

interface Props {
  rows: Row[]
  settings: Settings
  hoveredId: string | null
  selectedId: string | null
  onHover: (id: string | null) => void
  onSelect: (id: string | null) => void
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-muted/60 p-3">
      <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{label}</div>
      <div className="font-display mt-1 text-lg font-extrabold tabular-nums">{value}</div>
      {hint && <div className="text-xs tabular-nums text-muted-foreground">{hint}</div>}
    </div>
  )
}

function Detail({ district: d, settings: s, onClose }: { district: District; settings: Settings; onClose: () => void }) {
  const money = (perM2: number) => formatMoney(perM2 * s.area, s.currency)
  const now = currentPrice(d, s.currency)
  const past = s.view === "pasado" ? pastGain(d, s.year, s.currency) : null
  const future = s.view === "futuro" ? futureGain(d, s.horizon, s.scenario, s.currency) : null
  const series = history(d, s.currency)
  const years = `${s.horizon} ${s.horizon === 1 ? "año" : "años"}`

  return (
    <div className="space-y-3 border-b p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-extrabold leading-tight">{d.name}</h2>
          <Badge variant="secondary" className="mt-1 font-medium">
            Sector {d.segment}
          </Badge>
        </div>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Cerrar detalle" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Stat label="Precio m² hoy" value={formatMoney(now, s.currency)} />
        <Stat label={`Depa de ${s.area} m²`} value={money(now)} hint="hoy" />
        {past && (
          <>
            <Stat label={`Valía en ${s.year}`} value={(past.estimated ? "≈ " : "") + money(past.buyPrice)} />
            <Stat
              label="Plusvalía"
              value={formatPercent(past.total)}
              hint={`${formatMoney((past.nowPrice - past.buyPrice) * s.area, s.currency)} · ${formatPercent(past.cagr, 1)} anual`}
            />
          </>
        )}
        {future && (
          <>
            <Stat label={`Valdría en ${years}`} value={money(now * (1 + future.total))} hint={`escenario ${s.scenario}`} />
            <Stat
              label="Plusvalía"
              value={formatPercent(future.total)}
              hint={`${formatMoney(now * future.total * s.area, s.currency)} · ${formatPercent(future.rate, 1)} anual`}
            />
          </>
        )}
      </div>

      {s.view === "pasado" && !past && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          El BCRP no publica datos de {d.name} para {s.year}. La serie empieza en {series[0].label}.
        </p>
      )}
      {past?.estimated && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          ≈ Estimado: antes de 2007 no hay serie de {d.name}. Usamos la variación del agregado de 5 distritos del
          BCRP (La Molina, Miraflores, San Borja, San Isidro y Surco) hasta 2008.
        </p>
      )}
      {future && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Basado en {future.windows} periodos de {years} entre {future.fromYear} y {future.toYear}.
          {future.lowEvidence && " Poca evidencia: son muy pocos periodos independientes para este horizonte."}
        </p>
      )}

      <div>
        <div className="mb-1 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          Precio por m² · trimestral
        </div>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <XAxis
                dataKey="t"
                type="number"
                domain={["dataMin", "dataMax"]}
                ticks={[2010, 2015, 2020, 2025].filter((y) => y > series[0].t)}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                width={44}
                tickCount={4}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v: number) => v.toLocaleString("en-US")}
              />
              <Tooltip
                cursor={{ stroke: "hsl(var(--border))" }}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-md border bg-popover px-2 py-1 text-xs">
                      <div className="text-muted-foreground">{payload[0].payload.label}</div>
                      <div className="font-semibold tabular-nums">
                        {formatMoney(payload[0].payload.price, s.currency)} / m²
                      </div>
                    </div>
                  ) : null
                }
              />
              {past && !past.estimated && (
                <ReferenceLine
                  x={s.year + 0.5}
                  stroke="hsl(var(--brand))"
                  strokeDasharray="3 3"
                  label={{ value: s.year, position: "insideTopRight", fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
              )}
              <Line dataKey="price" type="monotone" stroke="hsl(var(--foreground))" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <a
        className="inline-block text-xs text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
        href={`https://estadisticas.bcrp.gob.pe/estadisticas/series/trimestrales/resultados/${d.code}/html`}
        target="_blank"
        rel="noreferrer"
      >
        Ver la serie {d.code} en BCRPData
      </a>
    </div>
  )
}

/** Panel derecho: detalle del distrito seleccionado y lista ordenada (equivalente accesible del mapa). */
export function DistrictPanel({ rows, settings, hoveredId, selectedId, onHover, onSelect }: Props) {
  const selected = rows.find((r) => r.district.id === selectedId)
  const visible = rows
    .filter((r) => r.inFilter)
    .sort((a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity))

  return (
    <Card className="overflow-hidden rounded-2xl">
      {selected && <Detail district={selected.district} settings={settings} onClose={() => onSelect(null)} />}

      <div className="p-2">
        <div className="px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          {visible.length} distritos · de mayor a menor
        </div>
        <ul onMouseLeave={() => onHover(null)}>
          {visible.map((r) => {
            const id = r.district.id
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === selectedId}
                  onMouseEnter={() => onHover(id)}
                  onFocus={() => onHover(id)}
                  onClick={() => onSelect(id === selectedId ? null : id)}
                  className={cn(
                    "w-full rounded-lg border-2 border-transparent px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand",
                    id === hoveredId && "bg-muted",
                    id === selectedId && "border-brand"
                  )}
                >
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate">{r.district.name}</span>
                    <span className={cn("font-semibold tabular-nums", r.value == null && "font-normal text-muted-foreground")}>
                      {r.text}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${r.share * 100}%`, background: r.color }}
                    />
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}
