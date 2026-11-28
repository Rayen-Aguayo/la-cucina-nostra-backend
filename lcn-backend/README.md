# La Cucina Nostra API (Spring Boot + MySQL de Laragon + JWT)

Backend REST para el frontend React de la tienda.
Java 21 · Spring Boot 3.5 · Spring Data JPA · Spring Security + JWT · MySQL · Swagger (springdoc)

## 1. Qué hace Laragon y qué no
Laragon **no ejecuta Java**. Aquí se usa solo para:
- **MySQL** (la base de datos de la API) y **HeidiSQL** (ver tablas y datos).
- Terminal, Git y Node (para el frontend React).

Apache/Nginx/PHP de Laragon no se usan. Para el backend necesitas además:
- **JDK 21** (Temurin: https://adoptium.net) y la variable `JAVA_HOME`.
- **Maven 3.9+** o un IDE que lo incluya (IntelliJ IDEA lo trae).

## 2. Preparar la base de datos
1. Abre Laragon → **Iniciar todo** (basta con MySQL).
2. Usuario `root` y contraseña vacía (valores por defecto de Laragon).
3. No hace falta crear nada: la URL incluye `createDatabaseIfNotExist=true`, por lo que se crea la base `lacucinanostra` sola, y las tablas las crea Hibernate (`ddl-auto=update`).
4. Si tu root tiene contraseña: `set DB_PASSWORD=tu_clave` (CMD) antes de ejecutar.
5. Si el puerto 8080 está ocupado: `set SERVER_PORT=8081`.

## 3. Ejecutar
```bash
mvn spring-boot:run
```
- API:      http://localhost:8080/api
- Swagger:  http://localhost:8080/swagger-ui.html  (botón **Authorize**: pega el `accessToken`)
- Tests:    `mvn test` (usan H2 en memoria, no tocan tu MySQL)

En el primer arranque se cargan solos: los 16 productos del menú y dos cuentas.

| Rol | Correo | Contraseña |
|---|---|---|
| ADMIN | admin@lacucinanostra.cl | Admin123 |
| CLIENTE | cliente@demo.cl | Cliente123 |

## 4. Endpoints
| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/register` | Público (siempre crea CLIENTE) |
| POST | `/api/auth/login` | Público → access + refresh token |
| POST | `/api/auth/refresh` | Público (con refresh token) → par nuevo |
| GET / PUT | `/api/auth/me` | Autenticado (ver / editar perfil) |
| PUT | `/api/auth/me/password` | Autenticado |
| GET | `/api/products`, `/api/products/{id}` | Público |
| POST / PUT / DELETE | `/api/products[/{id}]` | ADMIN |
| POST | `/api/orders` | Autenticado (valida stock, calcula total, simula pago) |
| GET | `/api/orders/mine` | Autenticado |
| GET | `/api/orders/{id}` | Dueño o ADMIN |
| GET | `/api/orders` · PATCH `/api/orders/{id}/estado` | ADMIN |
| GET / PUT / DELETE | `/api/users[/{id}]` | ADMIN |
| POST | `/api/messages` | Público (formulario de contacto) |
| GET / DELETE | `/api/messages[/{id}]` | ADMIN |

Códigos: `401` sin token o token vencido · `403` rol insuficiente · `400` datos inválidos (con `campos`) · `409` conflicto (correo repetido, sin stock).

## 5. Seguridad (para la defensa)
- Contraseñas con **BCrypt**; nunca se devuelven.
- **Access token** 30 min + **refresh token** 7 días (firmados HS256, secreto en `JWT_SECRET`). El refresh se rota en cada renovación.
- `JwtAuthFilter` verifica el token y toma el **rol desde la base de datos**, no desde el token.
- Roles con `@PreAuthorize("hasRole('ADMIN')")` + reglas en `SecurityConfig`. Sesión `STATELESS`.
- El **precio y el total los calcula el servidor**; el cliente solo envía `productoId` y `cantidad`.
- Compra en **una transacción** con bloqueo de fila (`PESSIMISTIC_WRITE`) para no vender stock de más.
- El administrador principal no puede eliminarse ni perder su rol.
- CORS limitado a `CORS_ALLOWED_ORIGINS` (por defecto `http://localhost:5173`).
- En producción define `JWT_SECRET` (32+ caracteres aleatorios).

## 6. Conectar el frontend React
1. Archivo `.env` en el frontend: `VITE_API_URL=http://localhost:8080/api`
2. Interceptor en `src/services/api.js` (agrega el token y renueva si recibe 401):
```js
http.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('lcn_access');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});
```
3. `AuthContext`: guardar `accessToken` y `refreshToken` al hacer login; al recargar la página llamar a `GET /auth/me` para restaurar la sesión.
4. Roles del backend son `ADMIN` y `CLIENTE` (mayúsculas); en el front hoy son `admin` y `cliente`.
5. Quitar el fallback silencioso a `db.js` en `getProductos`.
6. `/comprar` ahora exige sesión: envolver la ruta con `<RutaProtegida>`.

## 7. Estructura
```
controller/  endpoints REST (+ anotaciones Swagger)
service/     lógica de negocio y transacciones
repository/  Spring Data JPA
model/       entidades JPA (Usuario, Producto, Orden, OrdenItem, Mensaje)
dto/         requests/responses (la entidad nunca sale directo)
security/    JwtService y JwtAuthFilter
config/      SecurityConfig, OpenApiConfig, DataSeeder
exception/   respuestas de error uniformes
```
