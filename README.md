# Prototipo del portal de mantenimiento de flota

Pantallas navegables del mantenimiento preventivo, correctivo y auxilio mecánico. Es un sitio estático: no tiene servidor ni base de datos.

- `index.html` es la portada. Desde ahí se entra al inicio de cada perfil: chofer, administrador, jefe de mecánicos, mecánico y mecánico máster.
- `app.js` dibuja las pantallas y maneja las observaciones.
- Los nombres, placas, montos, DNI, RUC y documentos son de ejemplo.

## Observaciones

El botón "Dejar observación" guarda los comentarios en el navegador de cada persona. Para que lleguen al equipo, hay que enviarlos con los botones del mismo panel.

## Publicar

En **Settings > Pages**, elegir **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
