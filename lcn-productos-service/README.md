# La Cucina Nostra · Microservicio de Productos

Servicio independiente para **catálogo e inventario**.
Java 21 · Spring Boot 3.5 · Spring Data JPA · Spring Security (JWT) · MySQL · Swagger.

| | Backend principal | Este microservicio |
|---|---|---|
| Puerto | 8080 | **8081** |
| Base de datos | `lacucinanostra` | **`lcn_productos`** (propia) |
| Emite tokens JWT | Sí (`/api/auth/*`) | **No**, solo los valida |
| Swagger | :8080/swagger-ui.html | :8081/swagger-ui.html |

## Ejecutar
1. Laragon → iniciar MySQL (root, sin contraseña).
2. **Usar el mismo secreto JWT que el backend principal** (si no, todo token da 401):
   ```bash
   set JWT_SECRET=el-mismo-secreto-de-32-o-mas-caracteres
   mvn spring-boot:run
   ```
3. Primer arranque: crea la base `lcn_productos` y carga los 16 productos del menú.
4. Tests: `mvn test` (H2 en memoria, no toca MySQL).

Variables: `SERVER_PORT`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `SEED_ENABLED`.

## Endpoints
| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/products?categoria=&q=&disponibles=` | Público |
| GET | `/api/products/categories` | Público |
| GET | `/api/products/{id}` | Público |
| POST | `/api/products` | ADMIN |
| PUT / DELETE | `/api/products/{id}` | ADMIN |
| PATCH | `/api/products/{id}/stock` | ADMIN (fija el stock) |
| POST | `/api/products/stock/reservar` | Con sesión. Descuenta stock **atómicamente** y devuelve el precio vigente |
| POST | `/api/products/stock/liberar` | Con sesión. Devuelve stock (pago rechazado / cancelación) |

Códigos: `401` sin token, token vencido, firma inválida o token de refresh · `403` rol insuficiente ·
`400` datos inválidos (con `campos`) · `404` producto inexistente · `409` stock insuficiente.
El formato de error es el mismo del backend principal: `{ status, mensaje, campos?, timestamp }`.

## Cómo valida la seguridad (para la defensa)
- El monolito firma el token (HS256); este servicio lo **verifica con el mismo secreto**: firma, expiración y `type = access`.
- El rol sale del claim `rol` (`ADMIN` / `CLIENTE`). Diferencia con el monolito: aquí **no hay tabla de usuarios**,
  por lo que un cambio de rol se nota recién cuando vence el access token (30 min).
- `@PreAuthorize("hasRole('ADMIN')")` en escritura; sesión `STATELESS`; CORS limitado.
- `reservar` bloquea las filas con `PESSIMISTIC_WRITE` en orden de id (evita interbloqueos) y todo ocurre
  en **una transacción**: si un producto no existe o no alcanza, no se descuenta ninguno.
- El precio lo entrega el servidor (`precioUnitario`), el cliente solo manda `productoId` y `cantidad`.

## Conectarlo al resto del sistema
- **Frontend:** agregar `VITE_PRODUCTS_API_URL=http://localhost:8081/api` y usarlo solo en las llamadas de productos.
  La forma de `ProductoResponse` es idéntica a la actual, no cambia ningún componente.
- **Backend principal:** hoy `OrdenService` lee/descuenta stock directo desde su tabla `productos`.
  Para que este servicio sea el dueño del inventario, `OrdenService` debe llamar a
  `POST /api/products/stock/reservar` (y `/liberar` si el pago falla) reenviando el header `Authorization`,
  y luego se elimina `Producto` del monolito. Mientras tanto ambos catálogos están duplicados.
