package cl.lacucinanostra.productos.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Mismas propiedades que ya usa el frontend React y el backend principal. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "productos")
public class Producto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nombre;

    @Column(nullable = false, length = 40)
    private String categoria;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String ingredientes;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal precio;

    @Column(name = "precio_oferta", precision = 12, scale = 2)
    private BigDecimal precioOferta;

    @Column(columnDefinition = "TEXT")
    private String imagen;

    @Column(columnDefinition = "TEXT")
    private String descripcion;

    @Column(length = 100)
    private String porcion;

    private Integer tiempo;
    private Integer calorias;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "producto_alergenos", joinColumns = @JoinColumn(name = "producto_id"))
    @Column(name = "alergeno", length = 60)
    private List<String> alergenos = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "producto_etiquetas", joinColumns = @JoinColumn(name = "producto_id"))
    @Column(name = "etiqueta", length = 60)
    private List<String> etiquetas = new ArrayList<>();

    @Column(nullable = false)
    private Integer stock = 20;

    /** Precio que realmente se cobra: la oferta si existe y es menor. */
    public BigDecimal precioVigente() {
        return precioOferta != null && precioOferta.compareTo(precio) < 0 ? precioOferta : precio;
    }
}
