package br.com.ebd2.aniversario.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "lancamento_dracma")
public class LancamentoAniversario {

    @Id
    private UUID id;

    @Column(name = "origem", nullable = false, length = 15)
    private String origem;

    @Column(name = "valor", nullable = false)
    private int valor;

    @Column(name = "conta_pontos", nullable = false)
    private boolean contaPontos;

    @Column(name = "ano_aniversario")
    private Short anoAniversario;

    @Column(name = "aluno_id", nullable = false)
    private UUID alunoId;

    @Column(name = "trimestre_id", nullable = false)
    private UUID trimestreId;

    protected LancamentoAniversario() {
    }

    public LancamentoAniversario(UUID id, UUID alunoId, UUID trimestreId, int ano, int valor) {
        this.id = id;
        this.alunoId = alunoId;
        this.trimestreId = trimestreId;
        this.anoAniversario = (short) ano;
        this.valor = valor;
        this.origem = "ANIVERSARIO";
        this.contaPontos = false;
    }

    public UUID getId() {
        return id;
    }
}
