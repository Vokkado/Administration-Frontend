# Cómo revisar este repo

Fallar acá significa que alguien del equipo cambia o borra datos de producción sin querer (validar, unificar, borrar), o que se publica en Vercel algo roto. Eso siempre es Importante.

- Lo que se diga sobre cómo se comporta el código va con archivo y línea.
- Si un error es parte de un patrón, decilo, así se arreglan todos los casos.
- Si cambia una acción que escribe (validar, unificar, borrar, recalcular): que pida confirmación y que no pise lo validado a mano.
- Si cambian los permisos por rol: que cada rol vea solo lo suyo (repo Backend, `docs/ROLES.md`).
- Ninguna clave ni email personal en el código.
- Saltear lockfiles, `dist/` y lo que ya chequea CI.
- Estilo y nombres son detalles (Nit). Cinco como máximo.
