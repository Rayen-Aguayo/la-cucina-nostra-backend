package cl.lacucinanostra.recetas.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Formato de respuesta de este servicio: { success, message, data, error }. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(boolean success, String message, T data, Object error) {

    public static <T> ApiResponse<T> ok(String message, T data) {
        return new ApiResponse<>(true, message, data, null);
    }

    public static <T> ApiResponse<T> fallo(String message, Object error) {
        return new ApiResponse<>(false, message, null, error);
    }
}
