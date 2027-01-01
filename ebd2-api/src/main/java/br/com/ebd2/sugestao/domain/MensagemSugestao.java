package br.com.ebd2.sugestao.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "mensagem_sugestao")
public class MensagemSugestao {

    @Id
    private UUID id;

    @Column(name = "chave_combinacao", nullable = false, length = 200)
    private String chaveCombinacao;

    @Column(name = "texto", nullable = false, columnDefinition = "text")
    private String texto;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "ativa", nullable = false)
    private boolean ativa;

    protected MensagemSugestao() {
    }

    public MensagemSugestao(UUID id, String chaveCombinacao, String texto, boolean ativa) {
        this.id = id;
        this.chaveCombinacao = chaveCombinacao;
        this.texto = texto;
        this.ativa = ativa;
    }

    public UUID getId() {
        return id;
    }

    public String getChaveCombinacao() {
        return chaveCombinacao;
    }

    public String getTexto() {
        return texto;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public boolean isAtiva() {
        return ativa;
    }

    public void atualizar(String chaveCombinacao, String texto, boolean ativa) {
        this.chaveCombinacao = chaveCombinacao;
        this.texto = texto;
        this.ativa = ativa;
    }
}
