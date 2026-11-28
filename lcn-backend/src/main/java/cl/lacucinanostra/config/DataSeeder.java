package cl.lacucinanostra.config;

import cl.lacucinanostra.dto.ProductoRequest;
import cl.lacucinanostra.model.Rol;
import cl.lacucinanostra.model.Usuario;
import cl.lacucinanostra.repository.ProductoRepository;
import cl.lacucinanostra.repository.UsuarioRepository;
import cl.lacucinanostra.service.ProductoService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.InputStream;

/** Al primer arranque crea el administrador, un cliente de prueba y los 16 productos del menú. */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UsuarioRepository usuarios;
    private final ProductoRepository productos;
    private final ProductoService productoService;
    private final PasswordEncoder encoder;
    private final ObjectMapper mapper;
    private final String adminEmail;
    private final String adminPassword;

    public DataSeeder(UsuarioRepository usuarios, ProductoRepository productos, ProductoService productoService,
                      PasswordEncoder encoder, ObjectMapper mapper,
                      @Value("${app.seed.admin-email}") String adminEmail,
                      @Value("${app.seed.admin-password}") String adminPassword) {
        this.usuarios = usuarios;
        this.productos = productos;
        this.productoService = productoService;
        this.encoder = encoder;
        this.mapper = mapper;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(String... args) throws Exception {
        if (!usuarios.existsByEmailIgnoreCase(adminEmail)) {
            usuarios.save(usuario("Administrador", adminEmail, adminPassword, Rol.ADMIN));
            log.info("Administrador creado: {}", adminEmail);
        }
        if (!usuarios.existsByEmailIgnoreCase("cliente@demo.cl")) {
            usuarios.save(usuario("Cliente Demo", "cliente@demo.cl", "Cliente123", Rol.CLIENTE));
            log.info("Cliente de prueba creado: cliente@demo.cl");
        }
        if (productos.count() == 0) {
            try (InputStream in = new ClassPathResource("seed/productos.json").getInputStream()) {
                ProductoRequest[] lista = mapper.readValue(in, ProductoRequest[].class);
                for (ProductoRequest p : lista) productoService.crear(p);
                log.info("{} productos iniciales cargados", lista.length);
            }
        }
    }

    private Usuario usuario(String nombre, String email, String clave, Rol rol) {
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setEmail(email);
        u.setPassword(encoder.encode(clave));
        u.setRol(rol);
        return u;
    }
}
