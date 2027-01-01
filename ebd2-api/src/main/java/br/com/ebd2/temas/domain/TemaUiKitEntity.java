package br.com.ebd2.temas.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tema_ui_kit")
public class TemaUiKitEntity {

    @Id
    @Column(name = "produto_id")
    private UUID id;

    @Column(name = "manifesto_slug", nullable = false, length = 80)
    private String manifestoSlug;

    @Column(name = "manifesto_url", nullable = false, length = 500)
    private String manifestoUrl;

    @Column(name = "manifesto_json", nullable = false, columnDefinition = "text")
    private String manifestoJson;

    @Column(name = "versao", nullable = false)
    private int versao;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    protected TemaUiKitEntity() {
    }

    public TemaUiKitEntity(UUID id, String manifestoSlug, String manifestoUrl,
            String manifestoJson, int versao) {
        this.id = id;
        this.manifestoSlug = manifestoSlug;
        this.manifestoUrl = manifestoUrl;
        this.manifestoJson = manifestoJson;
        this.versao = versao;
    }

    public UUID getId() {
        return id;
    }

    public String getManifestoSlug() {
        return manifestoSlug;
    }

    public String getManifestoUrl() {
        return manifestoUrl;
    }

    public String getManifestoJson() {
        return manifestoJson;
    }

    public int getVersao() {
        return versao;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void atualizarManifesto(String slug, String url, String json, int versao) {
        this.manifestoSlug = slug;
        this.manifestoUrl = url;
        this.manifestoJson = json;
        this.versao = versao;
    }
}
