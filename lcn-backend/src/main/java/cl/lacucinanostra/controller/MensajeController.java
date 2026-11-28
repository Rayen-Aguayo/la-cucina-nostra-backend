package cl.lacucinanostra.controller;

import cl.lacucinanostra.dto.MensajeDtos.*;
import cl.lacucinanostra.service.MensajeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
@Tag(name = "Mensajes de contacto", description = "Enviar es público; leer y eliminar es solo ADMIN")
public class MensajeController {

    private final MensajeService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Envía un mensaje desde el formulario de contacto (público)")
    public MensajeResponse crear(@Valid @RequestBody MensajeRequest r) {
        return service.crear(r);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Lista los mensajes (ADMIN)")
    public List<MensajeResponse> listar() {
        return service.listar();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Elimina un mensaje (ADMIN)")
    public void eliminar(@PathVariable Long id) {
        service.eliminar(id);
    }
}
