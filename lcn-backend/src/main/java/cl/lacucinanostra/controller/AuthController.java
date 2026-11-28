package cl.lacucinanostra.controller;

import cl.lacucinanostra.dto.AuthDtos.*;
import cl.lacucinanostra.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Autenticación", description = "Registro, login, renovación de token y perfil")
public class AuthController {

    private final AuthService service;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra una cuenta CLIENTE y devuelve los tokens")
    public AuthResponse registrar(@Valid @RequestBody RegisterRequest r) {
        return service.registrar(r);
    }

    @PostMapping("/login")
    @Operation(summary = "Inicia sesión y devuelve access + refresh token")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) {
        return service.login(r);
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renueva el par de tokens usando el refresh token")
    public AuthResponse renovar(@Valid @RequestBody RefreshRequest r) {
        return service.renovar(r);
    }

    @GetMapping("/me")
    @Operation(summary = "Datos del usuario autenticado (el frontend lo usa al recargar la página)")
    public UsuarioResponse me(Authentication auth) {
        return service.perfil(auth.getName());
    }

    @PutMapping("/me")
    @Operation(summary = "Edita el perfil propio")
    public UsuarioResponse actualizarPerfil(Authentication auth, @Valid @RequestBody PerfilRequest r) {
        return service.actualizarPerfil(auth.getName(), r);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cambia la contraseña propia")
    public void cambiarPassword(Authentication auth, @Valid @RequestBody CambiarPasswordRequest r) {
        service.cambiarPassword(auth.getName(), r);
    }
}
