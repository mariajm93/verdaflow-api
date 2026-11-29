// ============================================================
// usuarios.js - Capa de datos
// Guarda y consulta los usuarios en un archivo JSON.
// (Para producción se puede reemplazar por MySQL sin tocar app.js)
// ============================================================
const fs = require('fs');
const path = require('path');

// Ruta del archivo donde se almacenan los usuarios
const ARCHIVO = path.join(__dirname, '..', 'data', 'usuarios.json');

// Lee todos los usuarios; si el archivo no existe devuelve una lista vacía
function leerUsuarios() {
  if (!fs.existsSync(ARCHIVO)) return [];
  const contenido = fs.readFileSync(ARCHIVO, 'utf8');
  return contenido ? JSON.parse(contenido) : [];
}

// Escribe la lista completa de usuarios en el archivo
function guardarUsuarios(lista) {
  fs.writeFileSync(ARCHIVO, JSON.stringify(lista, null, 2));
}

// Busca un usuario por su nombre de usuario (sin distinguir mayúsculas)
function buscarUsuario(usuario) {
  return leerUsuarios().find(
    (u) => u.usuario.toLowerCase() === usuario.toLowerCase()
  );
}

// Agrega un nuevo usuario (la contraseña ya debe venir encriptada)
function crearUsuario(usuario, passwordHash) {
  const lista = leerUsuarios();
  const nuevo = { usuario, passwordHash, creado: new Date().toISOString() };
  lista.push(nuevo);
  guardarUsuarios(lista);
  return nuevo;
}

module.exports = { buscarUsuario, crearUsuario };
