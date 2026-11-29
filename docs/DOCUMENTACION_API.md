# Documentación de la API – VerdaFlow

**Autora:** MARIA JIMENEZ (GitHub: mariajm93)
**Evidencia:** Diseño y desarrollo de servicios web – proyecto
**URL base:** `http://localhost:3000`
**Formato:** JSON (`Content-Type: application/json`)

## 1. Convenciones generales

**Autenticación.** Todas las rutas, excepto `/`, `/api/auth/registro` y `/api/auth/login`, requieren el encabezado:

```
Authorization: Bearer <token>
```
El token se obtiene en el login y dura 8 horas.

**Roles.** `administrador` (acceso total) y `empleado` (acceso limitado).

**Códigos de respuesta**

| Código | Significado |
|--------|-------------|
| 200 | Operación correcta |
| 201 | Recurso creado |
| 400 | Datos faltantes o inválidos |
| 401 | Sin sesión, token inválido o credenciales incorrectas |
| 403 | El rol no tiene permiso |
| 404 | Recurso no encontrado |
| 409 | Conflicto (ej. usuario ya existe) |

**Error:** siempre devuelve `{ "mensaje": "descripción del error" }`.

## 2. Resumen de servicios

| # | Método | Ruta | Rol | Descripción |
|---|--------|------|-----|-------------|
| 1 | POST | `/api/auth/registro` | Público | Crear cuenta |
| 2 | POST | `/api/auth/login` | Público | Iniciar sesión |
| 3 | GET | `/api/auth/perfil` | Ambos | Datos del usuario en sesión |
| 4 | POST | `/api/auth/cambiar-password` | Ambos | Cambiar contraseña |
| 5 | GET | `/api/productos` | Ambos | Listar inventario |
| 6 | GET | `/api/productos/alertas` | Admin | Productos agotados o con poco stock |
| 7 | GET | `/api/productos/:id` | Ambos | Ver un producto |
| 8 | POST | `/api/productos` | Admin | Crear producto |
| 9 | PUT | `/api/productos/:id` | Admin | Modificar producto y precios |
| 10 | DELETE | `/api/productos/:id` | Admin | Eliminar producto |
| 11 | GET | `/api/proveedores` | Admin | Listar proveedores |
| 12 | GET | `/api/proveedores/:id` | Admin | Ver proveedor |
| 13 | POST | `/api/proveedores` | Admin | Crear proveedor |
| 14 | PUT | `/api/proveedores/:id` | Admin | Modificar proveedor |
| 15 | DELETE | `/api/proveedores/:id` | Admin | Eliminar proveedor |
| 16 | POST | `/api/solicitudes` | Empleado | Solicitar insumos |
| 17 | GET | `/api/solicitudes` | Ambos | Listar solicitudes |
| 18 | GET | `/api/solicitudes/notificaciones` | Ambos | Notificaciones de mis solicitudes |
| 19 | GET | `/api/solicitudes/:id` | Ambos | Detalle de solicitud |
| 20 | PATCH | `/api/solicitudes/:id/aprobar` | Admin | Aprobar solicitud |
| 21 | PATCH | `/api/solicitudes/:id/rechazar` | Admin | Rechazar solicitud |
| 22 | PUT | `/api/solicitudes/:id/reenviar` | Empleado | Corregir y reenviar (24 h) |
| 23 | PATCH | `/api/solicitudes/:id/recibir` | Admin | Confirmar llegada y sumar al inventario |
| 24 | POST | `/api/ventas` | Ambos | Registrar venta |
| 25 | GET | `/api/ventas` | Ambos | Listar ventas |
| 26 | GET | `/api/ventas/:id` | Ambos | Detalle de venta |
| 27 | POST | `/api/costos` | Admin | Calcular y guardar costo de preparación |
| 28 | GET | `/api/costos` | Admin | Listar preparaciones |
| 29 | GET | `/api/costos/:id` | Admin | Ver preparación |
| 30 | DELETE | `/api/costos/:id` | Admin | Eliminar preparación |
| 31 | GET | `/api/reportes/resumen` | Ambos | Totales y ganancias |
| 32 | GET | `/api/reportes/mas-vendidos` | Ambos | Productos más vendidos |
| 33 | GET | `/api/reportes/ventas-por-dia` | Ambos | Ventas por día (gráficos) |

---

## 3. Autenticación (`/api/auth`)

### 3.1 Registro – `POST /api/auth/registro`
Crea una cuenta. Por defecto el rol es `empleado`. Para crear un `administrador` se debe enviar `codigoAdmin` (por defecto `VERDAFLOW-ADMIN`, configurable con la variable `CODIGO_ADMIN`).

**Cuerpo**
```json
{ "usuario": "ana", "password": "123456", "rol": "empleado" }
```
| Campo | Tipo | Obligatorio | Descripción |
|-------|------|-------------|-------------|
| usuario | texto | Sí | Nombre de usuario (único) |
| password | texto | Sí | Mínimo 6 caracteres |
| rol | texto | No | `empleado` (defecto) o `administrador` |
| codigoAdmin | texto | Solo admin | Código de administrador |

**Respuestas:** `201` `{ "mensaje": "Usuario registrado correctamente", "rol": "empleado" }` · `400` datos inválidos · `403` código de administrador incorrecto · `409` usuario ya existe.

### 3.2 Login – `POST /api/auth/login`
Valida usuario y contraseña. Si se envía `rol`, debe coincidir con el del usuario (permite tener pantallas separadas de empleado y administrador).

**Cuerpo**
```json
{ "usuario": "ana", "password": "123456", "rol": "empleado" }
```
**Respuestas**
- `200`
```json
{ "mensaje": "Autenticación satisfactoria", "token": "eyJ...", "usuario": "ana", "rol": "empleado" }
```
- `401` `{ "mensaje": "Error en la autenticación" }`
- `400` faltan datos.

### 3.3 Perfil – `GET /api/auth/perfil`
Devuelve `{ "id": 1, "usuario": "ana", "rol": "empleado" }`.

### 3.4 Cambiar contraseña – `POST /api/auth/cambiar-password`
**Cuerpo:** `{ "passwordActual": "123456", "passwordNueva": "nueva123" }`
**Respuestas:** `200` contraseña actualizada · `400` datos inválidos · `401` contraseña actual incorrecta.

---

## 4. Inventario (`/api/productos`)

**Reglas:** el administrador ve y modifica todo (incluidos precios); el empleado solo ve `id`, `nombre` y `cantidad`.
**Estado de stock** (solo administrador): `agotado` (cantidad 0), `poco_stock` (cantidad ≤ stockMinimo) o `disponible`.

### 4.1 Listar – `GET /api/productos`
Administrador:
```json
[{ "id": 1, "nombre": "Jugo", "categoria": "Bebidas", "cantidad": 10, "stockMinimo": 5,
   "precioCompra": 1000, "precioVenta": 1500, "estado": "disponible" }]
```
Empleado:
```json
[{ "id": 1, "nombre": "Jugo", "cantidad": 10 }]
```

### 4.2 Alertas – `GET /api/productos/alertas` (Admin)
Lista solo los productos con estado `agotado` o `poco_stock`.

### 4.3 Ver uno – `GET /api/productos/:id`
`404` si no existe.

### 4.4 Crear – `POST /api/productos` (Admin)
```json
{ "nombre": "Jugo", "categoria": "Bebidas", "cantidad": 10,
  "stockMinimo": 5, "precioCompra": 1000, "precioVenta": 1500 }
```
Obligatorios: nombre, categoria, cantidad, precioCompra, precioVenta (`stockMinimo` por defecto 5). Los números deben ser ≥ 0. **Respuesta:** `201` con el producto creado.

### 4.5 Modificar – `PUT /api/productos/:id` (Admin)
Envía solo los campos a cambiar, por ejemplo `{ "precioVenta": 1600 }`. **Respuestas:** `200`, `400`, `404`.

### 4.6 Eliminar – `DELETE /api/productos/:id` (Admin)
**Respuestas:** `200` `{ "mensaje": "Producto eliminado" }` · `404`.

---

## 5. Proveedores (`/api/proveedores`) – solo administrador

Los datos de contacto son exclusivos del administrador; el empleado recibe `403`.

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| nombre | Sí | Nombre del proveedor |
| contacto | Sí | Nombre del vendedor |
| telefono | Sí | Teléfono de contacto |
| direccion | Sí | Dirección |
| diasPedido | No | Días en que se puede hacer el pedido |
| pedidoMinimo | No | Valor mínimo del pedido (número ≥ 0) |
| notas | No | Otros datos |

- **Listar** `GET /api/proveedores` → `200` lista.
- **Ver** `GET /api/proveedores/:id` → `200` / `404`.
- **Crear** `POST /api/proveedores` →
```json
{ "nombre": "Distribuidora Central", "contacto": "Luis Pérez", "telefono": "3001234567",
  "direccion": "Calle 1 # 2-3", "diasPedido": "Lunes y jueves", "pedidoMinimo": 50000 }
```
  `201` con el proveedor / `400` datos faltantes.
- **Modificar** `PUT /api/proveedores/:id` (solo los campos a cambiar) → `200` / `400` / `404`.
- **Eliminar** `DELETE /api/proveedores/:id` → `200` / `404`.

---

## 6. Solicitudes de abastecimiento (`/api/solicitudes`)

**Flujo de estados:** `pendiente` → `aprobada` → `recibida`, o `pendiente` → `rechazada` → (corregida y reenviada en 24 h) → `pendiente`.

### 6.1 Crear – `POST /api/solicitudes` (Empleado)
```json
{ "productoId": 2, "cantidad": 10, "nota": "Se acabó la leche de almendras" }
```
**Respuestas:** `201` solicitud en estado `pendiente` · `400` · `404` producto no existe.

### 6.2 Listar – `GET /api/solicitudes?estado=pendiente`
El administrador ve todas; el empleado solo las suyas. El filtro `estado` es opcional.

### 6.3 Notificaciones – `GET /api/solicitudes/notificaciones`
Mensajes sobre solicitudes del usuario ya resueltas, con fecha estimada de entrega o motivo de rechazo:
```json
[{ "solicitudId": 1, "estado": "aprobada",
   "mensaje": "Solicitud #1 de Leche almendras aprobada. Entrega estimada: 2026-12-05" }]
```

### 6.4 Detalle – `GET /api/solicitudes/:id`
El empleado solo accede a las suyas. `404` si no existe o no le pertenece.

### 6.5 Aprobar – `PATCH /api/solicitudes/:id/aprobar` (Admin)
Cuerpo opcional: `{ "fechaEntrega": "2026-12-05" }`. Solo solicitudes `pendiente`; si no, `400`.

### 6.6 Rechazar – `PATCH /api/solicitudes/:id/rechazar` (Admin)
Cuerpo: `{ "motivo": "Cantidad excesiva" }` (obligatorio). Solo solicitudes `pendiente`. Guarda la fecha del rechazo.

### 6.7 Reenviar – `PUT /api/solicitudes/:id/reenviar` (Empleado)
Corrige una solicitud `rechazada` propia. Cuerpo opcional: `{ "cantidad": 5, "nota": "..." }`.
Si pasaron más de 24 horas desde el rechazo responde `400` `"El plazo de 24 horas para reenviar ya venció"`. Al reenviar vuelve a `pendiente`.

### 6.8 Recibir – `PATCH /api/solicitudes/:id/recibir` (Admin)
Para solicitudes `aprobada`: suma la cantidad al inventario del producto y pasa a `recibida`.

---

## 7. Ventas (`/api/ventas`)

### 7.1 Registrar – `POST /api/ventas`
Descuenta el inventario y calcula el total con el precio de venta vigente.
```json
{ "items": [ { "productoId": 1, "cantidad": 3 } ] }
```
**Respuesta `201`**
```json
{ "id": 1, "fecha": "2026-11-29T10:00:00.000Z", "usuarioId": 2, "usuario": "ana",
  "items": [{ "productoId": 1, "nombre": "Jugo", "cantidad": 3, "precioUnitario": 1600,
              "costoUnitario": 1000, "subtotal": 4800 }],
  "total": 4800 }
```
**Errores:** `400` items vacíos, cantidad inválida o `"Stock insuficiente de ..."` (no se descuenta nada) · `404` producto no existe.

### 7.2 Listar – `GET /api/ventas?desde=2026-11-01&hasta=2026-11-30`
Filtros opcionales (formato `AAAA-MM-DD`). El empleado solo ve sus ventas.

### 7.3 Detalle – `GET /api/ventas/:id`

---

## 8. Costos (`/api/costos`) – solo administrador

### 8.1 Calcular y guardar – `POST /api/costos`
`costoTotal = suma(cantidad × costoUnitario)` y `precioSugerido = costoTotal × (1 + margen/100)`. El `margen` (%) es opcional (50 por defecto).
```json
{ "nombre": "Café con leche de almendras sabor frutos rojos", "margen": 60,
  "ingredientes": [ { "nombre": "Café", "cantidad": 20, "costoUnitario": 15 },
                    { "nombre": "Leche de almendras", "cantidad": 200, "costoUnitario": 5 } ] }
```
**Respuesta `201`:** `{ "id": 1, ..., "costoTotal": 1300, "margen": 60, "precioSugerido": 2080 }`
**Errores:** `400` si faltan datos o un ingrediente es inválido.

### 8.2 Listar – `GET /api/costos` · 8.3 Ver – `GET /api/costos/:id` · 8.4 Eliminar – `DELETE /api/costos/:id`
(`404` si no existe.)

---

## 9. Reportes (`/api/reportes`)

Todos aceptan `?desde=AAAA-MM-DD&hasta=AAAA-MM-DD`. El administrador ve todas las ventas; el empleado solo las suyas.

### 9.1 Resumen – `GET /api/reportes/resumen`
```json
{ "periodo": { "desde": null, "hasta": null }, "numeroVentas": 1, "totalVentas": 4800, "ganancias": 1800 }
```
`ganancias` = Σ (precioUnitario − costoUnitario) × cantidad. **Solo aparece para el administrador.**

### 9.2 Más vendidos – `GET /api/reportes/mas-vendidos?limite=5`
```json
[{ "productoId": 1, "nombre": "Jugo", "cantidad": 3, "total": 4800 }]
```

### 9.3 Ventas por día – `GET /api/reportes/ventas-por-dia`
```json
[{ "fecha": "2026-11-29", "total": 4800 }]
```

---

## 10. Ejemplo de uso con curl
```bash
# 1. Crear administrador y empleado
curl -X POST localhost:3000/api/auth/registro -H "Content-Type: application/json" \
  -d '{"usuario":"maria","password":"123456","rol":"administrador","codigoAdmin":"VERDAFLOW-ADMIN"}'
curl -X POST localhost:3000/api/auth/registro -H "Content-Type: application/json" \
  -d '{"usuario":"ana","password":"123456"}'

# 2. Iniciar sesión (copiar el token de la respuesta)
curl -X POST localhost:3000/api/auth/login -H "Content-Type: application/json" \
  -d '{"usuario":"maria","password":"123456"}'

# 3. Crear un producto usando el token
curl -X POST localhost:3000/api/productos -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"nombre":"Jugo","categoria":"Bebidas","cantidad":10,"precioCompra":1000,"precioVenta":1500}'
```
