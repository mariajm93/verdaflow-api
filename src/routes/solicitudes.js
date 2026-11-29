// ============================================================
// routes/solicitudes.js - Solicitudes de abastecimiento
// Base: /api/solicitudes
// El empleado solicita insumos; el administrador aprueba o rechaza.
// Una solicitud rechazada se puede corregir y reenviar en 24 horas.
// ============================================================
const express = require('express');
const db = require('../db');
const { faltantes } = require('../util');
const { verificarToken, permitir } = require('../middleware/auth');

const router = express.Router();
router.use(verificarToken);

const VEINTICUATRO_HORAS = 24 * 60 * 60 * 1000;

// Busca una solicitud por id respetando el rol:
// el empleado solo puede acceder a las suyas
function obtener(lista, req) {
  const s = lista.find((x) => x.id === Number(req.params.id));
  if (!s) return null;
  if (req.usuario.rol === 'empleado' && s.usuarioId !== req.usuario.id) return null;
  return s;
}

// POST /api/solicitudes -> el empleado solicita un insumo
router.post('/', permitir('empleado'), (req, res) => {
  const b = req.body || {};
  if (faltantes(b, ['productoId', 'cantidad']).length) {
    return res.status(400).json({ mensaje: 'productoId y cantidad son obligatorios' });
  }
  if (!Number.isInteger(b.cantidad) || b.cantidad <= 0) {
    return res.status(400).json({ mensaje: 'cantidad debe ser un entero mayor a 0' });
  }
  const producto = db.listar('productos').find((p) => p.id === Number(b.productoId));
  if (!producto) return res.status(404).json({ mensaje: 'Producto no encontrado' });

  const solicitudes = db.listar('solicitudes');
  const nueva = {
    id: db.siguienteId(solicitudes),
    productoId: producto.id,
    productoNombre: producto.nombre,
    cantidad: b.cantidad,
    nota: b.nota || null,
    usuarioId: req.usuario.id,
    usuario: req.usuario.usuario,
    estado: 'pendiente',
    fecha: new Date().toISOString(),
    fechaEntrega: null,
    motivoRechazo: null,
    fechaRechazo: null,
  };
  solicitudes.push(nueva);
  db.guardar('solicitudes', solicitudes);
  res.status(201).json(nueva);
});

// GET /api/solicitudes?estado=pendiente -> lista (empleado: solo las suyas)
router.get('/', (req, res) => {
  let lista = db.listar('solicitudes');
  if (req.usuario.rol === 'empleado') lista = lista.filter((s) => s.usuarioId === req.usuario.id);
  if (req.query.estado) lista = lista.filter((s) => s.estado === req.query.estado);
  res.json(lista);
});

// GET /api/solicitudes/notificaciones -> mensajes sobre las solicitudes del usuario
// (debe ir antes de "/:id" para no confundirse con un id)
router.get('/notificaciones', (req, res) => {
  const mensajes = db.listar('solicitudes')
    .filter((s) => s.usuarioId === req.usuario.id && s.estado !== 'pendiente')
    .map((s) => {
      let mensaje = '';
      if (s.estado === 'aprobada') {
        mensaje = `Solicitud #${s.id} de ${s.productoNombre} aprobada. Entrega estimada: ${s.fechaEntrega || 'por definir'}`;
      } else if (s.estado === 'rechazada') {
        mensaje = `Solicitud #${s.id} de ${s.productoNombre} rechazada: ${s.motivoRechazo}. Puede corregirla y reenviarla en 24 horas`;
      } else if (s.estado === 'recibida') {
        mensaje = `Solicitud #${s.id} de ${s.productoNombre} recibida en inventario`;
      }
      return { solicitudId: s.id, estado: s.estado, mensaje };
    });
  res.json(mensajes);
});

// GET /api/solicitudes/:id -> detalle de una solicitud
router.get('/:id', (req, res) => {
  const s = obtener(db.listar('solicitudes'), req);
  if (!s) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
  res.json(s);
});

// PATCH /api/solicitudes/:id/aprobar -> el administrador aprueba (fechaEntrega opcional)
router.patch('/:id/aprobar', permitir('administrador'), (req, res) => {
  const solicitudes = db.listar('solicitudes');
  const s = solicitudes.find((x) => x.id === Number(req.params.id));
  if (!s) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
  if (s.estado !== 'pendiente') {
    return res.status(400).json({ mensaje: 'Solo se pueden aprobar solicitudes pendientes' });
  }
  s.estado = 'aprobada';
  s.fechaEntrega = (req.body && req.body.fechaEntrega) || null;
  db.guardar('solicitudes', solicitudes);
  res.json(s);
});

// PATCH /api/solicitudes/:id/rechazar -> el administrador rechaza (motivo obligatorio)
router.patch('/:id/rechazar', permitir('administrador'), (req, res) => {
  const b = req.body || {};
  if (faltantes(b, ['motivo']).length) {
    return res.status(400).json({ mensaje: 'El motivo del rechazo es obligatorio' });
  }
  const solicitudes = db.listar('solicitudes');
  const s = solicitudes.find((x) => x.id === Number(req.params.id));
  if (!s) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
  if (s.estado !== 'pendiente') {
    return res.status(400).json({ mensaje: 'Solo se pueden rechazar solicitudes pendientes' });
  }
  s.estado = 'rechazada';
  s.motivoRechazo = b.motivo;
  s.fechaRechazo = new Date().toISOString();
  db.guardar('solicitudes', solicitudes);
  res.json(s);
});

// PUT /api/solicitudes/:id/reenviar -> el empleado corrige y reenvía una solicitud
// rechazada, siempre que no hayan pasado más de 24 horas desde el rechazo
router.put('/:id/reenviar', permitir('empleado'), (req, res) => {
  const b = req.body || {};
  const solicitudes = db.listar('solicitudes');
  const s = obtener(solicitudes, req);
  if (!s) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
  if (s.estado !== 'rechazada') {
    return res.status(400).json({ mensaje: 'Solo se pueden reenviar solicitudes rechazadas' });
  }
  if (Date.now() - new Date(s.fechaRechazo).getTime() > VEINTICUATRO_HORAS) {
    return res.status(400).json({ mensaje: 'El plazo de 24 horas para reenviar ya venció' });
  }
  if (b.cantidad !== undefined) {
    if (!Number.isInteger(b.cantidad) || b.cantidad <= 0) {
      return res.status(400).json({ mensaje: 'cantidad debe ser un entero mayor a 0' });
    }
    s.cantidad = b.cantidad;
  }
  if (b.nota !== undefined) s.nota = b.nota;
  s.estado = 'pendiente';
  s.motivoRechazo = null;
  s.fechaRechazo = null;
  db.guardar('solicitudes', solicitudes);
  res.json(s);
});

// PATCH /api/solicitudes/:id/recibir -> el administrador confirma la llegada del pedido
// y la cantidad se suma al inventario
router.patch('/:id/recibir', permitir('administrador'), (req, res) => {
  const solicitudes = db.listar('solicitudes');
  const s = solicitudes.find((x) => x.id === Number(req.params.id));
  if (!s) return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
  if (s.estado !== 'aprobada') {
    return res.status(400).json({ mensaje: 'Solo se pueden recibir solicitudes aprobadas' });
  }
  const productos = db.listar('productos');
  const p = productos.find((x) => x.id === s.productoId);
  if (!p) return res.status(404).json({ mensaje: 'El producto ya no existe en el inventario' });
  p.cantidad += s.cantidad;
  s.estado = 'recibida';
  db.guardar('productos', productos);
  db.guardar('solicitudes', solicitudes);
  res.json(s);
});

module.exports = router;
