package cl.lacucinanostra.service;

import cl.lacucinanostra.dto.AuthDtos.UsuarioAdminRequest;
import cl.lacucinanostra.dto.AuthDtos.UsuarioResponse;
import cl.lacucinanostra.model.Rol;
import cl.lacucinanostra.model.Usuario;
import cl.lacucinanostra.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Gestión de cuentas por parte del administrador. */
@Service
public class UsuarioService {

    private final UsuarioRepository usuarios;
    private final String adminPrincipal;

    public UsuarioService(UsuarioRepository usuarios,
                          @Value("${app.seed.admin-email}") String adminPrincipal) {
        this.usuarios = usuarios;
        this.adminPrincipal = adminPrincipal;
    }

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar() {
        return usuarios.findAll().stream().map(UsuarioResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtener(Long id) {
        return UsuarioResponse.de(buscar(id));
    }

    @Transactional
    public UsuarioResponse actualizar(Long id, UsuarioAdminRequest r) {
        Usuario u = buscar(id);
        if (esAdminPrincipal(u) && r.rol() != Rol.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El administrador principal no puede perder su rol.");
        }
        u.setNombre(r.nombre().trim());
        u.setTelefono(r.telefono());
        u.setRegion(r.region());
        u.setComuna(r.comuna());
        u.setRol(r.rol());
        return UsuarioResponse.de(u);
    }

    @Transactional
    public void eliminar(Long id, String emailSolicitante) {
        Usuario u = buscar(id);
        if (esAdminPrincipal(u)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "El administrador principal no se puede eliminar.");
        }
        if (u.getEmail().equalsIgnoreCase(emailSolicitante)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No puedes eliminar tu propia cuenta.");
        }
        usuarios.delete(u);
    }

    private boolean esAdminPrincipal(Usuario u) {
        return u.getEmail().equalsIgnoreCase(adminPrincipal);
    }

    private Usuario buscar(Long id) {
        return usuarios.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado."));
    }
}
