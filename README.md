# Wonkru Training Box · web

Web de Wonkru Training Box (Utebo, Zaragoza), hecha con [Astro](https://astro.build) como sitio estático.

## Editar contenido

- **Horario:** `src/data/horario.json`. Cada franja tiene una `hora` y, por día, la lista de clases usando su `slug` (por ejemplo `"cross-training"`, `"open-box"`).
- **Clases:** `src/data/clases.json`. Nombre, color, textos, duración, nivel y plazas. Lo que falta está marcado como `[PENDIENTE]`.
- **Datos del negocio:** `src/data/negocio.json` (dirección, teléfono, WhatsApp, redes, WodBuster).

## Comandos

```sh
npm install          # una vez
npm run dev          # servidor local en http://localhost:4321
npm run build        # genera la web en dist/
npm run check:marca  # comprueba que la marca no autorizada no aparece en ningún archivo
```

## Carpetas

- `src/`: páginas, componentes, estilos y datos.
- `public/`: imágenes ya optimizadas que se sirven tal cual (fondo, gato, iconos).
- `marca/originales/`: originales del logo y del fondo, sin tocar.
- `propuestas/`: maquetas de las tres direcciones visuales (no se publican).
