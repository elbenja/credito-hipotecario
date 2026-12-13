export type ViewId = "precio" | "pasado" | "futuro"
export type ThemeMode = "dark" | "light"

/**
 * Cada vista tiene su propia rampa, tomada de la paleta semántica de la marca:
 * precio = azul (magnitud), plusvalía histórica = verde (ganancia observada),
 * escenarios = ámbar (hipótesis). Las pérdidas siempre van al rojo, partiendo
 * de un neutro (slate).
 *
 * Los tres valores van de "poco" a "mucho". En modo oscuro lo alto es más claro;
 * en modo claro, más oscuro.
 */
const RAMPS: Record<ViewId, Record<ThemeMode, [string, string, string]>> = {
  precio: { dark: ["#1e3a8a", "#3b82f6", "#bfdbfe"], light: ["#bfdbfe", "#3b82f6", "#1e3a8a"] },
  pasado: { dark: ["#14532d", "#16a34a", "#86efac"], light: ["#bbf7d0", "#22c55e", "#14532d"] },
  futuro: { dark: ["#78350f", "#d97706", "#fde68a"], light: ["#fde68a", "#f59e0b", "#78350f"] },
}
const LOSS: Record<ThemeMode, [string, string]> = {
  dark: ["#475569", "#ef4444"],
  light: ["#cbd5e1", "#dc2626"],
}

const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const [pa, pb] = [parse(a), parse(b)]
  return "#" + pa.map((c, i) => Math.round(c + (pb[i] - c) * t).toString(16).padStart(2, "0")).join("")
}

/** Color para una posición `t` en [-1, 1] de la rampa (negativo = pérdida). */
export function rampColor(view: ViewId, mode: ThemeMode, t: number): string {
  if (t < 0) return mix(LOSS[mode][0], LOSS[mode][1], Math.min(1, -t))
  const [low, mid, high] = RAMPS[view][mode]
  const clamped = Math.min(1, t)
  return clamped < 0.5 ? mix(low, mid, clamped * 2) : mix(mid, high, clamped * 2 - 1)
}

/** Degradado CSS de la leyenda, de `from` a `to` (posiciones de la rampa). */
export function rampGradient(view: ViewId, mode: ThemeMode, from: number, to: number): string {
  const stops = Array.from({ length: 9 }, (_, i) => rampColor(view, mode, from + ((to - from) * i) / 8))
  return `linear-gradient(to right, ${stops.join(", ")})`
}
