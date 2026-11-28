package cl.lacucinanostra.productos.config;

import cl.lacucinanostra.productos.dto.ProductoRequest;
import cl.lacucinanostra.productos.repository.ProductoRepository;
import cl.lacucinanostra.productos.service.ProductoService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;

/** Al primer arranque (tabla vacía) carga los 16 productos del menú. */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final ProductoRepository productos;
    private final ProductoService service;
    private final ObjectMapper mapper;
    private final boolean habilitado;

    public DataSeeder(ProductoRepository productos, ProductoService service, ObjectMapper mapper,
                      @Value("${app.seed.enabled:true}") boolean habilitado) {
        this.productos = productos;
        this.service = service;
        this.mapper = mapper;
        this.habilitado = habilitado;
    }

    @Override
    public void run(String... args) throws Exception {
        if (!habilitado || productos.count() > 0) return;
        try (InputStream in = new ClassPathResource("seed/productos.json").getInputStream()) {
            ProductoRequest[] lista = mapper.readValue(in, ProductoRequest[].class);
            for (ProductoRequest p : lista) service.crear(p);
            log.info("{} productos iniciales cargados", lista.length);
        }
    }
}
