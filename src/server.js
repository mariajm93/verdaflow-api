// ============================================================
// server.js - Punto de entrada: inicia el servidor
// ============================================================
const app = require('./app');
const config = require('./config');

app.listen(config.PUERTO, () => {
  console.log(`VerdaFlow API escuchando en http://localhost:${config.PUERTO}`);
});
