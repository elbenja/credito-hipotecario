# Prototipos

Espacio para explorar ideas de producto dentro de la app, sin tocar las pantallas en producción.
Se ven en `/prototipos` (ruta pública, sin enlace desde la navegación).

## Cómo añadir un prototipo

1. Crea una carpeta `src/prototypes/<slug>/` con un componente de página exportado por defecto.
2. Envuelve la página en `<PrototypeShell title="…">` (barra superior, tipografía y tema).
3. Regístralo en `registry.ts`. Se carga con `lazy`, así que sus dependencias no entran al bundle principal.
4. Mientras no esté listo para mostrarse, márcalo con `draft: true`. Un borrador solo existe fuera de producción:
   se ve con `npm run dev` y en un build de desarrollo (`npm run build:dev`), pero en el build de producción
   (`npm run build`) no aparece en el índice ni tiene ruta. Quita `draft` para publicarlo.

Todo lo que es propio de un prototipo (datos, cálculos, componentes) vive en su carpeta.
Si algo se gradúa a producto, se mueve a `src/components` / `src/pages` y se borra de aquí.

## Reglas de diseño

Resumen de la guía de marca (design system de Jonas:
<https://claude.ai/artifact/1JJmJCyt3PnWhaeH4KRxoW>). Ante la duda, manda la guía.

- **Componentes:** primero los de `@/components/ui` (shadcn). No crees variantes nuevas si una existente sirve.
- **Color:** paleta slate vía los tokens del tema (`bg-background`, `bg-card`, `text-muted-foreground`, `border`…).
  El amarillo de marca (`brand`, `#F4BC44`) es solo para ocasiones especiales: estado seleccionado, foco y una
  acción principal por pantalla. Semánticos: verde = ganancia, rojo = pérdida, azul = información, ámbar = aviso o hipótesis.
- **Tipografía:** Plus Jakarta Sans para títulos (`font-display`) e Inter para todo lo demás; cifras con `tabular-nums`.
  Micro-etiquetas en mayúsculas con `tracking-[0.1em]`.
- **Modo oscuro primero**, pero todo debe funcionar en claro.
- **Radios:** 8 por defecto, 12 en tarjetas, 16 en paneles grandes, `rounded-full` en cápsulas. Sin sombras en oscuro.
- **Estados:** hover sin escala ni sombra (cambia borde u opacidad); seleccionado = borde amarillo de 2 px;
  foco = anillo amarillo de 3 px.
- **Sin** degradados de fondo, desenfoque en tarjetas, emojis en textos ni tarjetas con borde lateral de color.
- **Textos:** español de Perú, de tú, en minúsculas tipo oración. Marca: `creditohipotecar.io` (sin tilde).
  Moneda `S/ 1,470,000` y `$1,450,000`; tasas `+18.1%`. No traduzcas ni renombres: plusvalía, amortizar,
  cuota inicial, patrimonio neto, escenario.
- **Íconos:** `lucide-react`, que es lo que usa la app hoy (la guía pide HugeIcons; pendiente de unificar).
- **Datos:** cada número debe poder rastrearse a su fuente. Separa siempre dato observado, estimación e hipótesis,
  y dilo en la interfaz.

## Prototipos

| Ruta | Estado | Qué explora |
|---|---|---|
| `/prototipos/plusvalia-3d` | Borrador | Mapa 3D de plusvalía de los 12 distritos de Lima que monitorea el BCRP. Datos: `plusvalia-3d/data/` (se regeneran con `node src/prototypes/plusvalia-3d/data/fetch-bcrp.mjs`). |
