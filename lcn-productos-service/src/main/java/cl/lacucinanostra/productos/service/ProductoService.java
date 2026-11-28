package cl.lacucinanostra.productos.service;

import cl.lacucinanostra.productos.dto.ProductoRequest;
import cl.lacucinanostra.productos.dto.ProductoResponse;
import cl.lacucinanostra.productos.dto.StockDtos.ItemStock;
import cl.lacucinanostra.productos.dto.StockDtos.LineaReservada;
import cl.lacucinanostra.productos.model.Producto;
import cl.lacucinanostra.productos.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@RequiredArgsConstructor
public class ProductoService {

    private final ProductoRepository repository;

    // ------------------------------------------------------------------ catálogo

    /** Lista el catálogo con filtros opcionales (el catálogo es pequeño, se filtra en memoria). */
    @Transactional(readOnly = true)
    public List<ProductoResponse> listar(String categoria, String q, boolean soloDisponibles) {
        String cat = categoria == null ? "" : categoria.trim();
        String texto = q == null ? "" : q.trim().toLowerCase();
        return repository.findAll().stream()
                .filter(p -> cat.isEmpty() || p.getCategoria().equalsIgnoreCase(cat))
                .filter(p -> texto.isEmpty()
                        || p.getNombre().toLowerCase().contains(texto)
                        || p.getIngredientes().toLowerCase().contains(texto))
                .filter(p -> !soloDisponibles || p.getStock() > 0)
                .map(ProductoResponse::de)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> categorias() {
        return repository.categorias();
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

    // ------------------------------------------------------------------ inventario

    @Transactional
    public ProductoResponse ajustarStock(Long id, int stock) {
        Producto p = repository.findByIdForUpdate(id)
                .orElseThrow(() -> noEncontrado(id));
        p.setStock(stock);
        return ProductoResponse.de(p);
    }

    /**
     * Descuenta stock de varios productos de forma ATÓMICA: si uno falla, no se descuenta ninguno.
     * Las filas se bloquean en orden de id (TreeMap) para evitar interbloqueos entre compras simultáneas.
     */
    @Transactional
    public List<LineaReservada> reservar(List<ItemStock> items) {
        Map<Long, Integer> pedido = agrupar(items);
        List<LineaReservada> lineas = new ArrayList<>();
        for (Map.Entry<Long, Integer> e : pedido.entrySet()) {
            Producto p = repository.findByIdForUpdate(e.getKey())
                    .orElseThrow(() -> noEncontrado(e.getKey()));
            if (p.getStock() < e.getValue()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Stock insuficiente de \"" + p.getNombre() + "\": quedan "
                                + p.getStock() + " y se pidieron " + e.getValue() + ".");
            }
            p.setStock(p.getStock() - e.getValue());
            lineas.add(new LineaReservada(p.getId(), p.getNombre(), p.precioVigente(),
                    e.getValue(), p.getStock()));
        }
        return lineas;
    }

    /** Devuelve stock (pago rechazado u orden cancelada). Los ids que ya no existen se ignoran. */
    @Transactional
    public void liberar(List<ItemStock> items) {
        agrupar(items).forEach((id, cantidad) ->
                repository.findByIdForUpdate(id).ifPresent(p -> p.setStock(p.getStock() + cantidad)));
    }

    // ------------------------------------------------------------------ helpers

    private Map<Long, Integer> agrupar(List<ItemStock> items) {
        Map<Long, Integer> pedido = new TreeMap<>();
        items.forEach(i -> pedido.merge(i.productoId(), i.cantidad(), Integer::sum));
        return pedido;
    }

    private Producto buscar(Long id) {
        return repository.findById(id).orElseThrow(() -> noEncontrado(id));
    }

    private ResponseStatusException noEncontrado(Long id) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "El producto " + id + " no existe.");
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
