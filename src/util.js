// ============================================================
// util.js - Funciones de ayuda para validar datos
// ============================================================

// Indica si un valor es un número válido
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);

// Devuelve los campos obligatorios que no vienen en el cuerpo
const faltantes = (body, campos) =>
  campos.filter((c) => body[c] === undefined || body[c] === null || body[c] === '');

// Devuelve los campos numéricos que vienen con valor inválido (no número o negativo)
const numerosInvalidos = (body, campos) =>
  campos.filter((c) => body[c] !== undefined && !(esNumero(body[c]) && body[c] >= 0));

// Redondea a 2 decimales
const redondear = (n) => Math.round(n * 100) / 100;

// Filtra una lista de ventas por rango de fechas (formato AAAA-MM-DD)
function filtrarPorFecha(lista, desde, hasta) {
  return lista.filter((v) => {
    const dia = v.fecha.slice(0, 10);
    return (!desde || dia >= desde) && (!hasta || dia <= hasta);
  });
}

module.exports = { esNumero, faltantes, numerosInvalidos, redondear, filtrarPorFecha };
