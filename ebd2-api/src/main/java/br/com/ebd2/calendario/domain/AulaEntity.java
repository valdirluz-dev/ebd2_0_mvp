package br.com.ebd2.calendario.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "aula")
public class AulaEntity {

    @Id
    private UUID id;

    @Column(name = "tipo", nullable = false, length = 10)
    private String tipo;

    @Column(name = "data", nullable = false)
    private LocalDate data;

    @Column(name = "data_original", nullable = false)
    private LocalDate dataOriginal;

    @Column(name = "semana_inicio", insertable = false, updatable = false)
    private LocalDate semanaInicio;

    @Column(name = "status", nullable = false, length = 10)
    private String status;

    @Column(name = "ultima_do_trimestre", nullable = false)
    private boolean ultimaDoTrimestre;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected AulaEntity() {
    }

    public AulaEntity(UUID id, String tipo, LocalDate data) {
        this.id = id;
        this.tipo = tipo;
        this.data = data;
        this.dataOriginal = data;
        this.status = "ATIVA";
    }

    public UUID getId() {
        return id;
    }

    public String getTipo() {
        return tipo;
    }

    public LocalDate getData() {
        return data;
    }

    public LocalDate getDataOriginal() {
        return dataOriginal;
    }

    public String getStatus() {
        return status;
    }

    public boolean isUltimaDoTrimestre() {
        return ultimaDoTrimestre;
    }
}
