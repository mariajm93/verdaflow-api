// ============================================================
// db.js - Capa de datos
// Cada "colección" (usuarios, productos, ventas...) se guarda
// en un archivo JSON dentro de la carpeta data/.
// Se puede reemplazar por MySQL sin cambiar las rutas.
// ============================================================
const fs = require('fs');
const path = require('path');
const config = require('./config');

// Devuelve la ruta del archivo de una colección
function ruta(nombre) {
  return path.join(config.DATA_DIR, nombre + '.json');
}

// Lee todos los registros de una colección (lista vacía si no existe)
function listar(nombre) {
  if (!fs.existsSync(ruta(nombre))) return [];
  const contenido = fs.readFileSync(ruta(nombre), 'utf8');
  return contenido ? JSON.parse(contenido) : [];
}

// Guarda la lista completa de una colección
function guardar(nombre, lista) {
  fs.mkdirSync(config.DATA_DIR, { recursive: true });
  fs.writeFileSync(ruta(nombre), JSON.stringify(lista, null, 2));
}

// Calcula el siguiente id autoincremental de una lista
function siguienteId(lista) {
  return lista.length ? Math.max(...lista.map((x) => x.id)) + 1 : 1;
}

module.exports = { listar, guardar, siguienteId };
