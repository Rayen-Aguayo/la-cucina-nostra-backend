package cl.lacucinanostra.productos.controller;

import cl.lacucinanostra.productos.dto.ProductoRequest;
import cl.lacucinanostra.productos.dto.ProductoResponse;
import cl.lacucinanostra.productos.dto.StockDtos.AjusteStockRequest;
import cl.lacucinanostra.productos.dto.StockDtos.LineaReservada;
import cl.lacucinanostra.productos.dto.StockDtos.StockRequest;
import cl.lacucinanostra.productos.service.ProductoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
@Tag(name = "Productos", description = "Catálogo e inventario. Leer es público; escribir es solo ADMIN")
public class ProductoController {

    private final ProductoService service;

    @GetMapping
    @Operation(summary = "Lista productos (público). Filtros opcionales: categoria, q, disponibles")
    public List<ProductoResponse> listar(@RequestParam(required = false) String categoria,
                                         @RequestParam(required = false) String q,
                                         @RequestParam(defaultValue = "false") boolean disponibles) {
        return service.listar(categoria, q, disponibles);
    }

    @GetMapping("/categories")
    @Operation(summary = "Lista las categorías existentes (público)")
    public List<String> categorias() {
        return service.categorias();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un producto por id (público)")
    public ProductoResponse obtener(@PathVariable Long id) {
        return service.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crea un producto (ADMIN)")
    public ProductoResponse crear(@Valid @RequestBody ProductoRequest r) {
        return service.crear(r);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Actualiza un producto (ADMIN)")
    public ProductoResponse actualizar(@PathVariable Long id, @Valid @RequestBody ProductoRequest r) {
        return service.actualizar(id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Elimina un producto (ADMIN)")
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }

    // ------------------------------------------------------------------ inventario

    @PatchMapping("/{id}/stock")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Fija el stock de un producto (ADMIN)")
    public ProductoResponse ajustarStock(@PathVariable Long id, @Valid @RequestBody AjusteStockRequest r) {
        return service.ajustarStock(id, r.stock());
    }

    @PostMapping("/stock/reservar")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Descuenta stock de varios productos de forma atómica (requiere sesión). "
            + "Devuelve el precio vigente de cada línea. 409 si falta stock, 404 si un producto no existe.")
    public List<LineaReservada> reservar(@Valid @RequestBody StockRequest r) {
        return service.reservar(r.items());
    }

    @PostMapping("/stock/liberar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Devuelve stock reservado, p. ej. si el pago falla (requiere sesión)")
    public void liberar(@Valid @RequestBody StockRequest r) {
        service.liberar(r.items());
    }
}
