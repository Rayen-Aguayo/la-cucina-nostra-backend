package cl.lacucinanostra.service;

import cl.lacucinanostra.dto.ProductoRequest;
import cl.lacucinanostra.dto.ProductoResponse;
import cl.lacucinanostra.model.Producto;
import cl.lacucinanostra.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductoService {

    private final ProductoRepository repository;

    @Transactional(readOnly = true)
    public List<ProductoResponse> listar() {
        return repository.findAll().stream().map(ProductoResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public ProductoResponse obtener(Long id) {
        return ProductoResponse.de(buscar(id));
    }

    @Transactional
    public ProductoResponse crear(ProductoRequest r) {
        Producto p = new Producto();
        aplicar(p, r);
        return ProductoResponse.de(repository.save(p));
    }

    @Transactional
    public ProductoResponse actualizar(Long id, ProductoRequest r) {
        Producto p = buscar(id);
        aplicar(p, r);
        return ProductoResponse.de(repository.save(p));
    }

    @Transactional
    public void eliminar(Long id) {
        repository.delete(buscar(id));
    }

    private Producto buscar(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Producto no encontrado."));
    }

    /** Regla de negocio: una oferta debe ser estrictamente menor que el precio normal. */
    private void aplicar(Producto p, ProductoRequest r) {
        if (r.precioOferta() != null && r.precioOferta().compareTo(r.precio()) >= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "El precio de oferta debe ser menor que el precio normal.");
        }
        p.setNombre(r.nombre().trim());
        p.setCategoria(r.categoria().trim());
        p.setIngredientes(r.ingredientes().trim());
        p.setPrecio(r.precio());
        p.setPrecioOferta(r.precioOferta());
        p.setImagen(r.imagen());
        p.setDescripcion(r.descripcion());
        p.setPorcion(r.porcion());
        p.setTiempo(r.tiempo());
        p.setCalorias(r.calorias());
        p.setStock(r.stock());
        p.getAlergenos().clear();
        if (r.alergenos() != null) p.getAlergenos().addAll(r.alergenos());
        p.getEtiquetas().clear();
        if (r.etiquetas() != null) p.getEtiquetas().addAll(r.etiquetas());
    }
}
