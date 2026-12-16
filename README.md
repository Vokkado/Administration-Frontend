# Vokkado Admin

Panel web para administrar el catálogo: validar productos, ingredientes, tipos y tags, puntajes, reportes y usuarios. Vite + React + TypeScript.

## Empezar
```bash
npm install
npm run dev     # panel local
npm run build   # chequea tipos y compila
npm run lint
```

Copiar `.env.example` a `.env`. Usa `VITE_API_BASE_URL` (en local, `http://localhost:3000/api`) y las tres variables `VITE_COGNITO_*`.

## Publicar
**Un push a `main` publica solo en Vercel.** Si el cambio necesita algo nuevo de la API, publicar antes el Backend.

## Más información
En el repo Backend: `docs/CONTEXT.md` (contexto general), `docs/validacion/` (cómo se valida un producto) y `docs/ROLES.md` (permisos).
