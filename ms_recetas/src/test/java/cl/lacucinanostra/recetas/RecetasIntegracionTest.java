package cl.lacucinanostra.recetas;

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

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Pruebas de integración del microservicio de recetas (H2 en memoria, tokens firmados como los del backend principal). */
@SpringBootTest
@AutoConfigureMockMvc
class RecetasIntegracionTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Value("${app.jwt.secret}") String secreto;

    private static final String RECETA = """
            {"nombreReceta":"Gnocchi","ingredientes":"Papa, harina, huevo","calorias":380,"instrucciones":"Cocer, amasar y hervir."}""";

    private String token(String secret, String rol, String tipo) {
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        return "Bearer " + Jwts.builder()
                .subject("alguien@correo.cl").claim("rol", rol).claim("type", tipo)
                .issuedAt(new Date()).expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key).compact();
    }

    private String admin() { return token(secreto, "ADMIN", "access"); }
    private String cliente() { return token(secreto, "CLIENTE", "access"); }

    private long crear() throws Exception {
        String res = mvc.perform(post("/api/v1/recetas").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content(RECETA))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("data").get("id").asLong();
    }

    @Test
    void sinTokenDa401() throws Exception {
        mvc.perform(get("/api/v1/recetas")).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenConFirmaAjenaOdeRefreshDa401() throws Exception {
        mvc.perform(get("/api/v1/recetas")
                        .header("Authorization", token("otro-secreto-distinto-de-mas-de-32-caracteres!", "ADMIN", "access")))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/recetas").header("Authorization", token(secreto, "ADMIN", "refresh")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void clienteConSesionPuedeLeerLasRecetasIniciales() throws Exception {
        mvc.perform(get("/api/v1/recetas").header("Authorization", cliente()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data", hasSize(greaterThanOrEqualTo(4))));
    }

    @Test
    void recetaInexistenteDa404() throws Exception {
        mvc.perform(get("/api/v1/recetas/999999").header("Authorization", cliente()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void rutaInexistenteDa404yNoDa500() throws Exception {
        mvc.perform(get("/api/v1/nada").header("Authorization", cliente()))
                .andExpect(status().isNotFound());
    }

    @Test
    void clienteNoPuedeCrearDa403() throws Exception {
        mvc.perform(post("/api/v1/recetas").header("Authorization", cliente())
                        .contentType(MediaType.APPLICATION_JSON).content(RECETA))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void adminCreaActualizaYElimina() throws Exception {
        long id = crear();

        mvc.perform(put("/api/v1/recetas/" + id).header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nombreReceta":"Gnocchi al pesto","ingredientes":"Papa, harina, pesto","calorias":420,"instrucciones":"Cocer y mezclar."}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.nombreReceta").value("Gnocchi al pesto"));

        mvc.perform(delete("/api/v1/recetas/" + id).header("Authorization", admin()))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/recetas/" + id).header("Authorization", cliente()))
                .andExpect(status().isNotFound());
        // Eliminar algo que ya no existe: 404 (antes se ignoraba en silencio).
        mvc.perform(delete("/api/v1/recetas/" + id).header("Authorization", admin()))
                .andExpect(status().isNotFound());
    }

    @Test
    void datosInvalidosDan400ConElDetalleDeCadaCampo() throws Exception {
        mvc.perform(post("/api/v1/recetas").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombreReceta\":\"\",\"calorias\":-5}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.nombreReceta").exists())
                .andExpect(jsonPath("$.error.ingredientes").exists())
                .andExpect(jsonPath("$.error.calorias").exists())
                .andExpect(jsonPath("$.error.instrucciones").exists());
    }

    @Test
    void jsonRotoDa400() throws Exception {
        mvc.perform(post("/api/v1/recetas").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content("{no es json"))
                .andExpect(status().isBadRequest());
    }
}
