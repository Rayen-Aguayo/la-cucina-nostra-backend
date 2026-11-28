package cl.lacucinanostra.dto;

import cl.lacucinanostra.model.Mensaje;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;

public final class MensajeDtos {

    private MensajeDtos() {}

    public record MensajeRequest(
            @NotBlank @Size(max = 100) String nombre,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(max = 2000) String mensaje) {}

    public record MensajeResponse(Long id, String nombre, String email, String mensaje, LocalDateTime fecha) {
        public static MensajeResponse de(Mensaje m) {
            return new MensajeResponse(m.getId(), m.getNombre(), m.getEmail(), m.getMensaje(), m.getFecha());
        }
    }
}
