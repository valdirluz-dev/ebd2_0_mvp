package br.com.ebd2.calendario.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "periodo")
public class PeriodoCalendarioEntity {

    @Id
    private UUID id;

    @Column(name = "tipo", nullable = false, length = 10)
    private String tipo;

    @Column(name = "rotulo", nullable = false, length = 30)
    private String rotulo;

    @Column(name = "data_inicio", nullable = false)
    private LocalDate dataInicio;

    @Column(name = "data_fim", nullable = false)
    private LocalDate dataFim;

    @Column(name = "encerrado_em")
    private Instant encerradoEm;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected PeriodoCalendarioEntity() {
    }

    public PeriodoCalendarioEntity(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
        this.id = id;
        this.tipo = "TRIMESTRE";
        this.rotulo = rotulo;
        this.dataInicio = dataInicio;
        this.dataFim = dataFim;
    }

    public UUID getId() {
        return id;
    }

    public String getRotulo() {
        return rotulo;
    }

    public LocalDate getDataInicio() {
        return dataInicio;
    }

    public LocalDate getDataFim() {
        return dataFim;
    }

    public Instant getEncerradoEm() {
        return encerradoEm;
    }
}
