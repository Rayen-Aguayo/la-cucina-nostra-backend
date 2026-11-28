package cl.lacucinanostra.productos.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record ProductoRequest(
        @NotBlank @Size(max = 100) String nombre,
        @NotBlank @Size(max = 40) String categoria,
        @NotBlank String ingredientes,
        @NotNull @DecimalMin("0.0") BigDecimal precio,
        @DecimalMin("0.0") BigDecimal precioOferta,
        String imagen,
        String descripcion,
        @Size(max = 100) String porcion,
        @Min(0) Integer tiempo,
        @Min(0) Integer calorias,
        List<String> alergenos,
        List<String> etiquetas,
        @NotNull @Min(0) Integer stock) {
}
