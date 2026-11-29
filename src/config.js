// ============================================================
// config.js - Configuración general del servicio
// Los valores pueden cambiarse con variables de entorno.
// ============================================================
const path = require('path');

module.exports = {
  // Puerto donde se ejecuta el servicio
  PUERTO: process.env.PORT || 3000,
  // Clave secreta para firmar los tokens (cambiar en producción)
  JWT_SECRET: process.env.JWT_SECRET || 'verdaflow-secreto-desarrollo',
  // Código requerido para crear cuentas con rol administrador
  CODIGO_ADMIN: process.env.CODIGO_ADMIN || 'VERDAFLOW-ADMIN',
  // Carpeta donde se guardan los archivos JSON de datos
  DATA_DIR: process.env.DATA_DIR || path.join(__dirname, '..', 'data'),
};
