# VerdaFlow API

API REST de **VerdaFlow**, aplicación de gestión para una cafetería, con acceso por roles (administrador y empleado).

**Autora:** MARIA JIMENEZ – GitHub: [mariajm93](https://github.com/mariajm93)

## Módulos
Autenticación (registro e inicio de sesión) · Inventario · Proveedores · Solicitudes de abastecimiento · Ventas · Costos de preparación · Reportes.

## Tecnologías
Node.js, Express, bcryptjs (contraseñas encriptadas), jsonwebtoken (sesión con token), Git.

## Instalación y ejecución
```bash
npm install
npm start
```
El servicio queda en `http://localhost:3000`.

Variables opcionales: `PORT`, `JWT_SECRET`, `CODIGO_ADMIN` (por defecto `VERDAFLOW-ADMIN`).

## Documentación
La documentación de cada servicio (rutas, roles, cuerpos y respuestas) está en [`docs/DOCUMENTACION_API.md`](docs/DOCUMENTACION_API.md).

## Estructura
```
verdaflow-api/
├── src/
│   ├── app.js            # Configuración de Express y rutas
│   ├── server.js         # Inicio del servidor
│   ├── config.js         # Configuración
│   ├── db.js             # Almacenamiento en archivos JSON
│   ├── util.js           # Validaciones y funciones de ayuda
│   ├── middleware/auth.js
│   └── routes/           # auth, productos, proveedores, solicitudes, ventas, costos, reportes
├── data/                 # Aquí se crean los archivos JSON de datos
├── docs/DOCUMENTACION_API.md
└── package.json
```
