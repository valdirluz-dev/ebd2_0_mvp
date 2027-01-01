package br.com.ebd2.ranking.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import br.com.ebd2.usuario.domain.UsuarioEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "resultado_trimestral")
public class ResultadoTrimestralEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "pontos", nullable = false)
    private int pontos;

    @Column(name = "presencas", nullable = false)
    private int presencas;

    @Column(name = "percentual_frequencia")
    private BigDecimal percentualFrequencia;

    @Column(name = "posicao", nullable = false)
    private int posicao;

    @Column(name = "elegivel", nullable = false)
    private boolean elegivel;

    @Column(name = "premiado", nullable = false)
    private boolean premiado;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "aluno_id", insertable = false, updatable = false)
    private UsuarioEntity aluno;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    @Column(name = "motivo_inelegibilidade", length = 30)
    private String motivoInelegibilidade;

    protected ResultadoTrimestralEntity() {
    }

    public ResultadoTrimestralEntity(
            UUID alunoId,
            UUID trimestreId,
            int pontos,
            int presencas,
            BigDecimal percentualFrequencia,
            int posicao,
            boolean elegivel,
            String motivoInelegibilidade,
            boolean premiado) {
        this.alunoId = alunoId;
        this.trimestreId = trimestreId;
        this.pontos = pontos;
        this.presencas = presencas;
        this.percentualFrequencia = percentualFrequencia;
        this.posicao = posicao;
        this.elegivel = elegivel;
        this.motivoInelegibilidade = motivoInelegibilidade;
        this.premiado = premiado;
    }
}
