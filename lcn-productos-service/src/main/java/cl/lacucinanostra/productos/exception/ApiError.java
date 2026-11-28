package cl.lacucinanostra.productos.exception;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(int status, String mensaje, Map<String, String> campos, LocalDateTime timestamp) {
    public static ApiError de(int status, String mensaje) {
        return new ApiError(status, mensaje, null, LocalDateTime.now());
    }
}
