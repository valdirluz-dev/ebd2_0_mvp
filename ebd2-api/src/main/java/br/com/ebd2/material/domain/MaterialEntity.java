package br.com.ebd2.material.domain;

import java.time.Instant;
import java.util.UUID;

import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "material")
public class MaterialEntity {

    @Id
    private UUID id;

    @Column(name = "titulo", nullable = false, length = 150)
    private String titulo;

    @Column(name = "descricao")
    private String descricao;

    @Enumerated(EnumType.STRING)
    @Column(name = "categoria", nullable = false, length = 15)
    private CategoriaMaterial categoria;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_conteudo", nullable = false, length = 10)
    private TipoConteudo tipoConteudo;

    @Column(name = "url")
    private String url;

    @Column(name = "nome_arquivo", length = 200)
    private String nomeArquivo;

    @Column(name = "preview_url")
    private String previewUrl;

    @Column(name = "ordem", nullable = false)
    private int ordem;

    @Column(name = "ativo", nullable = false)
    private boolean ativo;

    @Column(name = "arquivo_id")
    private UUID arquivoId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected MaterialEntity() {
    }

    public MaterialEntity(UUID id, String titulo, String descricao, CategoriaMaterial categoria,
            TipoConteudo tipoConteudo, String url, String nomeArquivo, String previewUrl,
            int ordem, boolean ativo, UUID arquivoId) {
        this.id = id;
        this.titulo = titulo;
        this.descricao = descricao;
        this.categoria = categoria;
        this.tipoConteudo = tipoConteudo;
        this.url = url;
        this.nomeArquivo = nomeArquivo;
        this.previewUrl = previewUrl;
        this.ordem = ordem;
        this.ativo = ativo;
        this.arquivoId = arquivoId;
    }

    public UUID getId() { return id; }
    public String getTitulo() { return titulo; }
    public String getDescricao() { return descricao; }
    public CategoriaMaterial getCategoria() { return categoria; }
    public TipoConteudo getTipoConteudo() { return tipoConteudo; }
    public String getUrl() { return url; }
    public String getNomeArquivo() { return nomeArquivo; }
    public String getPreviewUrl() { return previewUrl; }
    public int getOrdem() { return ordem; }
    public boolean isAtivo() { return ativo; }
    public UUID getArquivoId() { return arquivoId; }
}
