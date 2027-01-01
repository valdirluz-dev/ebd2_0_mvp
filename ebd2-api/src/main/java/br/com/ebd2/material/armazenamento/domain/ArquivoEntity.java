package br.com.ebd2.material.armazenamento.domain;

import java.time.Instant;
import java.util.UUID;

import br.com.ebd2.material.TipoConteudo;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "arquivo")
public class ArquivoEntity {

    @Id
    private UUID id;

    @Column(name = "tipo", nullable = false, length = 10)
    private String tipo;

    @Column(name = "content_type", nullable = false, length = 50)
    private String contentType;

    @Column(name = "tamanho_bytes", nullable = false)
    private int tamanhoBytes;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "sha256", nullable = false, length = 64)
    private String sha256;

    @Column(name = "conteudo", nullable = false, columnDefinition = "bytea")
    private byte[] conteudo;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    protected ArquivoEntity() {
    }

    public ArquivoEntity(UUID id, TipoConteudo tipo, String contentType, byte[] conteudo, String sha256) {
        this.id = id;
        this.tipo = tipo.name();
        this.contentType = contentType;
        this.conteudo = conteudo;
        this.tamanhoBytes = conteudo.length;
        this.sha256 = sha256;
    }

    public UUID getId() { return id; }
    public String getTipo() { return tipo; }
    public String getContentType() { return contentType; }
    public byte[] getConteudo() { return conteudo; }
    public String getSha256() { return sha256; }
    public int getTamanhoBytes() { return tamanhoBytes; }
}
