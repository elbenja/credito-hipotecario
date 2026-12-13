// Regenera bcrp-precios.json desde la API pública de BCRPData.
// Uso: node src/prototypes/plusvalia-3d/data/fetch-bcrp.mjs
import { writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const API = "https://estadisticas.bcrp.gob.pe/estadisticas/series/api"

// Venta de departamentos por distrito (US$ corrientes por m2), medianas trimestrales.
const DISTRICTS = [
  { id: "barranco", name: "Barranco", segment: "alto", code: "PD37957PQ" },
  { id: "la-molina", name: "La Molina", segment: "alto", code: "PD17459PQ" },
  { id: "miraflores", name: "Miraflores", segment: "alto", code: "PD17460PQ" },
  { id: "san-borja", name: "San Borja", segment: "alto", code: "PD17461PQ" },
  { id: "san-isidro", name: "San Isidro", segment: "alto", code: "PD17462PQ" },
  { id: "surco", name: "Santiago de Surco", segment: "alto", code: "PD17463PQ" },
  { id: "jesus-maria", name: "Jesús María", segment: "medio", code: "PD17464PQ" },
  { id: "lince", name: "Lince", segment: "medio", code: "PD17465PQ" },
  { id: "magdalena", name: "Magdalena del Mar", segment: "medio", code: "PD17466PQ" },
  { id: "pueblo-libre", name: "Pueblo Libre", segment: "medio", code: "PD17467PQ" },
  { id: "san-miguel", name: "San Miguel", segment: "medio", code: "PD17468PQ" },
  { id: "surquillo", name: "Surquillo", segment: "medio", code: "PD37958PQ" },
]

// Agregados: sirven para el tipo de cambio implícito (S/ corrientes ÷ US$ corrientes)
// y para estimar años sin serie distrital (agregado de 5 distritos, 1998–2018).
const AGG5_USD = "PD04743PQ"
const AGG5_PEN = "PD04745PQ"
const AGG12_USD = "PD37944PQ"
const AGG12_PEN = "PD37946PQ"

async function series(code) {
  const res = await fetch(`${API}/${code}/json/1998-1/${new Date().getFullYear()}-4`)
  if (!res.ok) throw new Error(`${code}: HTTP ${res.status}`)
  // La API a veces añade un aviso HTML del servidor después del JSON; se descarta.
  const json = JSON.parse((await res.text()).split("<br")[0])
  const out = {}
  for (const p of json.periods) {
    const value = Number(p.values[0])
    // "T3.00" -> "2000-T3"; descarta vacíos y ceros (Surquillo trae un 0 espurio en T3.00)
    const [, q, yy] = p.name.match(/^T(\d)\.(\d\d)$/)
    const year = Number(yy) >= 90 ? 1900 + Number(yy) : 2000 + Number(yy)
    if (Number.isFinite(value) && value > 0) out[`${year}-T${q}`] = value
  }
  return { title: json.config.series[0].name, values: out }
}

const round = (n, d) => Number(n.toFixed(d))
const agg5Usd = await series(AGG5_USD)
const agg5Pen = await series(AGG5_PEN)
const agg12Usd = await series(AGG12_USD)
const agg12Pen = await series(AGG12_PEN)

// Tipo de cambio implícito del BCRP por trimestre (S/ por US$).
const fx = {}
for (const [usd, pen] of [[agg5Usd, agg5Pen], [agg12Usd, agg12Pen]]) {
  for (const q of Object.keys(usd.values)) {
    if (pen.values[q]) fx[q] = round(pen.values[q] / usd.values[q], 4)
  }
}

const quarters = Object.keys(fx).sort()
const toArray = (values, digits) => quarters.map((q) => (values[q] ? round(values[q], digits) : null))

const districts = []
for (const d of DISTRICTS) {
  const s = await series(d.code)
  districts.push({ ...d, title: s.title, usdM2: toArray(s.values, 1) })
}

const data = {
  source: "BCRPData — Banco Central de Reserva del Perú",
  sourceUrl: "https://estadisticas.bcrp.gob.pe/estadisticas/series/trimestrales/mercado-inmobiliario",
  retrievedAt: new Date().toISOString().slice(0, 10),
  unit: "US$ corrientes por m² (mediana de precios de oferta de departamentos)",
  quarters,
  fx: { codes: [AGG5_PEN, AGG5_USD, AGG12_PEN, AGG12_USD], penPerUsd: quarters.map((q) => fx[q]) },
  agg5: { code: AGG5_USD, title: agg5Usd.title, usdM2: toArray(agg5Usd.values, 1) },
  agg12: { code: AGG12_USD, title: agg12Usd.title, usdM2: toArray(agg12Usd.values, 1) },
  districts,
}

const file = fileURLToPath(new URL("./bcrp-precios.json", import.meta.url))
writeFileSync(file, JSON.stringify(data) + "\n")
console.log(`${file}: ${quarters[0]} → ${quarters.at(-1)}, ${districts.length} distritos`)
