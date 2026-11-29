package cl.lacucinanostra.recetas.service;

import cl.lacucinanostra.recetas.dto.RecetaResponse;
import cl.lacucinanostra.recetas.dto.RecetasDTO;
import cl.lacucinanostra.recetas.model.Receta;
import cl.lacucinanostra.recetas.repository.RecetaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class RecetaService {

    private final RecetaRepository repository;

    @Transactional
    public RecetaResponse crear(RecetasDTO dto) {
        log.info("Crear receta nombre={}", dto.nombreReceta());
        Receta r = new Receta();
        aplicar(r, dto);
        return RecetaResponse.de(repository.save(r));
    }

    @Transactional(readOnly = true)
    public List<RecetaResponse> listar() {
        return repository.findAll().stream().map(RecetaResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public RecetaResponse obtener(Long id) {
        return RecetaResponse.de(buscar(id));
    }

    @Transactional
    public RecetaResponse actualizar(Long id, RecetasDTO dto) {
        log.info("Actualizar receta id={}", id);
        Receta r = buscar(id);
        aplicar(r, dto);
        return RecetaResponse.de(repository.save(r));
    }

    @Transactional
    public void eliminar(Long id) {
        log.warn("Eliminar receta id={}", id);
        repository.delete(buscar(id)); // 404 si no existe (deleteById lo ignoraría en silencio)
    }

    private Receta buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("La receta " + id + " no existe."));
    }

    private void aplicar(Receta r, RecetasDTO dto) {
        r.setNombreReceta(dto.nombreReceta().trim());
        r.setIngredientes(dto.ingredientes().trim());
        r.setCalorias(dto.calorias());
        r.setInstrucciones(dto.instrucciones().trim());
    }
}
