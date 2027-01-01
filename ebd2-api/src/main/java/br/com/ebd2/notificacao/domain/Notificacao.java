package br.com.ebd2.notificacao.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "notificacao")
public class Notificacao {

    @Id
    private UUID id;

    @Column(name = "tipo", nullable = false, length = 15)
    private String tipo;

    @Column(name = "titulo", nullable = false, length = 100)
    private String titulo;

    @Column(name = "mensagem", length = 500)
    private String mensagem;

    @Column(name = "referencia_tipo", length = 30)
    private String referenciaTipo;

    @Column(name = "referencia_id")
    private UUID referenciaId;

    @Column(name = "lida_em")
    private Instant lidaEm;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "destinatario_id", nullable = false)
    private UUID destinatarioId;

    protected Notificacao() {
    }

    public Notificacao(UUID id, UUID destinatarioId, String tipo, String titulo, String mensagem,
            String referenciaTipo, UUID referenciaId) {
        this.id = id;
        this.destinatarioId = destinatarioId;
        this.tipo = tipo;
        this.titulo = titulo;
        this.mensagem = mensagem;
        this.referenciaTipo = referenciaTipo;
        this.referenciaId = referenciaId;
    }

    public UUID getId() {
        return id;
    }

    public String getTipo() {
        return tipo;
    }

    public String getTitulo() {
        return titulo;
    }

    public String getMensagem() {
        return mensagem;
    }

    public String getReferenciaTipo() {
        return referenciaTipo;
    }

    public UUID getReferenciaId() {
        return referenciaId;
    }

    public Instant getLidaEm() {
        return lidaEm;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public UUID getDestinatarioId() {
        return destinatarioId;
    }
}
