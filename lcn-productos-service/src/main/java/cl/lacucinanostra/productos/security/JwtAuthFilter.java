package cl.lacucinanostra.productos.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Set;

/**
 * Lee "Authorization: Bearer <token>", verifica firma, expiración y tipo "access", y toma el rol
 * del claim "rol". A diferencia del monolito no consulta la base de datos de usuarios (no la tiene):
 * un cambio de rol se nota cuando vence el access token (30 min).
 */
@Component
@RequiredArgsConstructor
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final Set<String> ROLES = Set.of("ADMIN", "CLIENTE");

    private final JwtVerifier verifier;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {

        String cabecera = request.getHeader("Authorization");
        if (cabecera != null && cabecera.startsWith("Bearer ")
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                Claims claims = verifier.leer(cabecera.substring(7));
                String tipo = claims.get("type", String.class);
                String rol = claims.get("rol", String.class);
                if (JwtVerifier.TIPO_ACCESS.equals(tipo) && rol != null && ROLES.contains(rol)
                        && claims.getSubject() != null) {
                    var auth = new UsernamePasswordAuthenticationToken(
                            claims.getSubject(), null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + rol)));
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (JwtException | IllegalArgumentException e) {
                // Token inválido o vencido: la petición sigue como anónima y la ruta decide (401).
            }
        }
        chain.doFilter(request, response);
    }
}
