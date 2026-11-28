package cl.lacucinanostra.productos.dto;

import cl.lacucinanostra.productos.model.Producto;

import java.math.BigDecimal;
import java.util.List;

public record ProductoResponse(
        Long id, String nombre, String categoria, String ingredientes,
        BigDecimal precio, BigDecimal precioOferta, String imagen, String descripcion,
        String porcion, Integer tiempo, Integer calorias,
        List<String> alergenos, List<String> etiquetas, Integer stock) {

    public static ProductoResponse de(Producto p) {
        return new ProductoResponse(p.getId(), p.getNombre(), p.getCategoria(), p.getIngredientes(),
                p.getPrecio(), p.getPrecioOferta(), p.getImagen(), p.getDescripcion(),
                p.getPorcion(), p.getTiempo(), p.getCalorias(),
                List.copyOf(p.getAlergenos()), List.copyOf(p.getEtiquetas()), p.getStock());
    }
}
