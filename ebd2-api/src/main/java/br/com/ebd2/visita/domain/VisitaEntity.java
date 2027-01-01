package br.com.ebd2.visita.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "visita")
public class VisitaEntity {

    @Id
    private UUID id;

    @Column(name = "visitante_id", nullable = false)
    private UUID visitanteId;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    @Column(name = "aula_id", nullable = false)
    private UUID aulaId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    protected VisitaEntity() {
    }

    public VisitaEntity(UUID id, UUID visitanteId, UUID trimestreId, UUID aulaId) {
        this.id = id;
        this.visitanteId = visitanteId;
        this.trimestreId = trimestreId;
        this.aulaId = aulaId;
    }
}
