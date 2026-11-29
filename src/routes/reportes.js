// ============================================================
// routes/reportes.js - Reportes de ventas y ganancias
// Base: /api/reportes
// Filtros opcionales: ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD
// El administrador ve todas las ventas y las ganancias;
// el empleado solo ve el resumen de sus propias ventas.
// ============================================================
const express = require('express');
const db = require('../db');
const { redondear, filtrarPorFecha } = require('../util');
const { verificarToken } = require('../middleware/auth');

const router = express.Router();
router.use(verificarToken);

// Obtiene las ventas visibles para el usuario dentro del periodo pedido
function ventasDelPeriodo(req) {
  let lista = db.listar('ventas');
  if (req.usuario.rol === 'empleado') lista = lista.filter((v) => v.usuarioId === req.usuario.id);
  return filtrarPorFecha(lista, req.query.desde, req.query.hasta);
}

// GET /api/reportes/resumen -> total vendido, número de ventas y ganancias (solo administrador)
router.get('/resumen', (req, res) => {
  const ventas = ventasDelPeriodo(req);
  const resumen = {
    periodo: { desde: req.query.desde || null, hasta: req.query.hasta || null },
    numeroVentas: ventas.length,
    totalVentas: redondear(ventas.reduce((s, v) => s + v.total, 0)),
  };
  if (req.usuario.rol === 'administrador') {
    // ganancia = (precio de venta - costo) * cantidad, de cada producto vendido
    resumen.ganancias = redondear(
      ventas.reduce(
        (s, v) => s + v.items.reduce((t, i) => t + (i.precioUnitario - i.costoUnitario) * i.cantidad, 0),
        0
      )
    );
  }
  res.json(resumen);
});

// GET /api/reportes/mas-vendidos?limite=5 -> productos más vendidos (por cantidad)
router.get('/mas-vendidos', (req, res) => {
  const acumulado = {};
  ventasDelPeriodo(req).forEach((v) =>
    v.items.forEach((i) => {
      acumulado[i.productoId] = acumulado[i.productoId] || { productoId: i.productoId, nombre: i.nombre, cantidad: 0, total: 0 };
      acumulado[i.productoId].cantidad += i.cantidad;
      acumulado[i.productoId].total = redondear(acumulado[i.productoId].total + i.subtotal);
    })
  );
  const limite = Number(req.query.limite) || 5;
  res.json(Object.values(acumulado).sort((a, b) => b.cantidad - a.cantidad).slice(0, limite));
});

// GET /api/reportes/ventas-por-dia -> total vendido por día (para gráficos)
router.get('/ventas-por-dia', (req, res) => {
  const dias = {};
  ventasDelPeriodo(req).forEach((v) => {
    const d = v.fecha.slice(0, 10);
    dias[d] = redondear((dias[d] || 0) + v.total);
  });
  res.json(Object.keys(dias).sort().map((fecha) => ({ fecha, total: dias[fecha] })));
});

module.exports = router;
