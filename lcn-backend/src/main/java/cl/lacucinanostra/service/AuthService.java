package cl.lacucinanostra.service;

import cl.lacucinanostra.dto.AuthDtos.*;
import cl.lacucinanostra.model.Rol;
import cl.lacucinanostra.model.Usuario;
import cl.lacucinanostra.repository.UsuarioRepository;
import cl.lacucinanostra.security.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    @Transactional
    public AuthResponse registrar(RegisterRequest r) {
        String email = r.email().trim().toLowerCase();
        if (usuarios.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una cuenta registrada con ese correo.");
        }
        Usuario u = new Usuario();
        u.setNombre(r.nombre().trim());
        u.setEmail(email);
        u.setPassword(encoder.encode(r.password()));
        u.setTelefono(r.telefono());
        u.setRegion(r.region());
        u.setComuna(r.comuna());
        u.setRol(Rol.CLIENTE);               // el rol NUNCA viene del cliente: todo registro es CLIENTE
        return respuesta(usuarios.save(u));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest r) {
        // Mismo mensaje si el correo no existe o la clave es incorrecta (no revela qué cuentas existen).
        Usuario u = usuarios.findByEmailIgnoreCase(r.email().trim())
                .filter(x -> encoder.matches(r.password(), x.getPassword()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Correo o contraseña incorrectos."));
        return respuesta(u);
    }

    /** Renovación: el refresh token válido entrega un par nuevo (rotación). */
    @Transactional(readOnly = true)
    public AuthResponse renovar(RefreshRequest r) {
        try {
            Claims claims = jwt.leer(r.refreshToken());
            if (!JwtService.TIPO_REFRESH.equals(jwt.tipo(claims))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token inválido.");
            }
            Usuario u = usuarios.findByEmailIgnoreCase(claims.getSubject())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Token inválido."));
            return respuesta(u);
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión expirada. Inicia sesión nuevamente.");
        }
    }

    @Transactional(readOnly = true)
    public UsuarioResponse perfil(String email) {
        return UsuarioResponse.de(buscar(email));
    }

    @Transactional
    public UsuarioResponse actualizarPerfil(String email, PerfilRequest r) {
        Usuario u = buscar(email);
        u.setNombre(r.nombre().trim());
        u.setTelefono(r.telefono());
        u.setRegion(r.region());
        u.setComuna(r.comuna());
        return UsuarioResponse.de(u);
    }

    @Transactional
    public void cambiarPassword(String email, CambiarPasswordRequest r) {
        Usuario u = buscar(email);
        if (!encoder.matches(r.passwordActual(), u.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña actual no es correcta.");
        }
        u.setPassword(encoder.encode(r.passwordNueva()));
    }

    private Usuario buscar(String email) {
        return usuarios.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión inválida."));
    }

    private AuthResponse respuesta(Usuario u) {
        return new AuthResponse(jwt.generarAccessToken(u), jwt.generarRefreshToken(u),
                "Bearer", jwt.segundosAccess(), UsuarioResponse.de(u));
    }
}
