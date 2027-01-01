package br.com.ebd2.frequencia.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "lancamento_dracma")
public class LancamentoDracma {

    @Id
    private UUID id;

    @Column(name = "origem", nullable = false, length = 15)
    private String origem;

    @Column(name = "valor", nullable = false)
    private int valor;

    @Column(name = "conta_pontos", nullable = false)
    private boolean contaPontos;

    @Column(name = "motivo", length = 255)
    private String motivo;

    @Column(name = "ano_aniversario")
    private Short anoAniversario;

    @Column(name = "visitante_trimestre_id")
    private UUID visitanteTrimestreId;

    @Column(name = "pedido_id")
    private UUID pedidoId;

    @Column(name = "criterio_id")
    private UUID criterioId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "criterio_id", insertable = false, updatable = false)
    private CriterioEntity criterio;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    @Column(name = "aula_id")
    private UUID aulaId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    protected LancamentoDracma() {
    }

    public LancamentoDracma(UUID id, UUID alunoId, String origem, int valor, String motivo,
            UUID criterioId, UUID aulaId, UUID trimestreId) {
        this.id = id;
        this.alunoId = alunoId;
        this.origem = origem;
        this.valor = valor;
        this.motivo = motivo;
        this.criterioId = criterioId;
        this.aulaId = aulaId;
        this.trimestreId = trimestreId;
        this.contaPontos = true;
    }

    public UUID getId() {
        return id;
    }

    public int getValor() {
        return valor;
    }

    public UUID getCriterioId() {
        return criterioId;
    }
}
