package cl.lacucinanostra.service;

import cl.lacucinanostra.dto.MensajeDtos.*;
import cl.lacucinanostra.model.Mensaje;
import cl.lacucinanostra.repository.MensajeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MensajeService {

    private final MensajeRepository repository;

    @Transactional
    public MensajeResponse crear(MensajeRequest r) {
        Mensaje m = new Mensaje();
        m.setNombre(r.nombre().trim());
        m.setEmail(r.email().trim().toLowerCase());
        m.setMensaje(r.mensaje().trim());
        return MensajeResponse.de(repository.save(m));
    }

    @Transactional(readOnly = true)
    public List<MensajeResponse> listar() {
        return repository.findAllByOrderByFechaDesc().stream().map(MensajeResponse::de).toList();
    }

    @Transactional
    public void eliminar(Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mensaje no encontrado.");
        }
        repository.deleteById(id);
    }
}
