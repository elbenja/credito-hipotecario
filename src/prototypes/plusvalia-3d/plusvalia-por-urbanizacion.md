# Plusvalía por urbanización: qué datos existen

Notas de una búsqueda rápida del 13 de diciembre de 2026. Estado: **pendiente, sin decisión**. Nada de esto está implementado en el prototipo.

## Pregunta

¿Hay datos más finos que el distrito (por urbanización o zona) para el mapa de plusvalía?

## Respuesta corta

- **Plusvalía histórica:** no. El distrito es lo más fino que existe en fuentes públicas (BCRP).
- **Precio de hoy:** sí hay datos más finos, pero ninguno es abierto, oficial y con historia a la vez.

## Fuentes revisadas

| Fuente | Detalle | Qué mide | Historia | Problema |
|---|---|---|---|---|
| BCRP (lo que usa el prototipo) | Distrito, 12 | Precio de oferta, US$/m² | 2007/2013 → hoy | No baja de distrito |
| Urbania Index | "Zonas" dentro del distrito, 24 distritos | Precio de oferta, S/ por m² | Mensual; ciudad desde 2017 | El PDF solo lista las zonas más caras y más baratas, y no publica los límites de cada zona |
| Aranceles del MEF | Por cuadra, todos los distritos | Valor fiscal del terreno | Anual | No es precio de mercado y viene en planos PDF |
| Avisos de portales | Por dirección o coordenada | Precio de oferta de cada aviso | Solo la foto de hoy | No hay dataset abierto; scrapear choca con los términos de los portales |

### Urbania Index

- Informe mensual en PDF: <https://urbania.pe/blog/urbania-index-lima/>
- Informe leído (julio 2025, 14 de 22 páginas; las que faltan son de alquiler y rentabilidad): <https://urbania.pe/blog/wp-content/uploads/2025/08/INDEX_LIMA_REPORTE_2025-07.pdf>
- Fuente de sus datos: todos los avisos publicados en Urbania.
- Zonas que aparecen en ese informe (S/ por m², venta):

| Zona | S/ por m² |
|---|---|
| San Isidro Sur | 11,933 |
| San Isidro Olivar | 10,029 |
| Barranco Cultural | 9,918 |
| Linsidro | 7,988 |
| Surquillo Centro | 7,163 |
| Surco Viejo | 6,791 |
| Pueblo Libre Oeste | 6,489 |
| Lima Oeste | 5,536 |
| Los Olivos Centro | 3,696 |
| Los Olivos Oeste | 3,563 |
| Los Olivos Norte | 3,409 |

- Precio por distrito en el mismo informe, comparado con el "precio hoy" del prototipo (BCRP, promedio T2 2025 – T1 2026, en soles): Barranco 9,395 vs 8,620; San Isidro 9,285 vs 8,396; Miraflores 8,768 vs 8,126; La Molina 5,466 vs 5,161. Mismo orden, Urbania algo más alto. No son comparables uno a uno: periodo y método distintos.
- Cubre distritos que el BCRP no tiene: La Victoria, Cercado de Lima, Chorrillos, Breña, Ate, La Perla, Bellavista, San Juan de Miraflores, Los Olivos, Callao, San Martín de Porres.
- Sin confirmar: si existe la lista completa de zonas, cómo se delimitan, y si permiten reusar las cifras.

### Aranceles (valores arancelarios de terrenos)

- Página del MEF con planos y listados por departamento y distrito: <https://www.mef.gob.pe/es/valores-arancelarios-de-terrenos>
- Se aprueban cada año por resolución ministerial (la última vista: R.M. N° 490-2026-EF/15, para el ejercicio fiscal 2027).
- Son valores fiscales del terreno en soles por m², por cuadra. Sirven para ver qué cuadras valen más dentro de un distrito, no cuánto cuesta un depa.
- Vienen como planos en PDF; habría que digitalizarlos.

### Avisos de portales (Urbania, Adondevivir)

- Es el único camino a urbanización real.
- No encontré un dataset abierto con coordenadas e historia.
- La plusvalía por urbanización solo existiría desde el día en que se empiece a guardar los datos.
- Encontrados pero no revisados:
  - <https://github.com/PBenavides/Automated-Valuation-Model-Lima> (su README dice que Urbania no permite scrapear de forma recurrente)
  - <https://github.com/ZtanQ/precios-departamentos-lima>
  - <https://apify.com/scrapers_lat/urbania-scraper> (scraper de terceros; revisar términos del portal antes de usarlo)

### No revisado

- Fuentes de pago: CAPECO, ASEI, Nexo Inmobiliario, tasadoras. Es probable que tengan más detalle; no lo confirmé.
- Properati: tuvo datos abiertos de avisos en la región; no confirmé que cubra Perú ni que siga disponible.

## Caminos posibles

Recomendación: dejar la plusvalía por distrito con BCRP y sumar detalle solo a la vista "Precio hoy".

1. **Zonas de Urbania.** Rápido, pero hay que dibujar a mano los límites de cada zona, solo hay las pocas zonas que publican, y hay que confirmar si permiten reusar sus cifras.
2. **Muestra propia de avisos agregada en hexágonos.** Se parece más a la referencia y permite acumular historia, pero necesita una fuente con permiso (acuerdo con un portal o datos de CredHi).

## Pregunta abierta

¿Probar primero las zonas de Urbania en "Precio hoy", o conseguir una fuente de avisos?
