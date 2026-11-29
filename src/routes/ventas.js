// ============================================================
// routes/ventas.js - Registro de ventas
// Base: /api/ventas
// Administrador y empleado pueden registrar ventas.
// ============================================================
const express = require('express');
const db = require('../db');
const { redondear, filtrarPorFecha } = require('../util');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();
router.use(verificarToken);

// POST /api/ventas -> registra una venta y descuenta el inventario
// Cuerpo: { "items": [ { "productoId": 1, "cantidad": 2 } ] }
router.post('/', (req, res) => {
  const items = (req.body && req.body.items) || [];
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ mensaje: 'Debe enviar al menos un producto en items' });
  }

  const productos = db.listar('productos');
  const detalle = [];
  const pedido = {}; // cantidad total pedida por producto (por si se repite)

  for (const it of items) {
    if (!Number.isInteger(it.cantidad) || it.cantidad <= 0) {
      return res.status(400).json({ mensaje: 'Cada cantidad debe ser un entero mayor a 0' });
    }
    const p = productos.find((x) => x.id === Number(it.productoId));
    if (!p) return res.status(404).json({ mensaje: `Producto ${it.productoId} no encontrado` });
    pedido[p.id] = (pedido[p.id] || 0) + it.cantidad;
    // Se valida primero el stock de todos los productos antes de descontar
    if (pedido[p.id] > p.cantidad) {
      return res.status(400).json({ mensaje: `Stock insuficiente de ${p.nombre}` });
    }
    detalle.push({
      productoId: p.id,
      nombre: p.nombre,
      cantidad: it.cantidad,
      precioUnitario: p.precioVenta,
      costoUnitario: p.precioCompra, // se guarda para calcular ganancias después
      subtotal: redondear(p.precioVenta * it.cantidad),
    });
  }

  // Todo es válido: se descuenta el inventario
  detalle.forEach((d) => {
    productos.find((x) => x.id === d.productoId).cantidad -= d.cantidad;
  });

  const ventas = db.listar('ventas');
  const venta = {
    id: db.siguienteId(ventas),
    fecha: new Date().toISOString(),
    usuarioId: req.usuario.id,
    usuario: req.usuario.usuario,
    items: detalle,
    total: redondear(detalle.reduce((s, d) => s + d.subtotal, 0)),
  };
  ventas.push(venta);
  db.guardar('productos', productos);
  db.guardar('ventas', ventas);
  res.status(201).json(venta);
});

// GET /api/ventas?desde=AAAA-MM-DD&hasta=AAAA-MM-DD -> lista de ventas
// (el empleado solo ve las suyas)
router.get('/', (req, res) => {
  let lista = db.listar('ventas');
  if (req.usuario.rol === 'empleado') lista = lista.filter((v) => v.usuarioId === req.usuario.id);
  res.json(filtrarPorFecha(lista, req.query.desde, req.query.hasta));
});

// GET /api/ventas/:id -> detalle de una venta
router.get('/:id', (req, res) => {
  const v = db.listar('ventas').find((x) => x.id === Number(req.params.id));
  if (!v || (req.usuario.rol === 'empleado' && v.usuarioId !== req.usuario.id)) {
    return res.status(404).json({ mensaje: 'Venta no encontrada' });
  }
  res.json(v);
});

module.exports = router;
