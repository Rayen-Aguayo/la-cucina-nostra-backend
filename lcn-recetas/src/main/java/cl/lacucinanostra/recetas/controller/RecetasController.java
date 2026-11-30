package cl.lacucinanostra.recetas.controller;

import cl.lacucinanostra.recetas.dto.ApiResponse;
import cl.lacucinanostra.recetas.dto.RecetaResponse;
import cl.lacucinanostra.recetas.dto.RecetasDTO;
import cl.lacucinanostra.recetas.service.RecetaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Recetas", description = "Leer: cualquier usuario con sesión. Crear, editar y eliminar: solo ADMIN")
@RestController
@RequestMapping("/api/v1/recetas")
@RequiredArgsConstructor
public class RecetasController {

    private final RecetaService service;

    @Operation(summary = "Lista las recetas (requiere sesión). 401 sin token válido")
    @GetMapping
    public ResponseEntity<ApiResponse<List<RecetaResponse>>> listar() {
        return ResponseEntity.ok(ApiResponse.ok("Listado obtenido", service.listar()));
    }

    @Operation(summary = "Obtiene una receta por id (requiere sesión). 404 si no existe")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<RecetaResponse>> obtener(
            @Parameter(description = "Identificador de la receta", example = "1") @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Receta obtenida", service.obtener(id)));
    }

    @Operation(summary = "Crea una receta (ADMIN). 400 datos inválidos, 401 sin token, 403 sin permiso")
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ApiResponse<RecetaResponse>> crear(@Valid @RequestBody RecetasDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Receta creada", service.crear(dto)));
    }

    @Operation(summary = "Actualiza una receta (ADMIN). 404 si no existe")
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<RecetaResponse>> actualizar(
            @Parameter(description = "Identificador de la receta", example = "1") @PathVariable Long id,
            @Valid @RequestBody RecetasDTO dto) {
        return ResponseEntity.ok(ApiResponse.ok("Receta actualizada", service.actualizar(id, dto)));
    }

    @Operation(summary = "Elimina una receta (ADMIN). 404 si no existe")
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> eliminar(
            @Parameter(description = "Identificador de la receta", example = "1") @PathVariable Long id) {
        service.eliminar(id);
        return ResponseEntity.ok(ApiResponse.ok("Receta eliminada", null));
    }
}
