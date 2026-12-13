import { lazy, type ComponentType, type LazyExoticComponent } from "react"

export interface Prototype {
  slug: string
  title: string
  description: string
  status: "En exploración" | "Listo para validar" | "Archivado"
  updatedAt: string
  /** Borrador: solo existe fuera de producción (`npm run dev` o `npm run build:dev`). */
  draft?: boolean
  component: LazyExoticComponent<ComponentType>
}

/** Cada prototipo vive en su carpeta y se registra aquí. Ver README.md. */
const all: Prototype[] = [
  {
    slug: "plusvalia-3d",
    title: "Mapa de plusvalía",
    description:
      "Mapa 3D de los 12 distritos de Lima que monitorea el BCRP: precio por m², cuánto habrías ganado si comprabas en el pasado y escenarios si compras hoy.",
    status: "En exploración",
    updatedAt: "2026-12-13",
    draft: true,
    component: lazy(() => import("./plusvalia-3d/PlusvaliaMap")),
  },
]

const showDrafts = import.meta.env.MODE !== "production"

export const prototypes = all.filter((p) => showDrafts || !p.draft)
