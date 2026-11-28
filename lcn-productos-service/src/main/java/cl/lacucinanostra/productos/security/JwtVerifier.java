package cl.lacucinanostra.productos.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

/**
 * Este microservicio NO emite tokens: solo verifica los que firma el backend principal
 * (mismo secreto HS256 en JWT_SECRET). Así no necesita base de usuarios propia.
 */
@Component
public class JwtVerifier {

    public static final String TIPO_ACCESS = "access";

    private final SecretKey key;

    public JwtVerifier(@Value("${app.jwt.secret}") String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException("app.jwt.secret debe tener al menos 32 caracteres");
        }
        this.key = Keys.hmacShaKeyFor(bytes);
    }

    /** Lanza JwtException si la firma es inválida o el token expiró. */
    public Claims leer(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
