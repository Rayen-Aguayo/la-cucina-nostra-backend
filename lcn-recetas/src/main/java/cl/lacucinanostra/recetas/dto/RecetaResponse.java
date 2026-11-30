package cl.lacucinanostra.recetas.dto;

import cl.lacucinanostra.recetas.model.Receta;

public record RecetaResponse(Long id, String nombreReceta, String ingredientes, Integer calorias, String instrucciones) {
    public static RecetaResponse de(Receta r) {
        return new RecetaResponse(r.getId(), r.getNombreReceta(), r.getIngredientes(), r.getCalorias(), r.getInstrucciones());
    }
}
