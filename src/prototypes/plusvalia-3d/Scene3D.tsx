import { forwardRef, useEffect, useImperativeHandle, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { cn } from "@/utils/utils"
import geo from "./data/lima-distritos.json"
import type { ThemeMode } from "./lib/colors"

export interface SceneItem {
  name: string
  /** Texto del valor que se muestra sobre la barra. */
  value: string
  /** Altura normalizada de la barra en [0, 1]; 0 = sin barra. */
  height: number
  color: string
  /** Fuera del filtro o sin datos: se muestra atenuado. */
  dimmed: boolean
}

export interface SceneHandle {
  rotate: (direction: 1 | -1) => void
  reset: () => void
}

interface Props {
  items: Record<string, SceneItem>
  hoveredId: string | null
  selectedId: string | null
  onHover: (id: string | null) => void
  onSelect: (id: string | null) => void
  /** Vista 2D: cámara cenital y barras aplanadas. */
  flat: boolean
  mode: ThemeMode
  /** Píxeles del ancho tapados por paneles laterales; la vista inicial encuadra el mapa en el resto. */
  coveredWidth?: number
  className?: string
}

interface GeoDistrict {
  id: string | null
  name: string
  ring: [number, number][]
  anchor: [number, number]
}

// Proyección local en km alrededor del centro de Lima: x = este, y = norte.
const LON0 = -77.03
const LAT0 = -12.1
const KM_PER_LON = 111.32 * Math.cos((LAT0 * Math.PI) / 180)
const KM_PER_LAT = 110.57
const project = ([lon, lat]: [number, number]) => [(lon - LON0) * KM_PER_LON, (lat - LAT0) * KM_PER_LAT]

const SLAB = 0.14
const CONTEXT_SLAB = 0.04
const MAX_HEIGHT = 6
const COLUMN_RADIUS = 0.42
const CENTER = new THREE.Vector3(2.8, 0, 0.8)
const HOME_DIRECTION = new THREE.Vector3(-4, 24, 26).normalize()
/** Ancho, en km, que la vista inicial debe mostrar completo (los 12 distritos con margen). */
const SPAN_KM = 25
// three divide la luz difusa entre π: ambiente + sol·cos(θ) ≈ π deja la cara superior con su color real.
const AMBIENT = 2.0
const SUN = 1.3
const BRAND = "#F4BC44"
/** Alto base, en px, de la línea guía entre la barra y su etiqueta. */
const STEM = 6

const BASE: Record<ThemeMode, { context: string; contextLine: string; line: string; focusLine: string }> = {
  dark: { context: "#1e293b", contextLine: "#334155", line: "#0f172a", focusLine: "#f8fafc" },
  light: { context: "#e2e8f0", contextLine: "#cbd5e1", line: "#f8fafc", focusLine: "#0f172a" },
}

function buildDistrict(d: GeoDistrict, depth: number) {
  const points = d.ring.map(project)
  const shape = new THREE.Shape()
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2) // el plano x/y del mapa pasa a ser el suelo x/z; la extrusión, la altura
  const slab = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial())
  const outline = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points.map(([x, y]) => new THREE.Vector3(x, depth + 0.01, -y))),
    new THREE.LineBasicMaterial()
  )
  const [ax, ay] = project(d.anchor)
  return { slab, outline, anchor: new THREE.Vector3(ax, depth, -ay) }
}

const districts = geo.districts as GeoDistrict[]

export const Scene3D = forwardRef<SceneHandle, Props>(function Scene3D(
  { items, hoveredId, selectedId, onHover, onSelect, flat, mode, coveredWidth = 0, className },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const labelRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const handleRef = useRef<SceneHandle>({ rotate: () => {}, reset: () => {} })
  // El bucle de render lee siempre las props más recientes sin reiniciar la escena.
  const live = useRef({ items, hoveredId, selectedId, onHover, onSelect, flat, mode, coveredWidth })
  live.current = { items, hoveredId, selectedId, onHover, onSelect, flat, mode, coveredWidth }

  useImperativeHandle(ref, () => ({
    rotate: (direction) => handleRef.current.rotate(direction),
    reset: () => handleRef.current.reset(),
  }))

  useEffect(() => {
    const container = containerRef.current!
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.prepend(renderer.domElement)
    renderer.domElement.className = "block h-full w-full touch-none outline-none"

    const scene = new THREE.Scene()
    scene.add(new THREE.AmbientLight(0xffffff, AMBIENT))
    const sun = new THREE.DirectionalLight(0xffffff, SUN)
    sun.position.set(-12, 30, 14)
    scene.add(sun)

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 500)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(CENTER)
    controls.enableDamping = true
    controls.screenSpacePanning = false
    controls.minDistance = 8
    controls.maxDistance = 140
    controls.maxPolarAngle = Math.PI * 0.44

    const contextMaterial = new THREE.MeshLambertMaterial()
    const contextLineMaterial = new THREE.LineBasicMaterial()
    const columnGeometry = new THREE.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, 1, 6)
    columnGeometry.translate(0, 0.5, 0)

    const contextLabels: { key: string; anchor: THREE.Vector3 }[] = []
    const bars = districts.flatMap((d) => {
      const built = buildDistrict(d, d.id ? SLAB : CONTEXT_SLAB)
      scene.add(built.slab, built.outline)
      if (!d.id) {
        built.slab.material = contextMaterial
        built.outline.material = contextLineMaterial
        contextLabels.push({ key: d.name, anchor: built.anchor })
        return []
      }
      const column = new THREE.Mesh(columnGeometry, new THREE.MeshLambertMaterial({ transparent: true }))
      column.position.copy(built.anchor)
      built.slab.userData.id = column.userData.id = d.id
      scene.add(column)
      return [{ id: d.id, ...built, column, height: 0 }]
    })
    const pickables = bars.flatMap((b) => [b.column, b.slab])

    // Cámara: transiciones suaves hacia un destino; cualquier gesto del usuario las cancela.
    let cameraGoal: THREE.Vector3 | null = null
    const goTo = (offset: THREE.Vector3) => (cameraGoal = controls.target.clone().add(offset))
    /** Posición inicial de la cámara respecto al centro: encuadra SPAN_KM en el ancho libre. */
    const homeOffset = () => {
      const { clientWidth: w, clientHeight: h } = container
      const free = Math.max(0.35, (w - live.current.coveredWidth) / w)
      const distance = SPAN_KM / free / (2 * Math.tan((camera.fov * Math.PI) / 360) * (w / h))
      return live.current.flat ? new THREE.Vector3(0, distance, 0.01) : HOME_DIRECTION.clone().multiplyScalar(distance)
    }
    controls.addEventListener("start", () => (cameraGoal = null))
    handleRef.current = {
      rotate: (direction) =>
        goTo(camera.position.clone().sub(controls.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, (direction * Math.PI) / 4)),
      reset: () => {
        controls.target.copy(CENTER)
        goTo(homeOffset())
      },
    }

    // Selección con el puntero.
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downAt: [number, number] | null = null
    const pick = (event: PointerEvent): string | null => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(pickables, false).find((h) => h.object.visible)
      return hit ? hit.object.userData.id : null
    }
    const onMove = (event: PointerEvent) => {
      const id = event.buttons ? null : pick(event)
      renderer.domElement.style.cursor = id ? "pointer" : "grab"
      if (id !== live.current.hoveredId) live.current.onHover(id)
    }
    const onLeave = () => live.current.onHover(null)
    const onDown = (event: PointerEvent) => (downAt = [event.clientX, event.clientY])
    const onUp = (event: PointerEvent) => {
      if (downAt && Math.hypot(event.clientX - downAt[0], event.clientY - downAt[1]) < 5) {
        live.current.onSelect(pick(event))
      }
      downAt = null
    }
    const canvas = renderer.domElement
    canvas.addEventListener("pointermove", onMove)
    canvas.addEventListener("pointerleave", onLeave)
    canvas.addEventListener("pointerdown", onDown)
    canvas.addEventListener("pointerup", onUp)

    let framed = false
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = container
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      if (!framed) camera.position.copy(CENTER).add(homeOffset())
      framed = true
    })
    resize.observe(container)

    const target = new THREE.Color()
    const base = new THREE.Color()
    const screen = new THREE.Vector3()
    const top = new THREE.Vector3()
    let wasFlat = live.current.flat
    let last = 0
    let frame = 0

    type Rect = { left: number; right: number; top: number; bottom: number }
    const overlaps = (a: Rect, b: Rect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
    /** Ancla el borde inferior de una etiqueta HTML a un punto del mundo; devuelve ese punto en pantalla. */
    const place = (el: HTMLDivElement, world: THREE.Vector3) => {
      screen.copy(world).project(camera)
      const x = (screen.x * 0.5 + 0.5) * container.clientWidth
      const y = (-screen.y * 0.5 + 0.5) * container.clientHeight
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
      return { x, y }
    }
    const lifts: Record<string, number> = {}

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const k = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 9)
      const colorK = last ? k : 1 // el primer cuadro pinta el color final, sin partir del blanco
      last = now
      const state = live.current
      const palette = BASE[state.mode]
      const focusId = state.hoveredId ?? state.selectedId

      if (state.flat !== wasFlat) {
        wasFlat = state.flat
        controls.enableRotate = !state.flat
        handleRef.current.reset()
      }
      if (cameraGoal) {
        camera.position.lerp(cameraGoal, k)
        if (camera.position.distanceTo(cameraGoal) < 0.02) cameraGoal = null
      }
      controls.update()

      contextMaterial.color.set(palette.context)
      contextLineMaterial.color.set(palette.contextLine)
      base.set(palette.context)

      const tops: { id: string; el: HTMLDivElement; x: number; y: number }[] = []
      for (const bar of bars) {
        const item = state.items[bar.id]
        const columnMaterial = bar.column.material
        const slabMaterial = bar.slab.material as THREE.MeshLambertMaterial
        const hidden = !item || item.dimmed

        bar.height += ((hidden || state.flat ? 0 : item.height * MAX_HEIGHT) - bar.height) * k
        bar.column.scale.y = Math.max(bar.height, 0.001)
        bar.column.visible = bar.height > 0.02

        target.set(hidden ? palette.contextLine : item.color)
        columnMaterial.color.lerp(target, colorK)
        // En 3D el suelo del distrito lleva el color atenuado; en 2D es la marca principal.
        if (!hidden && !state.flat) target.lerp(base, 0.6)
        slabMaterial.color.lerp(target, colorK)
        columnMaterial.opacity += ((focusId && focusId !== bar.id ? 0.3 : 1) - columnMaterial.opacity) * k

        const outline = bar.outline.material as THREE.LineBasicMaterial
        outline.color.set(bar.id === state.selectedId ? BRAND : bar.id === state.hoveredId ? palette.focusLine : palette.line)

        const el = labelRefs.current[bar.id]
        if (el) tops.push({ id: bar.id, el, ...place(el, top.set(bar.anchor.x, bar.anchor.y + bar.height + 0.1, bar.anchor.z)) })
      }

      // Ningún distrito queda tapado por otro: las etiquetas más cercanas a la cámara conservan su
      // sitio y las de atrás suben (alargando su línea guía) hasta quedar libres.
      const rects: Rect[] = []
      for (const { id, el, x, y } of tops.sort((a, b) => b.y - a.y)) {
        const box = el.firstElementChild as HTMLElement
        const stem = el.lastElementChild as HTMLElement
        const [w, h] = [box.offsetWidth + 4, box.offsetHeight + 2]
        const rect = { left: x - w / 2, right: x + w / 2, top: y - STEM - h, bottom: y - STEM }
        let lift = 0
        for (let hit = rects.find((o) => overlaps(rect, o)); hit && lift < 160; hit = rects.find((o) => overlaps(rect, o))) {
          const step = rect.bottom - hit.top
          lift += step
          rect.top -= step
          rect.bottom -= step
        }
        rects.push(rect)
        lifts[id] = (lifts[id] ?? lift) + (lift - (lifts[id] ?? lift)) * k
        stem.style.height = `${STEM + lifts[id]}px`
      }
      // Los nombres de contexto ceden ante las etiquetas con datos.
      for (const { key, anchor } of contextLabels) {
        const el = labelRefs.current[key]
        if (!el) continue
        const { x, y } = place(el, anchor)
        const [w, h] = [el.offsetWidth, el.offsetHeight]
        const rect = { left: x - w / 2, right: x + w / 2, top: y - h, bottom: y }
        el.style.opacity = rects.some((o) => overlaps(rect, o)) ? "0" : "1"
      }

      renderer.render(scene, camera)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      controls.dispose()
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh
        mesh.geometry?.dispose()
        ;(mesh.material as THREE.Material | undefined)?.dispose()
      })
      renderer.dispose()
      canvas.remove()
    }
  }, [])

  const focusId = hoveredId ?? selectedId

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Mapa 3D de Lima con una barra por distrito. Los mismos valores están en la lista de distritos."
      className={cn("relative isolate overflow-hidden", className)}
    >
      <div className="pointer-events-none absolute inset-0 select-none">
        {districts.map((d) =>
          d.id ? (
            <div
              key={d.id}
              ref={(el) => (labelRefs.current[d.id!] = el)}
              className="absolute left-0 top-0 flex flex-col items-center whitespace-nowrap will-change-transform"
              style={{ zIndex: d.id === focusId ? 2 : 1 }}
            >
              <div
                className={cn(
                  "rounded-md border bg-card px-1.5 py-0.5 text-center text-[11px] leading-tight transition-opacity",
                  d.id === selectedId && "border-2 border-brand",
                  hoveredId && hoveredId !== d.id && "opacity-60",
                  items[d.id]?.dimmed && "opacity-60"
                )}
              >
                <div className="font-medium text-muted-foreground">{items[d.id]?.name}</div>
                <div className="font-semibold tabular-nums text-foreground">{items[d.id]?.value}</div>
              </div>
              <div className="w-px bg-muted-foreground/60" />
            </div>
          ) : (
            <div
              key={d.name}
              ref={(el) => (labelRefs.current[d.name] = el)}
              className="absolute left-0 top-0 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground/60 transition-opacity will-change-transform"
            >
              {d.name}
            </div>
          )
        )}
      </div>
    </div>
  )
})
