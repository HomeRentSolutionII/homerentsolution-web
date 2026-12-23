# 🏡 Home Rent Solution · Frontend

[![CI](https://github.com/HomeRentSolutionII/homerentsolution-web/actions/workflows/ci.yml/badge.svg)](https://github.com/HomeRentSolutionII/homerentsolution-web/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Bootstrap](https://img.shields.io/badge/React_Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-158_pruebas-6E9F18?logo=vitest&logoColor=white)

Aplicación web para arrendar casas, departamentos y cabañas por temporada en Chile. Es una SPA en **React** que consume un backend de **11 microservicios en Spring Boot** a través de un **API Gateway con autenticación JWT**.

🔗 **Backend:** [github.com/Home-Rent-Solution](https://github.com/Home-Rent-Solution)

![Catálogo de propiedades](docs/capturas/catalogo.jpg)

<table>
  <tr>
    <td width="50%"><img src="docs/capturas/detalle.jpg" alt="Detalle de una propiedad con el panel de reserva"><br><sub>Detalle de propiedad y reserva</sub></td>
    <td width="50%"><img src="docs/capturas/admin-reservas.png" alt="Panel de administración con el listado de reservas"><br><sub>Panel de administración</sub></td>
  </tr>
</table>

## Funcionalidades

- Catálogo de propiedades con filtros por ubicación, tipo y precio, y detalle de cada una.
- Reservas con fechas y total por temporada, calculado por MS-Precios antes de confirmar.
- Reseñas con estrellas en el detalle de cada propiedad: cualquiera puede leerlas y solo las publica un inquilino que arrendó la propiedad.
- Seguro de estadía en Mis reservas: antes de pagar, el inquilino elige el plan Básico o Premium; el precio se calcula según las noches y se suma al pago.
- Pago de reservas con **Webpay Plus** (ambiente de prueba de Transbank): el inquilino paga la estadía y su seguro desde Mis reservas, y la reserva se confirma sola. Tarjeta de prueba: VISA 4051 8856 0044 6623, CVV 123; en el banco de prueba, RUT 11.111.111-1 y clave 123.
- **Mis mensajes** para el inquilino: el aviso de cada reserva confirmada, desde MS-Mensajería.
- Registro e inicio de sesión con **JWT**: el token de acceso dura 15 minutos y se renueva solo con el de renovación (7 días).
- Pantallas y botones según el rol: visitante, inquilino, anfitrión o administrador.
- Panel de administración: propiedades, reservas, limpiezas (se agendan solas al crear una reserva), pagos, usuarios (con bloqueo de inquilinos y verificación de anfitriones) y mensajes de contacto.
- Formularios validados (RUN chileno, correo, contraseña, fechas) y diseño responsivo con React Bootstrap.

## Arquitectura

```mermaid
flowchart LR
    U([Navegador]) --> FE["Frontend<br/>React + Vite"]
    FE -->|"REST + JWT"| GW["API Gateway :8090<br/>valida token y rol"]
    GW --> MS["Microservicios Spring Boot<br/>Usuarios · Propiedades · Reservas<br/>Precios · Mensajería · …"]
    MS --> DB[("MySQL")]
```

Todas las peticiones pasan por el **API Gateway**, que revisa el JWT y el rol antes de enviarlas al microservicio que corresponde. El frontend también oculta lo que cada rol no puede usar, pero la seguridad real está en el Gateway.

`src/api/cliente.js` configura axios para agregar el token a cada petición. Cuando el Gateway responde 401 por token vencido, pide uno nuevo y repite la petición sin que el usuario lo note.

## Stack

| Uso | Tecnología |
|---|---|
| Interfaz | React 19, React Router 7, React Bootstrap / Bootstrap 5.3 |
| Herramientas | Vite 8, ESLint |
| Conexión con el backend | axios (interceptores para el JWT) |
| Pruebas | Vitest, React Testing Library, jsdom |
| Integración continua | GitHub Actions: lint, pruebas y build en cada push y PR |

## Cómo levantarlo

Requiere **Node.js 22.13** o superior.

1. Levanta el backend siguiendo el [README de Infraestructura](https://github.com/Home-Rent-Solution/Infraestructura).
2. Instala y arranca el frontend:
   ```bash
   npm install
   npm run dev
   ```
3. Abre **http://localhost:5173**. Tiene que ser ese puerto: el Gateway solo acepta peticiones (CORS) desde ahí.

Para apuntar a otro Gateway, copia `.env.example` como `.env.local` y cambia `VITE_API_URL`.

### Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@duoc.cl` | `admin123` |
| Anfitrión | `anfitrion@duoc.cl` | `anfitrion1` |
| Inquilino | `inquilino@duoc.cl` | `inquilino1` |

| Rol | Puede |
|---|---|
| Visitante | Ver el catálogo, armar el carrito, registrarse y escribir por Contacto |
| Inquilino | Lo anterior, y reservar, pagar con Webpay, dejar reseñas, y ver Mis reservas y Mis mensajes |
| Anfitrión | Panel de solo lectura: propiedades y reservas |
| Administrador | Todo el panel: resumen, propiedades, reservas, limpiezas, pagos, usuarios (bloqueo y verificación) y mensajes |

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta la app en `http://localhost:5173` |
| `npm test` | Corre las pruebas en modo observación |
| `npm run coverage` | Corre las pruebas una vez y genera el informe de cobertura |
| `npm run lint` | Revisa el código con ESLint |
| `npm run build` | Compila la versión de producción en `dist/` |

## Pruebas

**158 pruebas** en 16 archivos, con **87,7 % de cobertura de líneas**. El backend se simula con `vi.mock`, así que las pruebas no necesitan los microservicios encendidos. Cubren el catálogo y sus filtros, el panel de reserva, las reseñas, los seguros, los pagos con Webpay, las limpiezas, Mis mensajes, el bloqueo de inquilinos y la verificación de anfitriones, los formularios, la navegación por rol, el panel de administración, y la sesión y renovación del token.

## Estructura

```
src/
├── api/          Conexión con el backend (axios), un archivo por microservicio
├── components/   Piezas reutilizables: encabezado, tarjetas, RutaProtegida, EstadoCarga…
├── pages/        Una página por archivo
│   └── admin/    Panel de administración y de anfitrión
├── data/         Tipos, filtros, regiones y el carrito (localStorage)
├── utils/        Permisos por rol, validaciones y formato de precios y fechas
├── test/         Pruebas con Vitest
├── App.jsx       Rutas, permisos y estado compartido (sesión y carrito)
└── main.jsx      Punto de entrada
```

## Equipo

| Integrante | Aporte |
|---|---|
| [Víctor Urra](https://github.com/victorurravalenzuela) | Estructura del proyecto; Inicio, Propiedades, Detalle, Mis reservas, Registro y Login; integración con el backend (cliente axios con renovación del token, sesión y rutas protegidas por rol) |
| [Jhohan Ramírez](https://github.com/jhoramirez-afk) | Nosotros, Blog, Detalle del blog y Contacto |
| Noemí Paillallao | Panel de administración |

## Contexto

Proyecto de la asignatura **DSY1104 Desarrollo Full Stack II** (Duoc UC, 2026). Se construyó en tres etapas:

1. [v1](https://github.com/HomeRentSolutionII/HomeRentSolution-frontend): sitio en HTML, CSS y JavaScript.
2. [v2](https://github.com/HomeRentSolutionII/Proyecto-frontend-2): migración a React con datos locales.
3. **v3 (este repositorio):** integración completa con los microservicios.