package br.com.ebd2.frequencia.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "frequencia")
public class Frequencia {

    @Id
    private UUID id;

    @Column(name = "situacao", nullable = false, length = 2)
    private String situacao;

    @Column(name = "registrado_em", nullable = false, insertable = false, updatable = false)
    private Instant registradoEm;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "aula_id", nullable = false)
    private UUID aulaId;

    protected Frequencia() {
    }

    public Frequencia(UUID id, UUID aulaId, UUID alunoId, String situacao) {
        this.id = id;
        this.aulaId = aulaId;
        this.alunoId = alunoId;
        this.situacao = situacao;
    }

    public UUID getId() {
        return id;
    }

    public String getSituacao() {
        return situacao;
    }

    public UUID getAlunoId() {
        return alunoId;
    }

    public UUID getAulaId() {
        return aulaId;
    }

    public void setSituacao(String situacao) {
        this.situacao = situacao;
    }
}
