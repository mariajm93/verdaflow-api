# VerdaFlow API – Registro e inicio de sesión

Servicio web (API REST) para registrar usuarios e iniciar sesión en **VerdaFlow**, la aplicación de gestión para cafetería.

**Autora:** MARIA JIMENEZ – GitHub: [mariajm93](https://github.com/mariajm93)
**Evidencia:** AA5 – EV01 – Diseño y desarrollo de servicios web

## Tecnologías
Node.js, Express, bcryptjs (encriptación de contraseñas), Git.

## Instalación y ejecución
```bash
npm install
npm start
```
El servicio queda en `http://localhost:3000`.

## Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/` | Verifica que el servicio esté activo |
| POST | `/api/registro` | Registra un usuario |
| POST | `/api/login` | Inicia sesión |

Cuerpo (JSON) para registro y login:
```json
{ "usuario": "maria", "password": "123456" }
```

### Respuestas
| Caso | Código | Mensaje |
|------|--------|---------|
| Registro exitoso | 201 | Usuario registrado correctamente |
| Usuario ya existe | 409 | El usuario ya existe |
| Faltan datos / contraseña corta | 400 | Mensaje de validación |
| Login correcto | 200 | **Autenticación satisfactoria** |
| Login incorrecto | 401 | **Error en la autenticación** |

## Pruebas con curl
```bash
curl -X POST http://localhost:3000/api/registro -H "Content-Type: application/json" -d '{"usuario":"maria","password":"123456"}'
curl -X POST http://localhost:3000/api/login    -H "Content-Type: application/json" -d '{"usuario":"maria","password":"123456"}'
curl -X POST http://localhost:3000/api/login    -H "Content-Type: application/json" -d '{"usuario":"maria","password":"mala"}'
```
Las mismas pruebas se pueden hacer en Postman.

## Estructura
```
verdaflow-api/
├── src/
│   ├── app.js        # Servidor y rutas (registro, login)
│   └── usuarios.js   # Almacenamiento de usuarios (JSON)
├── data/             # Aquí se crea usuarios.json
├── package.json
└── README.md
```
