package cl.lacucinanostra.recetas.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Cuerpo de POST y PUT. */
public record RecetasDTO(
        @NotBlank(message = "El nombre de la receta es obligatorio")
        @Size(max = 120, message = "El nombre no puede superar los 120 caracteres")
        String nombreReceta,

        @NotBlank(message = "Los ingredientes son obligatorios")
        String ingredientes,

        @NotNull(message = "Las calorías son obligatorias")
        @Min(value = 0, message = "Las calorías no pueden ser negativas")
        Integer calorias,

        @NotBlank(message = "Las instrucciones son obligatorias")
        String instrucciones) {
}
