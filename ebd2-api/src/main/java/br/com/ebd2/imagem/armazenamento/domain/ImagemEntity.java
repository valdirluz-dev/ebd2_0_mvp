package br.com.ebd2.imagem.armazenamento.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "imagem")
public class ImagemEntity {

    @Id
    private UUID id;

    @Column(name = "content_type", nullable = false, length = 20)
    private String contentType;

    @Column(name = "tamanho_bytes", nullable = false)
    private int tamanhoBytes;

    @Column(name = "conteudo", nullable = false, columnDefinition = "bytea")
    private byte[] conteudo;

    @Column(name = "enviado_por", nullable = false)
    private UUID enviadoPor;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    protected ImagemEntity() {
    }

    public ImagemEntity(UUID id, String contentType, byte[] conteudo, UUID enviadoPor) {
        this.id = id;
        this.contentType = contentType;
        this.conteudo = conteudo;
        this.tamanhoBytes = conteudo.length;
        this.enviadoPor = enviadoPor;
    }

    public String getContentType() {
        return contentType;
    }

    public byte[] getConteudo() {
        return conteudo;
    }
}
