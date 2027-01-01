package br.com.ebd2.calendario.domain;

import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "vw_semestre")
@IdClass(SemestreViewId.class)
public class SemestreCalendarioView {

    @Id
    @Column(name = "ano", nullable = false)
    private int ano;

    @Id
    @Column(name = "semestre", nullable = false)
    private int semestre;

    @Column(name = "data_inicio", nullable = false)
    private LocalDate dataInicio;

    @Column(name = "data_fim", nullable = false)
    private LocalDate dataFim;

    @Column(name = "trimestre_ids", nullable = false, columnDefinition = "uuid[]")
    private UUID[] trimestreIds;

    protected SemestreCalendarioView() {
    }

    public int getAno() {
        return ano;
    }

    public int getSemestre() {
        return semestre;
    }

    public LocalDate getDataInicio() {
        return dataInicio;
    }

    public LocalDate getDataFim() {
        return dataFim;
    }

    public UUID[] getTrimestreIds() {
        return trimestreIds;
    }
}
