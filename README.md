# Materias JVG

App para seguir el avance del **Profesorado de Educación Secundaria en Física** (Instituto JVG):
malla curricular, correlatividades, notas, promedio y exportación.

## Uso

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/ (se puede subir a cualquier hosting estático)
```

## Instalarla como app

Abrí la página publicada en el celular y elegí **"Agregar a pantalla de inicio"** (Chrome: menú ⋮ →
_Instalar app_; Safari: compartir → _Agregar a inicio_). Queda con el ícono del instituto y funciona sin
conexión. En la compu, Chrome/Edge muestran un botón de instalar en la barra de direcciones.

Cada `push` a `main` se publica solo en GitHub Pages (`.github/workflows/deploy.yml`).
Los íconos se regeneran desde `datos/logo-jvg-original.png` con `python3 scripts/generar-iconos.py`.

## Cómo funciona

- **Estados de cada materia**: Pendiente → Cursando → Cursada aprobada (final pendiente) → Aprobada.
- **Colores**: verde = aprobada · naranja = en curso · azul = final pendiente · teal = disponible para cursar · gris = bloqueada.
- **Correlatividades** (de la hoja _Correlatividades_ del Excel):
  - _Para cursar_: cursada aprobada de X, final aprobado de Y, o "en simultáneo" (cursándola o aprobada).
  - _Para rendir el final_: cursada propia aprobada + finales aprobados de las correlativas.
- **Promedio**: solo materias aprobadas con nota; las equivalencias no cuentan.
- **5° año electivo** (Profesorado de Educación Superior): oculto por defecto, se activa con
  "Incluir 5° año". No cuenta para el total de 39 materias.
- Los datos se guardan en el `localStorage` del navegador. Usá **Exportar / Datos → Guardar respaldo**
  para pasarlos a otro dispositivo.

## Actualizar el plan de estudios

El Excel es la fuente de verdad (`datos/plan-JVG.xlsx`). Si el plan cambia:

- **Desde la app**: _Exportar / Datos → Actualizar plan desde Excel…_ (queda guardado en ese navegador).
- **En el código** (para todos): reemplazá el Excel y corré

  ```bash
  npm run importar-plan -- datos/plan-JVG.xlsx
  ```

  Eso regenera `src/data/plan.json` y avisa si algún requisito no coincide con un nombre de materia.

El progreso se guarda por **N° de referencia**, así que conviene no renumerar las materias.
Los cuatrimestres no figuran en la hoja de correlatividades: están en `PERIODOS_CONOCIDOS`
(`src/lib/parsePlan.ts`) o se detectan si el nombre dice `(1° cuat.)`, `(2° cuat.)` o `(cuat.)`.

## Estructura

```
src/
  data/plan.json            plan generado desde el Excel
  data/progresoInicial.ts   tu progreso al importar (hoja "Cantidad de materias Aprobadas")
  lib/parsePlan.ts          Excel → Plan (lectura de nombres y correlativas)
  lib/logic.ts              estados, correlatividades, estadísticas, estado de la carrera
  lib/exporters.ts          PDF (jsPDF) y Excel (SheetJS)
  components/               Dashboard, tarjetas, panel de detalle, menú
scripts/import-plan.ts      CLI para regenerar plan.json
```

Stack: React 19 + TypeScript + Vite + Tailwind CSS v4. Sin backend.
