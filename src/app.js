// ============================================================
// app.js - Servicio web VerdaFlow: registro e inicio de sesión
// Autora: MARIA JIMENEZ (GitHub: mariajm93)
// Evidencia: AA5 - EV01 "Diseño y desarrollo de servicios web"
// ============================================================
const express = require('express');
const bcrypt = require('bcryptjs');
const { buscarUsuario, crearUsuario } = require('./usuarios');

const app = express();
const PUERTO = process.env.PORT || 3000;

// Permite recibir datos en formato JSON en el cuerpo de la petición
app.use(express.json());

// ------------------------------------------------------------
// GET /  -> Ruta de prueba para verificar que el servicio está activo
// ------------------------------------------------------------
app.get('/', (req, res) => {
  res.json({ servicio: 'VerdaFlow API', estado: 'activo' });
});

// ------------------------------------------------------------
// POST /api/registro  -> Crea un usuario nuevo
// Cuerpo esperado: { "usuario": "maria", "password": "123456" }
// ------------------------------------------------------------
app.post('/api/registro', async (req, res) => {
  const { usuario, password } = req.body;

  // Validación: ambos campos son obligatorios
  if (!usuario || !password) {
    return res.status(400).json({ mensaje: 'Usuario y contraseña son obligatorios' });
  }

  // Validación: longitud mínima de la contraseña
  if (password.length < 6) {
    return res.status(400).json({ mensaje: 'La contraseña debe tener mínimo 6 caracteres' });
  }

  // Validación: el usuario no debe existir previamente
  if (buscarUsuario(usuario)) {
    return res.status(409).json({ mensaje: 'El usuario ya existe' });
  }

  // La contraseña se encripta antes de guardarla (nunca en texto plano)
  const passwordHash = await bcrypt.hash(password, 10);
  crearUsuario(usuario, passwordHash);

  res.status(201).json({ mensaje: 'Usuario registrado correctamente' });
});

// ------------------------------------------------------------
// POST /api/login  -> Autentica un usuario existente
// Cuerpo esperado: { "usuario": "maria", "password": "123456" }
// ------------------------------------------------------------
app.post('/api/login', async (req, res) => {
  const { usuario, password } = req.body;

  // Validación: ambos campos son obligatorios
  if (!usuario || !password) {
    return res.status(400).json({ mensaje: 'Usuario y contraseña son obligatorios' });
  }

  // Se busca el usuario y se compara la contraseña con el hash guardado
  const encontrado = buscarUsuario(usuario);
  const valido = encontrado && (await bcrypt.compare(password, encontrado.passwordHash));

  // Si algo falla, se devuelve error de autenticación (sin indicar qué dato falló)
  if (!valido) {
    return res.status(401).json({ mensaje: 'Error en la autenticación' });
  }

  // Credenciales correctas
  res.status(200).json({ mensaje: 'Autenticación satisfactoria' });
});

// Inicia el servidor
app.listen(PUERTO, () => {
  console.log(`VerdaFlow API escuchando en http://localhost:${PUERTO}`);
});
