package cl.lacucinanostra;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Pruebas de integración: autenticación JWT y restricciones por rol (usa H2 en memoria). */
@SpringBootTest
@AutoConfigureMockMvc
class SeguridadIntegracionTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private static final String PRODUCTO = """
            {"nombre":"Test","categoria":"Cena","ingredientes":"x","precio":1000,"stock":5}""";

    private String token(String email, String clave) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + clave + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode n = json.readTree(body);
        return n.get("accessToken").asText();
    }

    @Test
    void catalogoEsPublico() throws Exception {
        mvc.perform(get("/api/products")).andExpect(status().isOk());
    }

    @Test
    void loginConClaveIncorrectaDa401() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@lacucinanostra.cl\",\"password\":\"mala\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void crearProductoSinTokenDa401() throws Exception {
        mvc.perform(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void clienteNoPuedeCrearProductos() throws Exception {
        String t = token("cliente@demo.cl", "Cliente123");
        mvc.perform(post("/api/products").header("Authorization", "Bearer " + t)
                        .contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminPuedeCrearProductos() throws Exception {
        String t = token("admin@lacucinanostra.cl", "Admin123");
        mvc.perform(post("/api/products").header("Authorization", "Bearer " + t)
                        .contentType(MediaType.APPLICATION_JSON).content(PRODUCTO))
                .andExpect(status().isCreated());
    }

    @Test
    void meDevuelveElUsuarioDelToken() throws Exception {
        String t = token("cliente@demo.cl", "Cliente123");
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + t))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rol").value("CLIENTE"));
    }
}
