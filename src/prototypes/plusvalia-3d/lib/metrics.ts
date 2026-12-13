import raw from "../data/bcrp-precios.json"

export type Currency = "PEN" | "USD"
export type Segment = "alto" | "medio"
export type Scenario = "pesimista" | "central" | "optimista"

export interface District {
  id: string
  name: string
  segment: Segment
  code: string
  usdM2: (number | null)[]
}

type Series = (number | null)[]
/** Promedio de un grupo de trimestres: valor y momento medio (en años decimales). */
interface Point {
  value: number
  t: number
}

const quarters: string[] = raw.quarters
const fx: number[] = raw.fx.penPerUsd
const agg5: Series = raw.agg5.usdM2

export const districts = raw.districts as District[]
export const meta = {
  source: raw.source as string,
  sourceUrl: raw.sourceUrl as string,
  retrievedAt: raw.retrievedAt as string,
  fxCodes: raw.fx.codes as string[],
  agg5Code: raw.agg5.code as string,
}

/** Distritos del agregado histórico de 5 distritos (1998–2018). */
const AGG5_IDS = ["la-molina", "miraflores", "san-borja", "san-isidro", "surco"]
/** Primer año completo con serie distrital; ancla del empalme con el agregado. */
const LINK_YEAR = 2008

const yearOf = (i: number) => Number(quarters[i].slice(0, 4))
const timeOf = (i: number) => yearOf(i) + (Number(quarters[i].slice(-1)) - 0.5) / 4
const indexesOfYear = (year: number) => quarters.flatMap((_, i) => (yearOf(i) === year ? [i] : []))
const LAST4 = quarters.map((_, i) => i).slice(-4)

export const FIRST_YEAR = yearOf(0)
/** Último año calendario con sus 4 trimestres publicados. */
export const LAST_FULL_YEAR = yearOf(quarters.length - 1) - (quarters.at(-1)!.endsWith("T4") ? 0 : 1)
const label = (q: string) => `${q.slice(-2)} ${q.slice(0, 4)}`
export const CURRENT_LABEL = `${label(quarters[LAST4[0]])} – ${label(quarters.at(-1)!)}`

function average(series: Series, indexes: number[], currency: Currency): Point | null {
  const used = indexes.filter((i) => series[i] != null)
  if (!used.length) return null
  const price = (i: number) => series[i]! * (currency === "PEN" ? fx[i] : 1)
  return {
    value: used.reduce((sum, i) => sum + price(i), 0) / used.length,
    t: used.reduce((sum, i) => sum + timeOf(i), 0) / used.length,
  }
}

/** Precio actual por m²: promedio de los últimos 4 trimestres publicados. */
export function currentPrice(d: District, currency: Currency): number {
  return average(d.usdM2, LAST4, currency)!.value
}

export interface PastGain {
  buyPrice: number
  nowPrice: number
  total: number
  cagr: number
  years: number
  /** true si el precio de compra se estimó con el agregado de 5 distritos. */
  estimated: boolean
}

/** Plusvalía del m² entre el promedio del año de compra y el precio actual. */
export function pastGain(d: District, year: number, currency: Currency): PastGain | null {
  const now = average(d.usdM2, LAST4, currency)!
  let buy = average(d.usdM2, indexesOfYear(year), currency)
  let estimated = false

  if (!buy && AGG5_IDS.includes(d.id)) {
    const aggBuy = average(agg5, indexesOfYear(year), currency)
    const aggLink = average(agg5, indexesOfYear(LINK_YEAR), currency)
    const ownLink = average(d.usdM2, indexesOfYear(LINK_YEAR), currency)
    if (aggBuy && aggLink && ownLink) {
      buy = { value: (ownLink.value * aggBuy.value) / aggLink.value, t: aggBuy.t }
      estimated = true
    }
  }
  if (!buy) return null

  const years = now.t - buy.t
  const ratio = now.value / buy.value
  return {
    buyPrice: buy.value,
    nowPrice: now.value,
    total: ratio - 1,
    cagr: Math.pow(ratio, 1 / years) - 1,
    years,
    estimated,
  }
}

function percentile(sorted: number[], p: number): number {
  const pos = (sorted.length - 1) * p
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

const SCENARIO_PERCENTILE: Record<Scenario, number> = { pesimista: 0.25, central: 0.5, optimista: 0.75 }

export interface FutureGain {
  rate: number
  total: number
  /** Ventanas históricas (solapadas) de `horizon` años usadas para el percentil. */
  windows: number
  fromYear: number
  toYear: number
  lowEvidence: boolean
}

/**
 * Escenario de plusvalía a `horizon` años: percentil 25/50/75 del crecimiento
 * anualizado histórico del distrito en ventanas de la misma duración.
 * Es una hipótesis basada en el pasado, no una predicción.
 */
export function futureGain(
  d: District,
  horizon: number,
  scenario: Scenario,
  currency: Currency
): FutureGain | null {
  const byYear = new Map<number, number>()
  for (let year = FIRST_YEAR; year <= LAST_FULL_YEAR; year++) {
    const indexes = indexesOfYear(year)
    if (indexes.every((i) => d.usdM2[i] != null)) byYear.set(year, average(d.usdM2, indexes, currency)!.value)
  }
  const years = [...byYear.keys()]
  const rates = years
    .filter((y) => byYear.has(y + horizon))
    .map((y) => Math.pow(byYear.get(y + horizon)! / byYear.get(y)!, 1 / horizon) - 1)
    .sort((a, b) => a - b)
  if (!rates.length) return null

  const rate = percentile(rates, SCENARIO_PERCENTILE[scenario])
  const fromYear = Math.min(...years)
  const toYear = Math.max(...years)
  return {
    rate,
    total: Math.pow(1 + rate, horizon) - 1,
    windows: rates.length,
    fromYear,
    toYear,
    // Menos de 3 ventanas independientes (no solapadas) en la historia disponible.
    lowEvidence: (toYear - fromYear) / horizon < 3,
  }
}

/** Serie trimestral del precio por m² para el gráfico de detalle. */
export function history(d: District, currency: Currency): { t: number; label: string; price: number }[] {
  return quarters.flatMap((q, i) =>
    d.usdM2[i] == null
      ? []
      : [{ t: timeOf(i), label: label(q), price: d.usdM2[i]! * (currency === "PEN" ? fx[i] : 1) }]
  )
}

export function formatMoney(value: number, currency: Currency): string {
  const digits = Math.round(value).toLocaleString("en-US")
  return currency === "PEN" ? `S/ ${digits}` : `$${digits}`
}

export function formatPercent(value: number, decimals = 0): string {
  const pct = (value * 100).toFixed(decimals)
  return `${value > 0 ? "+" : ""}${pct}%`
}
