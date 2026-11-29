// ============================================================
// middleware/auth.js - Autenticación y control de roles
// ============================================================
const jwt = require('jsonwebtoken');
const config = require('../config');

// Verifica que la petición traiga un token válido: "Authorization: Bearer <token>"
function verificarToken(req, res, next) {
  const cabecera = req.headers['authorization'] || '';
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null;
  if (!token) {
    return res.status(401).json({ mensaje: 'Token requerido' });
  }
  try {
    // Si el token es válido, se guardan los datos del usuario en la petición
    req.usuario = jwt.verify(token, config.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ mensaje: 'Token inválido o vencido' });
  }
}

// Permite el acceso solo a los roles indicados (ej: permitir('administrador'))
function permitir(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol)) {
      return res.status(403).json({ mensaje: 'No tiene permisos para esta acción' });
    }
    next();
  };
}

module.exports = { verificarToken, permitir };
