// Busca en todo el proyecto la marca que no podemos usar (sin distinguir mayúsculas),
// en el contenido de los archivos y en sus nombres. La palabra se compone por partes
// para que este propio archivo no la contenga.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const prohibida = ["cross", "fit"].join("");
const patron = new RegExp(prohibida, "i");
const ignorar = new Set([".git", "node_modules", ".astro"]);
const raiz = process.cwd();
const fallos = [];

function recorrer(dir) {
  for (const nombre of readdirSync(dir)) {
    if (ignorar.has(nombre)) continue;
    const ruta = join(dir, nombre);
    const rel = relative(raiz, ruta);
    if (patron.test(nombre)) fallos.push(`nombre de archivo: ${rel}`);
    if (statSync(ruta).isDirectory()) recorrer(ruta);
    else if (patron.test(readFileSync(ruta).toString("latin1"))) fallos.push(`contenido: ${rel}`);
  }
}

recorrer(raiz);
if (fallos.length) {
  console.error(`Aparece la palabra prohibida en:\n  ${fallos.join("\n  ")}`);
  process.exit(1);
}
console.log("OK: la palabra prohibida no aparece en ningún archivo ni nombre de archivo.");
