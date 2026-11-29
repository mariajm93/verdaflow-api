// ============================================================
// app.js - Aplicación Express de VerdaFlow
// Autora: MARIA JIMENEZ (GitHub: mariajm93)
// Evidencia: AA5 - Diseño y desarrollo de servicios web
// Aquí se configuran los middlewares y se montan las rutas.
// ============================================================
const express = require('express');

const app = express();

// Permite recibir datos en formato JSON
app.use(express.json());

// Ruta de prueba: verifica que el servicio esté activo
app.get('/', (req, res) => {
  res.json({ servicio: 'VerdaFlow API', version: '2.0.0', estado: 'activo' });
});

// Rutas de cada módulo del software
app.use('/api/auth', require('./routes/auth'));
app.use('/api/productos', require('./routes/productos'));
app.use('/api/proveedores', require('./routes/proveedores'));
app.use('/api/solicitudes', require('./routes/solicitudes'));
app.use('/api/ventas', require('./routes/ventas'));
app.use('/api/costos', require('./routes/costos'));
app.use('/api/reportes', require('./routes/reportes'));

// Ruta no encontrada
app.use((req, res) => {
  res.status(404).json({ mensaje: 'Ruta no encontrada' });
});

// Manejo general de errores (JSON mal formado, fallos inesperados)
app.use((err, req, res, next) => {
  const estado = err.status || 500;
  res.status(estado).json({ mensaje: estado === 400 ? 'JSON inválido' : 'Error interno del servidor' });
});

module.exports = app;
