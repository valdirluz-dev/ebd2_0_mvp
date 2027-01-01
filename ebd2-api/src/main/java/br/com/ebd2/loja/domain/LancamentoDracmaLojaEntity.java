package br.com.ebd2.loja.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "lancamento_dracma")
public class LancamentoDracmaLojaEntity {

    @Id
    private UUID id;

    @Column(name = "origem", nullable = false, length = 15)
    private String origem;

    @Column(name = "valor", nullable = false)
    private int valor;

    @Column(name = "conta_pontos", nullable = false)
    private boolean contaPontos;

    @Column(name = "pedido_id", nullable = false)
    private UUID pedidoId;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected LancamentoDracmaLojaEntity() {
    }

    public LancamentoDracmaLojaEntity(UUID id, String origem, int valor, UUID pedidoId,
            UUID alunoId, UUID trimestreId, Instant createdAt) {
        this.id = id;
        this.origem = origem;
        this.valor = valor;
        this.contaPontos = false;
        this.pedidoId = pedidoId;
        this.alunoId = alunoId;
        this.trimestreId = trimestreId;
        this.createdAt = createdAt;
    }

    public UUID getTrimestreId() {
        return trimestreId;
    }
}
