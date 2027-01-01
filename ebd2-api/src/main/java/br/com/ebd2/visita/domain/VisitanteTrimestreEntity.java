package br.com.ebd2.visita.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "visitante_trimestre")
public class VisitanteTrimestreEntity {

    @Id
    private UUID id;

    @Column(name = "convertido_no_credito", nullable = false)
    private boolean convertidoNoCredito;

    @Column(name = "decisao", length = 10)
    private String decisao;

    @Column(name = "decidida_em")
    private Instant decididaEm;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "trazido_por_aluno_id", nullable = false)
    private UUID trazidoPorAlunoId;

    @Column(name = "visitante_id", nullable = false)
    private UUID visitanteId;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    protected VisitanteTrimestreEntity() {
    }

    public VisitanteTrimestreEntity(UUID id, UUID visitanteId, UUID trimestreId,
            UUID alunoId, boolean convertido) {
        this.id = id;
        this.visitanteId = visitanteId;
        this.trimestreId = trimestreId;
        this.trazidoPorAlunoId = alunoId;
        this.convertidoNoCredito = convertido;
    }

    public UUID getId() {
        return id;
    }

    public UUID getVisitanteId() {
        return visitanteId;
    }

    public UUID getTrimestreId() {
        return trimestreId;
    }

    public String getDecisao() {
        return decisao;
    }

    public void setDecisao(String decisao) {
        this.decisao = decisao;
        this.decididaEm = "APROVADO".equals(decisao) || "MANTIDO".equals(decisao)
                ? Instant.now() : null;
    }
}
