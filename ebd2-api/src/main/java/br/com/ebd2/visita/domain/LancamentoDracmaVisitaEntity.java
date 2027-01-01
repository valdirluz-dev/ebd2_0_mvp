package br.com.ebd2.visita.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "lancamento_dracma")
public class LancamentoDracmaVisitaEntity {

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

    @Column(name = "visitante_trimestre_id")
    private UUID visitanteTrimestreId;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    protected LancamentoDracmaVisitaEntity() {
    }

    public LancamentoDracmaVisitaEntity(UUID id, UUID alunoId, String origem, int valor,
            String motivo, boolean contaPontos, UUID trimestreId, UUID visitanteTrimestreId) {
        this.id = id;
        this.alunoId = alunoId;
        this.origem = origem;
        this.valor = valor;
        this.motivo = motivo;
        this.contaPontos = contaPontos;
        this.trimestreId = trimestreId;
        this.visitanteTrimestreId = visitanteTrimestreId;
    }
}
