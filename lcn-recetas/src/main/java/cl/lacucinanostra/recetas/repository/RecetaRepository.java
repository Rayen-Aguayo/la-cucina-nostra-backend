package cl.lacucinanostra.recetas.repository;

import cl.lacucinanostra.recetas.model.Receta;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecetaRepository extends JpaRepository<Receta, Long> {
}
