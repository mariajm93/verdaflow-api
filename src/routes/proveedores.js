// ============================================================
// routes/proveedores.js - Gestión de proveedores
// Base: /api/proveedores
// Todos los datos de contacto son exclusivos del administrador.
// ============================================================
const express = require('express');
const db = require('../db');
const { faltantes, numerosInvalidos } = require('../util');
const { verificarToken, permitir } = require('../middleware/auth');

const router = express.Router();
router.use(verificarToken, permitir('administrador'));

// Campos que puede tener un proveedor
const CAMPOS = ['nombre', 'contacto', 'telefono', 'direccion', 'diasPedido', 'pedidoMinimo', 'notas'];

// GET /api/proveedores -> lista de proveedores
router.get('/', (req, res) => {
  res.json(db.listar('proveedores'));
});

// GET /api/proveedores/:id -> un proveedor
router.get('/:id', (req, res) => {
  const p = db.listar('proveedores').find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ mensaje: 'Proveedor no encontrado' });
  res.json(p);
});

// POST /api/proveedores -> crea un proveedor
router.post('/', (req, res) => {
  const b = req.body || {};
  const falta = faltantes(b, ['nombre', 'contacto', 'telefono', 'direccion']);
  if (falta.length) {
    return res.status(400).json({ mensaje: 'Campos obligatorios: ' + falta.join(', ') });
  }
  if (numerosInvalidos(b, ['pedidoMinimo']).length) {
    return res.status(400).json({ mensaje: 'pedidoMinimo debe ser un número mayor o igual a 0' });
  }
  const proveedores = db.listar('proveedores');
  const nuevo = { id: db.siguienteId(proveedores) };
  CAMPOS.forEach((c) => (nuevo[c] = b[c] === undefined ? null : b[c]));
  proveedores.push(nuevo);
  db.guardar('proveedores', proveedores);
  res.status(201).json(nuevo);
});

// PUT /api/proveedores/:id -> modifica un proveedor
router.put('/:id', (req, res) => {
  const b = req.body || {};
  const proveedores = db.listar('proveedores');
  const p = proveedores.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ mensaje: 'Proveedor no encontrado' });
  if (numerosInvalidos(b, ['pedidoMinimo']).length) {
    return res.status(400).json({ mensaje: 'pedidoMinimo debe ser un número mayor o igual a 0' });
  }
  CAMPOS.forEach((c) => {
    if (b[c] !== undefined) p[c] = b[c];
  });
  db.guardar('proveedores', proveedores);
  res.json(p);
});

// DELETE /api/proveedores/:id -> elimina un proveedor
router.delete('/:id', (req, res) => {
  const proveedores = db.listar('proveedores');
  const i = proveedores.findIndex((x) => x.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ mensaje: 'Proveedor no encontrado' });
  proveedores.splice(i, 1);
  db.guardar('proveedores', proveedores);
  res.json({ mensaje: 'Proveedor eliminado' });
});

module.exports = router;
