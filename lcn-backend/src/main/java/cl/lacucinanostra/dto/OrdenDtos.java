package cl.lacucinanostra.dto;

import cl.lacucinanostra.model.EstadoOrden;
import cl.lacucinanostra.model.Orden;
import cl.lacucinanostra.model.OrdenItem;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class OrdenDtos {

    private OrdenDtos() {}

    public record Cliente(
            @NotBlank @Size(max = 100) String nombre,
            @NotBlank @Size(max = 100) String apellidos,
            @NotBlank @Email @Size(max = 150) String email) {}

    public record Direccion(
            @NotBlank @Size(max = 150) String calle,
            @Size(max = 50) String departamento,
            @NotBlank @Size(max = 100) String region,
            @NotBlank @Size(max = 100) String comuna,
            @Size(max = 500) String indicaciones) {}

    /** Solo viaja el id y la cantidad: el precio SIEMPRE lo calcula el servidor. */
    public record ItemRequest(@NotNull Long productoId, @NotNull @Min(1) @Max(99) Integer cantidad) {}

    public record OrdenRequest(
            @NotNull @Valid Cliente cliente,
            @NotNull @Valid Direccion direccion,
            @NotEmpty @Valid List<ItemRequest> items) {}

    public record EstadoRequest(@NotNull EstadoOrden estado) {}

    public record ItemResponse(Long productoId, String nombre, String imagen,
                               BigDecimal precio, Integer cantidad, BigDecimal subtotal) {
        static ItemResponse de(OrdenItem i) {
            return new ItemResponse(i.getProductoId(), i.getNombre(), i.getImagen(),
                    i.getPrecio(), i.getCantidad(), i.getSubtotal());
        }
    }

    public record OrdenResponse(Long id, String numero, String codigo, LocalDateTime fecha,
                                EstadoOrden estado, Cliente cliente, Direccion direccion,
                                List<ItemResponse> items, BigDecimal total, Long usuarioId) {
        public static OrdenResponse de(Orden o) {
            return new OrdenResponse(o.getId(), o.getNumero(), o.getCodigo(), o.getFecha(), o.getEstado(),
                    new Cliente(o.getClienteNombre(), o.getClienteApellidos(), o.getClienteEmail()),
                    new Direccion(o.getCalle(), o.getDepartamento(), o.getRegion(), o.getComuna(), o.getIndicaciones()),
                    o.getItems().stream().map(ItemResponse::de).toList(),
                    o.getTotal(), o.getUsuario() == null ? null : o.getUsuario().getId());
        }
    }
}
