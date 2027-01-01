package br.com.ebd2.aniversario.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "periodo")
public class PeriodoAniversarioEntity {

    @Id
    private UUID id;

    @Column(name = "tipo", nullable = false, length = 10)
    private String tipo;

    @Column(name = "data_inicio", nullable = false)
    private LocalDate dataInicio;

    @Column(name = "data_fim", nullable = false)
    private LocalDate dataFim;

    @Column(name = "encerrado_em")
    private Instant encerradoEm;

    protected PeriodoAniversarioEntity() {
    }

    public UUID getId() {
        return id;
    }

    public boolean isEncerrado() {
        return encerradoEm != null;
    }
}
