package cl.lacucinanostra.security;

import cl.lacucinanostra.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

/**
 * Genera y verifica tokens JWT firmados con HMAC-SHA256.
 *  - access token : vida corta (30 min), se envía en cada petición.
 *  - refresh token: vida larga (7 días), solo sirve para pedir un nuevo par de tokens.
 */
@Service
public class JwtService {

    public static final String TIPO_ACCESS = "access";
    public static final String TIPO_REFRESH = "refresh";

    private final SecretKey key;
    private final Duration accessTtl;
    private final Duration refreshTtl;

    public JwtService(@Value("${app.jwt.secret}") String secret,
                      @Value("${app.jwt.access-minutes:30}") long accessMinutes,
                      @Value("${app.jwt.refresh-days:7}") long refreshDays) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("app.jwt.secret debe tener al menos 32 caracteres");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
        this.accessTtl = Duration.ofMinutes(accessMinutes);
        this.refreshTtl = Duration.ofDays(refreshDays);
    }

    public String generarAccessToken(Usuario u) {
        return construir(u, TIPO_ACCESS, accessTtl);
    }

    public String generarRefreshToken(Usuario u) {
        return construir(u, TIPO_REFRESH, refreshTtl);
    }

    public long segundosAccess() {
        return accessTtl.toSeconds();
    }

    /** Lanza JwtException si la firma es inválida o el token expiró. */
    public Claims leer(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }

    public String tipo(Claims claims) {
        return claims.get("type", String.class);
    }

    private String construir(Usuario u, String tipo, Duration ttl) {
        Instant ahora = Instant.now();
        return Jwts.builder()
                .subject(u.getEmail())
                .claim("uid", u.getId())
                .claim("rol", u.getRol().name())
                .claim("type", tipo)
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plus(ttl)))
                .signWith(key)
                .compact();
    }
}
