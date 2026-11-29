# La Cucina Nostra · Backend (API principal + microservicios de Productos y Recetas)

Backend REST para el frontend React de la tienda, dividido en tres servicios Spring Boot independientes.
Java 21 · Spring Boot 3.5 · Spring Data JPA · Spring Security + JWT · MySQL · Swagger (springdoc)

## 1. Arquitectura

| | API principal (`lcn-backend`) | Productos (`lcn-productos-service`) | Recetas (`ms_recetas`) |
|---|---|---|---|
| Responsabilidad | Autenticación, usuarios, órdenes, mensajes (y hoy también productos) | Catálogo e inventario | Recetas de la casa |
| Puerto | 8080 | **8081** | **8082** |
| Base de datos | `lacucinanostra` | **`lcn_productos`** | **`lcn_recetas`** |
| Emite tokens JWT | Sí (`/api/auth/*`) | **No**, solo los valida | **No**, solo los valida |
| Swagger | :8080/swagger-ui.html | :8081/swagger-ui.html | :8082/swagger-ui.html |

```
React (5173) ──► API principal (8080)  ── login, órdenes, usuarios, mensajes
            ├──► Productos   (8081)  ── catálogo, stock
            └──► Recetas     (8082)  ── recetas
                       ▲
        los tres validan el mismo JWT (mismo JWT_SECRET)
```

> **Importante:** los tres servicios deben usar el **mismo `JWT_SECRET`** (32+ caracteres). Si difiere, los microservicios responden 401 a todos los tokens.

## 2. Qué hace Laragon y qué no
Laragon **no ejecuta Java**. Se usa solo para:
- **MySQL** (las bases de datos de ambos servicios) y **HeidiSQL** (ver tablas y datos).
- Terminal, Git y Node (para el frontend React).

Apache/Nginx/PHP de Laragon no se usan. Para los backends necesitas además:
- **JDK 21** (Temurin: https://adoptium.net) y la variable `JAVA_HOME`.
- **Maven 3.9+** o un IDE que lo incluya (IntelliJ IDEA lo trae).

## 3. Preparar la base de datos
1. Abre Laragon → **Iniciar todo** (basta con MySQL).
2. Usuario `root` y contraseña vacía (valores por defecto de Laragon).
3. No hace falta crear nada: las URLs incluyen `createDatabaseIfNotExist=true`, por lo que se crean solas `lacucinanostra`, `lcn_productos` y `lcn_recetas`, y las tablas las crea Hibernate (`ddl-auto=update`).
4. Si tu root tiene contraseña: `set DB_PASSWORD=tu_clave` (CMD) antes de ejecutar.
5. Si un puerto está ocupado: `set SERVER_PORT=8082` (o el que prefieras).

## 4. Ejecutar
Abre una terminal por servicio, con el mismo secreto en ambas:

```bash
# Terminal 1 · API principal (8080)
cd lcn-backend
set JWT_SECRET=un-secreto-largo-de-32-o-mas-caracteres
mvn spring-boot:run

# Terminal 2 · Productos (8081)
cd lcn-productos-service
set JWT_SECRET=un-secreto-largo-de-32-o-mas-caracteres
mvn spring-boot:run

# Terminal 3 · Recetas (8082)
cd ms_recetas
set JWT_SECRET=un-secreto-largo-de-32-o-mas-caracteres
mvn spring-boot:run
```

- **Tests:** `mvn test` dentro de cada proyecto (usan H2 en memoria, no tocan tu MySQL).
- En el primer arranque se cargan solos: los 16 productos del menú en cada base de productos, 4 recetas de ejemplo y, en la API principal, dos cuentas:

| Rol | Correo | Contraseña |
|---|---|---|
| ADMIN | admin@lacucinanostra.cl | Admin123 |
| CLIENTE | cliente@demo.cl | Cliente123 |

- **Swagger:** botón **Authorize** → pega el `accessToken` obtenido en `POST /api/auth/login` (8080). Sirve para ambos servicios.
- Pruebas rápidas: `requests.http` en cada proyecto (extensión REST Client de VS Code o panel HTTP de IntelliJ).

### Variables de entorno
| Variable | Servicio | Por defecto |
|---|---|---|
| `JWT_SECRET` | todos | valor de ejemplo (**cámbialo**, 32+ caracteres) |
| `SERVER_PORT` | todos | 8080 / 8081 / 8082 |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | ambos | MySQL local de Laragon |
| `CORS_ALLOWED_ORIGINS` | ambos | `http://localhost:5173` |
| `SHOW_SQL` | ambos | `false` |
| `JWT_ACCESS_MINUTES`, `JWT_REFRESH_DAYS` | principal | 30 / 7 |
| `PAGO_PROBABILIDAD_EXITO` | principal | 0.8 |
| `SEED_ENABLED` | productos y recetas | `true` |

## 5. Endpoints

### 5.1 API principal · `http://localhost:8080/api`
| Método | Ruta | Acceso |
|---|---|---|
| POST | `/auth/register` | Público (siempre crea CLIENTE) |
| POST | `/auth/login` | Público → access + refresh token |
| POST | `/auth/refresh` | Público (con refresh token) → par nuevo |
| GET / PUT | `/auth/me` | Autenticado (ver / editar perfil) |
| PUT | `/auth/me/password` | Autenticado |
| GET | `/products`, `/products/{id}` | Público |
| POST / PUT / DELETE | `/products[/{id}]` | ADMIN |
| POST | `/orders` | Autenticado (valida stock, calcula total, simula pago) |
| GET | `/orders/mine` | Autenticado |
| GET | `/orders/{id}` | Dueño o ADMIN |
| GET | `/orders` · PATCH `/orders/{id}/estado` | ADMIN |
| GET / PUT / DELETE | `/users[/{id}]` | ADMIN |
| POST | `/messages` | Público (formulario de contacto) |
| GET / DELETE | `/messages[/{id}]` | ADMIN |

### 5.2 Microservicio de productos · `http://localhost:8081/api`
| Método | Ruta | Acceso |
|---|---|---|
| GET | `/products?categoria=&q=&disponibles=` | Público |
| GET | `/products/categories` | Público |
| GET | `/products/{id}` | Público |
| POST | `/products` | ADMIN |
| PUT / DELETE | `/products/{id}` | ADMIN |
| PATCH | `/products/{id}/stock` | ADMIN (fija el stock) |
| POST | `/products/stock/reservar` | Con sesión. Descuenta stock **atómicamente** y devuelve el precio vigente |
| POST | `/products/stock/liberar` | Con sesión. Devuelve stock (pago rechazado / cancelación) |

### 5.3 Microservicio de recetas · `http://localhost:8082/api/v1`
| Método | Ruta | Acceso |
|---|---|---|
| GET | `/recetas` | Con sesión (ADMIN o CLIENTE) |
| GET | `/recetas/{id}` | Con sesión |
| POST | `/recetas` | ADMIN |
| PUT / DELETE | `/recetas/{id}` | ADMIN |

Respuestas con el formato `{ success, message, data, error }`. Campos de una receta: `nombreReceta`, `ingredientes`, `calorias`, `instrucciones`.

### Códigos de respuesta (todos los servicios)
`401` sin token, token vencido, firma inválida o token de refresh · `403` rol insuficiente · `400` datos inválidos · `404` no existe · `409` conflicto (correo repetido, sin stock).
Formato de error: `{ status, mensaje, campos?, timestamp }` en la API principal y productos; `{ success, message, error }` en recetas.

## 6. Seguridad (para la defensa)

**Común**
- Tokens HS256: **access** 30 min (se envía en cada petición) y **refresh** 7 días (solo sirve para renovar). Solo el token de tipo `access` da acceso.
- Roles `ADMIN` y `CLIENTE` con `@PreAuthorize("hasRole('ADMIN')")` + reglas en `SecurityConfig`. Sesión `STATELESS`, CSRF desactivado (no hay cookies de sesión).
- CORS limitado a `CORS_ALLOWED_ORIGINS`.
- En producción define `JWT_SECRET` (32+ caracteres aleatorios).

**API principal**
- Contraseñas con **BCrypt**; nunca se devuelven.
- El refresh token se rota en cada renovación.
- `JwtAuthFilter` verifica el token y toma el **rol desde la base de datos**, no desde el token: un cambio de rol o la eliminación de una cuenta surten efecto de inmediato.
- El **precio y el total los calcula el servidor**; el cliente solo envía `productoId` y `cantidad`.
- Compra en **una transacción** con bloqueo de fila (`PESSIMISTIC_WRITE`) para no vender stock de más.
- El administrador principal no puede eliminarse ni perder su rol.

**Microservicios de productos y recetas**
- No emite tokens: **verifica con el mismo secreto** la firma, la expiración y `type = access`.
- El rol sale del claim `rol` (`ADMIN` / `CLIENTE`). Como no tienen tabla de usuarios, un cambio de rol se nota recién cuando vence el access token (30 min).
- (Productos) `reservar` bloquea las filas con `PESSIMISTIC_WRITE` **en orden de id** (evita interbloqueos) y todo ocurre en una transacción: si un producto no existe o no alcanza, no se descuenta ninguno.
- (Productos) El precio lo entrega el servidor (`precioUnitario`); el cliente solo manda `productoId` y `cantidad`.
- (Recetas) Leer exige sesión; crear, editar y eliminar exigen ADMIN. Cada error responde con su código (404 si no existe, 403 sin permiso), nunca un 500 genérico.

## 7. Conectar el frontend React
1. Archivo `.env` en el frontend:
   ```
   VITE_API_URL=http://localhost:8080/api
   VITE_PRODUCTS_API_URL=http://localhost:8081/api
   ```
   Usa `VITE_PRODUCTS_API_URL` solo en las llamadas de productos; la forma de la respuesta es idéntica a la actual.
2. Interceptor en `src/services/api.js` (agrega el token y renueva si recibe 401):
   ```js
   http.interceptors.request.use((cfg) => {
     const t = localStorage.getItem('lcn_access');
     if (t) cfg.headers.Authorization = `Bearer ${t}`;
     return cfg;
   });
   ```
   El mismo token sirve para los dos servicios.
3. `AuthContext`: guardar `accessToken` y `refreshToken` al hacer login; al recargar la página llamar a `GET /auth/me` (8080) para restaurar la sesión.
4. Los roles del backend son `ADMIN` y `CLIENTE` (mayúsculas); en el front hoy son `admin` y `cliente`.
5. Quitar el fallback silencioso a `db.js` en `getProductos`.
6. `/comprar` exige sesión: envolver la ruta con `<RutaProtegida>`.

## 8. Estado actual y siguiente paso
Hoy `OrdenService` (API principal) todavía lee y descuenta stock desde **su propia** tabla `productos`, por lo que existen dos catálogos duplicados. Para que el microservicio sea el dueño del inventario:
1. `OrdenService` llama a `POST /api/products/stock/reservar` (y a `/liberar` si el pago falla), reenviando el header `Authorization`.
2. Se elimina `Producto` y sus endpoints del monolito.
3. El frontend usa solo `VITE_PRODUCTS_API_URL` para el catálogo.

## 9. Estructura
```
lcn-backend/                         (puerto 8080)
  controller/  endpoints REST (+ anotaciones Swagger)
  service/     lógica de negocio y transacciones
  repository/  Spring Data JPA
  model/       entidades JPA (Usuario, Producto, Orden, OrdenItem, Mensaje)
  dto/         requests/responses (la entidad nunca sale directo)
  security/    JwtService y JwtAuthFilter
  config/      SecurityConfig, OpenApiConfig, DataSeeder
  exception/   respuestas de error uniformes

ms_recetas/                          (puerto 8082)
  controller/  RecetasController (CRUD, /api/v1/recetas)
  service/     RecetaService
  repository/  RecetaRepository
  model/       Receta
  dto/         RecetasDTO, RecetaResponse, ApiResponse
  security/    JwtVerifier y JwtAuthFilter (solo validan)
  config/      SecurityConfig, OpenApiConfig, DataSeeder
  exception/   GlobalExceptionHandler (404, 403, 400, 500 con su código)

lcn-productos-service/               (puerto 8081)
  controller/  ProductoController (catálogo + inventario)
  service/     ProductoService (reglas de oferta, reservar/liberar stock)
  repository/  ProductoRepository (bloqueo de fila)
  model/       Producto
  dto/         ProductoRequest/Response, StockDtos
  security/    JwtVerifier y JwtAuthFilter (solo validan)
  config/      SecurityConfig, OpenApiConfig, DataSeeder
  exception/   mismo formato de error que el monolito
```
