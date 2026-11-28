package cl.lacucinanostra.dto;

import cl.lacucinanostra.model.Rol;
import cl.lacucinanostra.model.Usuario;
import jakarta.validation.constraints.*;

/** DTOs de autenticación y de cuentas de usuario. */
public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 100) String nombre,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @Size(max = 20) String telefono,
            @Size(max = 100) String region,
            @Size(max = 100) String comuna) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record CambiarPasswordRequest(
            @NotBlank String passwordActual,
            @NotBlank @Size(min = 8, max = 100) String passwordNueva) {}

    /** Datos que el propio usuario puede editar en su perfil (el correo y el rol no). */
    public record PerfilRequest(
            @NotBlank @Size(min = 2, max = 100) String nombre,
            @Size(max = 20) String telefono,
            @Size(max = 100) String region,
            @Size(max = 100) String comuna) {}

    /** Edición hecha por un administrador. */
    public record UsuarioAdminRequest(
            @NotBlank @Size(min = 2, max = 100) String nombre,
            @Size(max = 20) String telefono,
            @Size(max = 100) String region,
            @Size(max = 100) String comuna,
            @NotNull Rol rol) {}

    public record UsuarioResponse(Long id, String nombre, String email, String telefono,
                                  String region, String comuna, Rol rol) {
        public static UsuarioResponse de(Usuario u) {
            return new UsuarioResponse(u.getId(), u.getNombre(), u.getEmail(), u.getTelefono(),
                    u.getRegion(), u.getComuna(), u.getRol());
        }
    }

    public record AuthResponse(String accessToken, String refreshToken, String tokenType,
                               long expiresIn, UsuarioResponse usuario) {}
}
