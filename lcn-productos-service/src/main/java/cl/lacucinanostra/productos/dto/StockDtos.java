package cl.lacucinanostra.productos.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.List;

/** DTOs de las operaciones de inventario. */
public final class StockDtos {

    private StockDtos() {}

    /** Fija el stock a un valor absoluto (ajuste manual del administrador). */
    public record AjusteStockRequest(@NotNull @Min(0) Integer stock) {}

    public record ItemStock(@NotNull Long productoId, @NotNull @Min(1) Integer cantidad) {}

    /** Reservar o liberar varios productos en una sola operación. */
    public record StockRequest(@NotEmpty @Valid List<ItemStock> items) {}

    /** Línea reservada: el servicio entrega el precio vigente para que quien compra no confíe en el cliente. */
    public record LineaReservada(Long productoId, String nombre, BigDecimal precioUnitario,
                                 Integer cantidad, Integer stockRestante) {}
}
