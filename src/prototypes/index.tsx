import { Suspense } from "react"
import { Link, Navigate, Route, Routes } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PrototypeShell } from "./PrototypeShell"
import { prototypes } from "./registry"

function PrototypesIndex() {
  return (
    <PrototypeShell>
      <main className="mx-auto max-w-[1100px] px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold">Prototipos</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Ideas en exploración para creditohipotecar.io. Pueden cambiar o desaparecer: úsalas para probar y
          opinar, no para tomar decisiones.
        </p>
        {prototypes.length === 0 && <p className="mt-8 text-muted-foreground">Todavía no hay prototipos publicados.</p>}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {prototypes.map((p) => (
            <Link key={p.slug} to={p.slug} className="group rounded-xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand">
              <Card className="h-full rounded-xl transition-colors group-hover:border-muted-foreground/40">
                <CardHeader>
                  <div className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">{p.status}</div>
                  <CardTitle className="font-display text-xl">{p.title}</CardTitle>
                  <CardDescription>{p.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Actualizado {p.updatedAt}</span>
                  <ArrowRight className="size-4 text-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </PrototypeShell>
  )
}

/** Sección /prototipos: índice + una ruta por prototipo, cargadas bajo demanda. */
export default function Prototypes() {
  return (
    <Routes>
      <Route index element={<PrototypesIndex />} />
      {prototypes.map((p) => (
        <Route
          key={p.slug}
          path={p.slug}
          element={
            <Suspense fallback={null}>
              <p.component />
            </Suspense>
          }
        />
      ))}
      <Route path="*" element={<Navigate to="/prototipos" replace />} />
    </Routes>
  )
}
