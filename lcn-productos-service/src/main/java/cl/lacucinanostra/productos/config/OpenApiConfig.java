package cl.lacucinanostra.productos.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI productosOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("La Cucina Nostra - Microservicio de Productos")
                        .version("1.0.0")
                        .description("Catálogo e inventario. Valida el JWT emitido por el backend principal "
                                + "(botón Authorize: pega el accessToken obtenido en /api/auth/login del puerto 8080)."))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
                .components(new Components().addSecuritySchemes("bearerAuth",
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")));
    }
}
