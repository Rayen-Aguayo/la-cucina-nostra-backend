package cl.lacucinanostra.recetas.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "recetas")
public class Receta {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "nombre_receta", nullable = false, length = 120)
    private String nombreReceta;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String ingredientes;

    @Column(nullable = false)
    private Integer calorias;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String instrucciones;
}
