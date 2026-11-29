// ============================================================
// routes/auth.js - Registro e inicio de sesión
// Base: /api/auth
// ============================================================
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { faltantes } = require('../util');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();
const ROLES = ['administrador', 'empleado'];

// POST /api/auth/registro -> crea una cuenta (empleado por defecto)
router.post('/registro', (req, res) => {
  const b = req.body || {};
  const falta = faltantes(b, ['usuario', 'password']);
  if (falta.length) {
    return res.status(400).json({ mensaje: 'Usuario y contraseña son obligatorios' });
  }
  if (b.password.length < 6) {
    return res.status(400).json({ mensaje: 'La contraseña debe tener mínimo 6 caracteres' });
  }

  const rol = b.rol || 'empleado';
  if (!ROLES.includes(rol)) {
    return res.status(400).json({ mensaje: 'Rol inválido (administrador o empleado)' });
  }
  // Para crear un administrador se exige el código de administrador
  if (rol === 'administrador' && b.codigoAdmin !== config.CODIGO_ADMIN) {
    return res.status(403).json({ mensaje: 'Código de administrador incorrecto' });
  }

  const usuarios = db.listar('usuarios');
  if (usuarios.some((u) => u.usuario.toLowerCase() === String(b.usuario).toLowerCase())) {
    return res.status(409).json({ mensaje: 'El usuario ya existe' });
  }

  // La contraseña se guarda encriptada, nunca en texto plano
  usuarios.push({
    id: db.siguienteId(usuarios),
    usuario: b.usuario,
    passwordHash: bcrypt.hashSync(b.password, 10),
    rol,
    creado: new Date().toISOString(),
  });
  db.guardar('usuarios', usuarios);
  res.status(201).json({ mensaje: 'Usuario registrado correctamente', rol });
});

// POST /api/auth/login -> valida usuario y contraseña y entrega un token
// Si se envía "rol", se exige que coincida (pantallas separadas de empleado y administrador)
router.post('/login', (req, res) => {
  const b = req.body || {};
  if (faltantes(b, ['usuario', 'password']).length) {
    return res.status(400).json({ mensaje: 'Usuario y contraseña son obligatorios' });
  }

  const u = db.listar('usuarios').find(
    (x) => x.usuario.toLowerCase() === String(b.usuario).toLowerCase()
  );
  const valido =
    u && bcrypt.compareSync(String(b.password), u.passwordHash) && (!b.rol || b.rol === u.rol);

  // No se indica cuál dato falló, por seguridad
  if (!valido) {
    return res.status(401).json({ mensaje: 'Error en la autenticación' });
  }

  const token = jwt.sign({ id: u.id, usuario: u.usuario, rol: u.rol }, config.JWT_SECRET, {
    expiresIn: '8h',
  });
  res.json({ mensaje: 'Autenticación satisfactoria', token, usuario: u.usuario, rol: u.rol });
});

// GET /api/auth/perfil -> datos del usuario autenticado
router.get('/perfil', verificarToken, (req, res) => {
  res.json({ id: req.usuario.id, usuario: req.usuario.usuario, rol: req.usuario.rol });
});

// POST /api/auth/cambiar-password -> cambia la contraseña del usuario autenticado
router.post('/cambiar-password', verificarToken, (req, res) => {
  const b = req.body || {};
  if (faltantes(b, ['passwordActual', 'passwordNueva']).length) {
    return res.status(400).json({ mensaje: 'passwordActual y passwordNueva son obligatorias' });
  }
  if (b.passwordNueva.length < 6) {
    return res.status(400).json({ mensaje: 'La contraseña debe tener mínimo 6 caracteres' });
  }
  const usuarios = db.listar('usuarios');
  const u = usuarios.find((x) => x.id === req.usuario.id);
  if (!u || !bcrypt.compareSync(String(b.passwordActual), u.passwordHash)) {
    return res.status(401).json({ mensaje: 'La contraseña actual es incorrecta' });
  }
  u.passwordHash = bcrypt.hashSync(b.passwordNueva, 10);
  db.guardar('usuarios', usuarios);
  res.json({ mensaje: 'Contraseña actualizada correctamente' });
});

module.exports = router;
