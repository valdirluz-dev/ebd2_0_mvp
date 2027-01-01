package br.com.ebd2.justificativa.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "justificativa_falta")
public class JustificativaFalta {

    @Id
    private UUID id;

    @Column(name = "texto", nullable = false, columnDefinition = "text")
    private String texto;

    @Column(name = "status", nullable = false, length = 10)
    private String status;

    @Column(name = "decidida_em", insertable = false, updatable = false)
    private Instant decididaEm;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "frequencia_id", nullable = false)
    private UUID frequenciaId;

    protected JustificativaFalta() {
    }

    public JustificativaFalta(UUID id, UUID frequenciaId, String texto, String status) {
        this.id = id;
        this.frequenciaId = frequenciaId;
        this.texto = texto;
        this.status = status;
    }

    public UUID getId() {
        return id;
    }

    public UUID getFrequenciaId() {
        return frequenciaId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
