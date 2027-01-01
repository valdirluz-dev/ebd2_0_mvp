package br.com.ebd2.visita.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "visitante")
public class VisitanteEntity {

    @Id
    private UUID id;

    @Column(name = "nome", nullable = false, length = 100)
    private String nome;

    @Column(name = "convertido", nullable = false)
    private boolean convertido;

    @Column(name = "aluno_id")
    private UUID alunoId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected VisitanteEntity() {
    }

    public VisitanteEntity(UUID id, String nome, boolean convertido) {
        this.id = id;
        this.nome = nome;
        this.convertido = convertido;
    }

    public UUID getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public boolean isConvertido() {
        return convertido;
    }

    public void setConvertido(boolean convertido) {
        this.convertido = convertido;
    }

    public void setAlunoId(UUID alunoId) {
        this.alunoId = alunoId;
    }
}
