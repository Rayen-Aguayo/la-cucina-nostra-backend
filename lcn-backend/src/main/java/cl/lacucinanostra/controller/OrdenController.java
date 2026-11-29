package cl.lacucinanostra.controller;

import cl.lacucinanostra.dto.OrdenDtos.*;
import cl.lacucinanostra.service.OrdenService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Tag(name = "Órdenes", description = "Compras. Requiere sesión iniciada")
public class OrdenController {

    private final OrdenService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea una orden: valida stock, calcula el total, simula el pago y descuenta stock")
    public OrdenResponse crear(@Valid @RequestBody OrdenRequest r, Authentication auth) {
        return service.crear(r, auth.getName());
    }

    @GetMapping("/mine")
    @Operation(summary = "Órdenes del usuario autenticado")
    public List<OrdenResponse> mias(Authentication auth) {
        return service.listarMias(auth.getName());
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Todas las órdenes (ADMIN)")
    public List<OrdenResponse> todas() {
        return service.listarTodas();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalle de una orden (dueño o ADMIN)")
    public OrdenResponse obtener(@PathVariable Long id, Authentication auth) {
        return service.obtener(id, auth);
    }

    @PostMapping("/{id}/reintentar-pago")
    @Operation(summary = "Reintenta el pago de una orden RECHAZADA propia (vuelve a validar el stock)")
    public OrdenResponse reintentarPago(@PathVariable Long id, Authentication auth) {
        return service.reintentarPago(id, auth);
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cambia el estado de una orden (ADMIN)")
    public OrdenResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody EstadoRequest r) {
        return service.cambiarEstado(id, r.estado());
    }
}
