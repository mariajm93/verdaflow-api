// ============================================================
// routes/productos.js - Inventario de productos
// Base: /api/productos
// Administrador: ve y modifica todo (incluidos precios).
// Empleado: solo ve nombre y existencias.
// ============================================================
const express = require('express');
const db = require('../db');
const { faltantes, numerosInvalidos } = require('../util');
const { verificarToken, permitir } = require('../middleware/auth');

const router = express.Router();
router.use(verificarToken); // todas las rutas requieren sesión

// Calcula el estado de stock de un producto (alertas)
function estado(p) {
  if (p.cantidad <= 0) return 'agotado';
  if (p.cantidad <= p.stockMinimo) return 'poco_stock';
  return 'disponible';
}

// Devuelve el producto según el rol (el empleado no ve precios ni categorías)
function vista(p, rol) {
  if (rol === 'administrador') return { ...p, estado: estado(p) };
  return { id: p.id, nombre: p.nombre, cantidad: p.cantidad };
}

// GET /api/productos -> lista el inventario
router.get('/', (req, res) => {
  res.json(db.listar('productos').map((p) => vista(p, req.usuario.rol)));
});

// GET /api/productos/alertas -> productos agotados o con poco stock (administrador)
router.get('/alertas', permitir('administrador'), (req, res) => {
  const alertas = db.listar('productos').map((p) => vista(p, 'administrador'))
    .filter((p) => p.estado !== 'disponible');
  res.json(alertas);
});

// GET /api/productos/:id -> un producto
router.get('/:id', (req, res) => {
  const p = db.listar('productos').find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ mensaje: 'Producto no encontrado' });
  res.json(vista(p, req.usuario.rol));
});

// POST /api/productos -> crea un producto (administrador)
router.post('/', permitir('administrador'), (req, res) => {
  const b = req.body || {};
  const falta = faltantes(b, ['nombre', 'categoria', 'cantidad', 'precioCompra', 'precioVenta']);
  if (falta.length) {
    return res.status(400).json({ mensaje: 'Campos obligatorios: ' + falta.join(', ') });
  }
  const malos = numerosInvalidos(b, ['cantidad', 'stockMinimo', 'precioCompra', 'precioVenta']);
  if (malos.length) {
    return res.status(400).json({ mensaje: 'Valores numéricos inválidos: ' + malos.join(', ') });
  }
  const productos = db.listar('productos');
  const nuevo = {
    id: db.siguienteId(productos),
    nombre: b.nombre,
    categoria: b.categoria,
    cantidad: b.cantidad,
    stockMinimo: b.stockMinimo === undefined ? 5 : b.stockMinimo,
    precioCompra: b.precioCompra,
    precioVenta: b.precioVenta,
  };
  productos.push(nuevo);
  db.guardar('productos', productos);
  res.status(201).json(vista(nuevo, 'administrador'));
});

// PUT /api/productos/:id -> modifica un producto, incluidos precios (administrador)
router.put('/:id', permitir('administrador'), (req, res) => {
  const b = req.body || {};
  const productos = db.listar('productos');
  const p = productos.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ mensaje: 'Producto no encontrado' });

  const malos = numerosInvalidos(b, ['cantidad', 'stockMinimo', 'precioCompra', 'precioVenta']);
  if (malos.length) {
    return res.status(400).json({ mensaje: 'Valores numéricos inválidos: ' + malos.join(', ') });
  }
  // Solo se actualizan los campos permitidos que vengan en la petición
  ['nombre', 'categoria', 'cantidad', 'stockMinimo', 'precioCompra', 'precioVenta'].forEach((c) => {
    if (b[c] !== undefined) p[c] = b[c];
  });
  db.guardar('productos', productos);
  res.json(vista(p, 'administrador'));
});

// DELETE /api/productos/:id -> elimina un producto (administrador)
router.delete('/:id', permitir('administrador'), (req, res) => {
  const productos = db.listar('productos');
  const i = productos.findIndex((x) => x.id === Number(req.params.id));
  if (i === -1) return res.status(404).json({ mensaje: 'Producto no encontrado' });
  productos.splice(i, 1);
  db.guardar('productos', productos);
  res.json({ mensaje: 'Producto eliminado' });
});

module.exports = router;
