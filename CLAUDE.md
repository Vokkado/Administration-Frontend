# Admin de Vokkado

Panel web (Vite + React) para administrar el catálogo: validar productos, ingredientes, tipos, tags, puntajes y
usuarios. El equipo habla español rioplatense: respondé así, directo y simple.

## Antes de terminar
- `bash scripts/check.sh` compila y revisa tipos (`npm run build`). Tiene que quedar en verde.
- `npm run lint` hoy tiene errores viejos: no los sumes en lo que toques.

## Lo que no se ve en el código
- Un push a `main` publica solo en Vercel, para todo el equipo y la nutricionista. Por eso el push y el merge a
  `main` los hace una persona, no Claude.
- El admin trabaja sobre la base de producción a través de la API: validar, borrar o unificar desde el panel cambia
  datos reales.
- Si el cambio necesita algo nuevo de la API, se publica antes el Backend.
- Las ramas salen de `develop`. Juan, Belén y Lautaro también pushean: hacé `git fetch` antes de crear una rama.

## Diseño del panel
- Las pantallas nuevas o rediseñadas se arman con las piezas de `src/components/panel`, adentro de `<PanelPage>`. Colores,
  bordes y tamaños se cambian en `panel.css` y valen para todas. Hoy lo usa Estadísticas; el resto sigue con `components/ui`.

## Dónde leer más
- Repo Backend: `docs/CONTEXT.md` (contexto), `docs/validacion/` (cómo se valida un producto), `docs/ROLES.md` (permisos).
