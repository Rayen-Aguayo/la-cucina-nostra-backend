package cl.lacucinanostra.recetas.config;

import cl.lacucinanostra.recetas.dto.RecetasDTO;
import cl.lacucinanostra.recetas.repository.RecetaRepository;
import cl.lacucinanostra.recetas.service.RecetaService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;

/** Con la tabla vacía carga unas recetas de ejemplo (SEED_ENABLED=false lo desactiva). */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final RecetaRepository repository;
    private final RecetaService service;
    private final ObjectMapper mapper;
    private final boolean habilitado;

    public DataSeeder(RecetaRepository repository, RecetaService service, ObjectMapper mapper,
                      @Value("${app.seed.enabled:true}") boolean habilitado) {
        this.repository = repository;
        this.service = service;
        this.mapper = mapper;
        this.habilitado = habilitado;
    }

    @Override
    public void run(String... args) throws Exception {
        if (!habilitado || repository.count() > 0) return;
        try (InputStream in = new ClassPathResource("seed/recetas.json").getInputStream()) {
            RecetasDTO[] lista = mapper.readValue(in, RecetasDTO[].class);
            for (RecetasDTO r : lista) service.crear(r);
            log.info("{} recetas iniciales cargadas", lista.length);
        }
    }
}
