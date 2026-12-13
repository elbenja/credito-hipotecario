import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Logo } from "@/components/ui/logo"
import { useTheme } from "@/components/theme-provider"
import "./prototypes.css"

/** Tema efectivo ("system" resuelto), para lo que no puede leer variables CSS (p. ej. WebGL). */
export function useThemeMode(): "dark" | "light" {
  const { theme } = useTheme()
  if (theme !== "system") return theme
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

interface Props {
  /** Nombre del prototipo; sin título se muestra solo la sección. */
  title?: string
  actions?: ReactNode
  children: ReactNode
}

/** Marco común de todos los prototipos: barra superior, tipografía y tema de la marca. */
export function PrototypeShell({ title, actions, children }: Props) {
  const { setTheme } = useTheme()
  const mode = useThemeMode()

  return (
    <div className="proto-root min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background/85 px-4 text-sm backdrop-blur-md">
        <Link to="/prototipos" className="flex items-center gap-2">
          <Logo className="h-5 w-5" />
          <span className="font-display hidden font-semibold sm:inline">creditohipotecar.io</span>
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link to="/prototipos" className="text-muted-foreground transition-colors hover:text-foreground">
          Prototipos
        </Link>
        {title && (
          <>
            <span className="text-muted-foreground">/</span>
            <span className="min-w-0 truncate font-medium">{title}</span>
          </>
        )}
        <span className="hidden rounded-full bg-brand/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-brand sm:inline">
          Prototipo
        </span>
        <div className="ml-auto flex items-center gap-1">
          {actions}
          <Button
            variant="ghost"
            size="icon"
            aria-label={mode === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            onClick={() => setTheme(mode === "dark" ? "light" : "dark")}
          >
            {mode === "dark" ? <Sun /> : <Moon />}
          </Button>
        </div>
      </header>
      {children}
    </div>
  )
}
