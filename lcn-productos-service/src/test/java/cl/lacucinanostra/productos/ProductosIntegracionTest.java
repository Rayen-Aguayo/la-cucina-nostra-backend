package cl.lacucinanostra.productos;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Pruebas de integración del microservicio: catálogo público, roles por JWT e inventario (H2 en memoria). */
@SpringBootTest
@AutoConfigureMockMvc
class ProductosIntegracionTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Value("${app.jwt.secret}") String secreto;

    private static final String PRODUCTO = """
            {"nombre":"Test","categoria":"Cena","ingredientes":"x","precio":1000,"stock":5}""";

    /** Genera un token como lo haría el backend principal. */
    private String token(String secret, String rol, String tipo) {
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder()
                .subject("alguien@correo.cl")
                .claim("rol", rol)
                .claim("type", tipo)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key)
                .compact();
    }

    private String admin() { return "Bearer " + token(secreto, "ADMIN", "access"); }
    private String cliente() { return "Bearer " + token(secreto, "CLIENTE", "access"); }

    private long crearProducto(String body) throws Exception {
        String res = mvc.perform(post("/api/products").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("id").asLong();
    }

    @Test
    void catalogoEsPublicoYTraeLosProductosIniciales() throws Exception {
        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(org.hamcrest.Matchers.greaterThanOrEqualTo(16))));
    }

    @Test
    void filtraPorCategoria() throws Exception {
        mvc.perform(get("/api/products").param("categoria", "Desayuno"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].categoria", org.hamcrest.Matchers.everyItem(
                        org.hamcrest.Matchers.equalTo("Desayuno"))));
    }

    @Test
    void productoInexistenteDa404() throws Exception {
        mvc.perform(get("/api/products/999999")).andExpect(status().isNotFound());
    }

    @Test
    void crearSinTokenDa401() throws Exception {
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenConFirmaAjenaDa401() throws Exception {
        String falso = "Bearer " + token("otro-secreto-distinto-de-mas-de-32-caracteres!", "ADMIN", "access");
        mvc.perform(post("/api/products").header("Authorization", falso)
                        .contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void refreshTokenNoSirveParaAccederDa401() throws Exception {
        String refresh = "Bearer " + token(secreto, "ADMIN", "refresh");
        mvc.perform(post("/api/products").header("Authorization", refresh)
                        .contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void clienteNoPuedeCrearDa403() throws Exception {
        mvc.perform(post("/api/products").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminPuedeCrearActualizarYEliminar() throws Exception {
        long id = crearProducto(PRODUCTO);

        mvc.perform(put("/api/products/" + id).header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"Editado","categoria":"Cena","ingredientes":"x","precio":2000,"stock":7}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Editado"));

        mvc.perform(delete("/api/products/" + id).header("Authorization", admin()))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/products/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void ofertaMayorOIgualAlPrecioDa400() throws Exception {
        mvc.perform(post("/api/products").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombre":"X","categoria":"Cena","ingredientes":"x","precio":1000,"precioOferta":1000,"stock":5}"""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void datosInvalidosDan400ConCampos() throws Exception {
        mvc.perform(post("/api/products").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos").exists());
    }

    @Test
    void reservarDescuentaStockYRechazaSiFalta() throws Exception {
        long id = crearProducto("""
                {"nombre":"Stock","categoria":"Cena","ingredientes":"x","precio":1000,"precioOferta":800,"stock":5}""");

        // Reserva válida: descuenta 2 y entrega el precio vigente (oferta).
        mvc.perform(post("/api/products/stock/reservar").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productoId\":" + id + ",\"cantidad\":2}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].precioUnitario").value(800))
                .andExpect(jsonPath("$[0].stockRestante").value(3));

        // Pedir más de lo que hay: 409 y el stock no cambia.
        mvc.perform(post("/api/products/stock/reservar").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productoId\":" + id + ",\"cantidad\":10}]}"))
                .andExpect(status().isConflict());
        mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.stock").value(3));

        // Liberar devuelve el stock.
        mvc.perform(post("/api/products/stock/liberar").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productoId\":" + id + ",\"cantidad\":2}]}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.stock").value(5));
    }

    @Test
    void reservaEsAtomicaSiUnProductoFalla() throws Exception {
        long id = crearProducto(PRODUCTO);
        // Un producto válido + uno inexistente: ninguno debe descontarse.
        mvc.perform(post("/api/products/stock/reservar").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productoId\":" + id + ",\"cantidad\":1},"
                                + "{\"productoId\":999999,\"cantidad\":1}]}"))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/products/" + id)).andExpect(jsonPath("$.stock").value(5));
    }

    @Test
    void reservarSinTokenDa401() throws Exception {
        mvc.perform(post("/api/products/stock/reservar").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"items\":[{\"productoId\":1,\"cantidad\":1}]}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void soloAdminAjustaStock() throws Exception {
        long id = crearProducto(PRODUCTO);
        mvc.perform(patch("/api/products/" + id + "/stock").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"stock\":50}"))
                .andExpect(status().isForbidden());
        mvc.perform(patch("/api/products/" + id + "/stock").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"stock\":50}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(50));
    }
}
