// ============================================================
// routes/costos.js - Costo de preparación y precio sugerido
// Base: /api/costos  (solo administrador)
// Ejemplo: café con leche de almendras sabor frutos rojos.
// ============================================================
const express = require('express');
const db = require('../db');
const { faltantes, esNumero, redondear } = require('../util');
const { verificarToken, permitir } = require('../middleware/auth');

const router = express.Router();
router.use(verificarToken, permitir('administrador'));

// POST /api/costos -> calcula el costo real de una preparación y el precio sugerido
// Cuerpo: { "nombre": "...", "margen": 60,
//           "ingredientes": [ { "nombre": "Café", "cantidad": 20, "costoUnitario": 15 } ] }
// costoTotal = suma(cantidad * costoUnitario); precioSugerido = costoTotal * (1 + margen/100)
router.post('/', (req, res) => {
  const b = req.body || {};
  if (faltantes(b, ['nombre']).length || !Array.isArray(b.ingredientes) || !b.ingredientes.length) {
    return res.status(400).json({ mensaje: 'nombre e ingredientes son obligatorios' });
  }
  const margen = b.margen === undefined ? 50 : b.margen; // margen de ganancia (%), 50 por defecto
  if (!esNumero(margen) || margen < 0) {
    return res.status(400).json({ mensaje: 'margen debe ser un número mayor o igual a 0' });
  }
  for (const i of b.ingredientes) {
    if (!i.nombre || !esNumero(i.cantidad) || i.cantidad <= 0 || !esNumero(i.costoUnitario) || i.costoUnitario < 0) {
      return res.status(400).json({ mensaje: 'Cada ingrediente requiere nombre, cantidad (>0) y costoUnitario (>=0)' });
    }
  }

  const costoTotal = redondear(b.ingredientes.reduce((s, i) => s + i.cantidad * i.costoUnitario, 0));
  const costos = db.listar('costos');
  const nuevo = {
    id: db.siguienteId(costos),
    nombre: b.nombre,
    ingredientes: b.ingredientes,
    costoTotal,
    margen,
    precioSugerido: redondear(costoTotal * (1 + margen / 100)),
    fecha: new Date().toISOString(),
  };
  costos.push(nuevo);
  db.guardar('costos', costos);
  res.status(201).json(nuevo);
});

// GET /api/costos -> lista de preparaciones calculadas
router.get('/', (req, res) => {
  res.json(db.listar('costos'));
});

// GET /api/costos/:id -> una preparación
router.get('/:id', (req, res) => {
  const c = db.listar('costos').find((x) => x.id === Number(req.params.id));
  if (!c) return res.status(404).json({ mensaje: 'Preparación no encontrada' });
  res.json(c);
});

// DELETE /api/costos/:id -> elimina una preparación
router.delete('/:id', (req, res) => {
  const costos = db.listar('costos');
  const i = costos.findIndex((x) => x.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ mensaje: 'Preparación no encontrada' });
  costos.splice(i, 1);
  db.guardar('costos', costos);
  res.json({ mensaje: 'Preparación eliminada' });
});

module.exports = router;
