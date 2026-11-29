package cl.lacucinanostra.service;

import cl.lacucinanostra.dto.OrdenDtos.*;
import cl.lacucinanostra.model.*;
import cl.lacucinanostra.repository.OrdenRepository;
import cl.lacucinanostra.repository.ProductoRepository;
import cl.lacucinanostra.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
public class OrdenService {

    private final OrdenRepository ordenes;
    private final ProductoRepository productos;
    private final UsuarioRepository usuarios;
    private final double probabilidadExito;

    public OrdenService(OrdenRepository ordenes, ProductoRepository productos, UsuarioRepository usuarios,
                        @Value("${app.pago.probabilidad-exito:0.8}") double probabilidadExito) {
        this.ordenes = ordenes;
        this.productos = productos;
        this.usuarios = usuarios;
        this.probabilidadExito = probabilidadExito;
    }

    private record Linea(Producto producto, int cantidad) {}

    /**
     * Flujo de compra completo en UNA transacción:
     *  1) valida existencia y stock (con bloqueo de fila),
     *  2) calcula precios y total en el servidor (el cliente no puede manipularlos),
     *  3) simula el pago,
     *  4) si el pago es correcto, descuenta el stock.
     */
    @Transactional
    public OrdenResponse crear(OrdenRequest r, String emailUsuario) {
        Usuario usuario = usuarios.findByEmailIgnoreCase(emailUsuario)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión inválida."));

        // Une ítems repetidos y ordena por id (evita bloqueos cruzados entre compras simultáneas).
        Map<Long, Integer> pedido = new TreeMap<>();
        r.items().forEach(i -> pedido.merge(i.productoId(), i.cantidad(), Integer::sum));

        Orden o = new Orden();
        o.setUsuario(usuario);
        o.setClienteNombre(r.cliente().nombre().trim());
        o.setClienteApellidos(r.cliente().apellidos().trim());
        o.setClienteEmail(r.cliente().email().trim().toLowerCase());
        o.setCalle(r.direccion().calle().trim());
        o.setDepartamento(r.direccion().departamento());
        o.setRegion(r.direccion().region());
        o.setComuna(r.direccion().comuna());
        o.setIndicaciones(r.direccion().indicaciones());

        List<Linea> lineas = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (var e : pedido.entrySet()) {
            Producto p = productos.findByIdForUpdate(e.getKey())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "El producto " + e.getKey() + " no existe."));
            int cantidad = e.getValue();
            if (cantidad > p.getStock()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Stock insuficiente de " + p.getNombre() + ": pediste " + cantidad + ", quedan " + p.getStock() + ".");
            }
            BigDecimal precio = p.precioVigente();
            BigDecimal subtotal = precio.multiply(BigDecimal.valueOf(cantidad));
            OrdenItem item = new OrdenItem();
            item.setProductoId(p.getId());
            item.setNombre(p.getNombre());
            item.setImagen(p.getImagen());
            item.setPrecio(precio);
            item.setCantidad(cantidad);
            item.setSubtotal(subtotal);
            o.agregarItem(item);
            lineas.add(new Linea(p, cantidad));
            total = total.add(subtotal);
        }
        o.setTotal(total);

        Orden guardada = ordenes.save(o);
        guardada.setNumero(LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) + String.format("%02d", guardada.getId()));
        guardada.setCodigo(String.format("ORDER%05d", guardada.getId()));

        if (simularPago()) {
            guardada.setEstado(EstadoOrden.PAGADA);
            lineas.forEach(l -> l.producto().setStock(l.producto().getStock() - l.cantidad()));
        } else {
            guardada.setEstado(EstadoOrden.RECHAZADA);
        }
        return OrdenResponse.de(guardada);
    }

    @Transactional(readOnly = true)
    public List<OrdenResponse> listarMias(String email) {
        Usuario u = usuarios.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión inválida."));
        return ordenes.findByUsuarioIdOrderByFechaDesc(u.getId()).stream().map(OrdenResponse::de).toList();
    }

    @Transactional(readOnly = true)
    public List<OrdenResponse> listarTodas() {
        return ordenes.findAllByOrderByFechaDesc().stream().map(OrdenResponse::de).toList();
    }

    /** Un cliente solo puede ver SUS órdenes; el administrador puede ver cualquiera. */
    @Transactional(readOnly = true)
    public OrdenResponse obtener(Long id, Authentication auth) {
        Orden o = buscar(id);
        boolean admin = auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        boolean dueno = o.getUsuario() != null && o.getUsuario().getEmail().equalsIgnoreCase(auth.getName());
        if (!admin && !dueno) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No tienes permiso para ver esta orden.");
        }
        return OrdenResponse.de(o);
    }

    /**
     * El dueño de una orden RECHAZADA vuelve a intentar el cobro.
     * Se comprueba el stock de nuevo (pudo agotarse); el precio queda el de la orden original.
     */
    @Transactional
    public OrdenResponse reintentarPago(Long id, Authentication auth) {
        Orden o = buscar(id);
        boolean dueno = o.getUsuario() != null && o.getUsuario().getEmail().equalsIgnoreCase(auth.getName());
        if (!dueno) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No tienes permiso para pagar esta orden.");
        }
        if (o.getEstado() != EstadoOrden.RECHAZADA) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Solo se puede reintentar el pago de una orden rechazada.");
        }

        // Bloqueo en orden de id de producto (evita bloqueos cruzados entre compras simultáneas).
        List<Linea> lineas = new ArrayList<>();
        List<OrdenItem> items = o.getItems().stream().sorted(Comparator.comparing(OrdenItem::getProductoId)).toList();
        for (OrdenItem i : items) {
            Producto p = productos.findByIdForUpdate(i.getProductoId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                            "El producto " + i.getNombre() + " ya no está disponible."));
            if (i.getCantidad() > p.getStock()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Stock insuficiente de " + p.getNombre() + ": pediste " + i.getCantidad() + ", quedan " + p.getStock() + ".");
            }
            lineas.add(new Linea(p, i.getCantidad()));
        }

        if (simularPago()) {
            o.setEstado(EstadoOrden.PAGADA);
            lineas.forEach(l -> l.producto().setStock(l.producto().getStock() - l.cantidad()));
        }
        return OrdenResponse.de(o);
    }

    /** Administrador: cambia el estado y mantiene el stock coherente. */
    @Transactional
    public OrdenResponse cambiarEstado(Long id, EstadoOrden nuevo) {
        Orden o = buscar(id);
        EstadoOrden anterior = o.getEstado();
        if (anterior == nuevo) return OrdenResponse.de(o);

        if (anterior == EstadoOrden.PAGADA) {
            ajustarStock(o, +1);                       // deja de estar pagada: se devuelve el stock
        } else if (nuevo == EstadoOrden.PAGADA) {
            ajustarStock(o, -1);                       // pasa a pagada: se descuenta el stock
        }
        o.setEstado(nuevo);
        return OrdenResponse.de(o);
    }

    private void ajustarStock(Orden o, int signo) {
        for (OrdenItem i : o.getItems()) {
            productos.findByIdForUpdate(i.getProductoId()).ifPresent(p -> {
                int nuevoStock = p.getStock() + signo * i.getCantidad();
                if (nuevoStock < 0) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Stock insuficiente de " + p.getNombre() + " para marcar la orden como pagada.");
                }
                p.setStock(nuevoStock);
            });
        }
    }

    private Orden buscar(Long id) {
        return ordenes.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Orden no encontrada."));
    }

    /** Simulación de la pasarela de pago (en un sistema real sería un servicio externo). */
    private boolean simularPago() {
        return Math.random() < probabilidadExito;
    }
}
