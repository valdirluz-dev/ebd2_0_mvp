package br.com.ebd2.material.domain;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "material")
public class MaterialImagemReference {

    @Id
    private UUID id;

    @Column(name = "preview_url", columnDefinition = "text")
    private String previewUrl;

    protected MaterialImagemReference() {
    }

    public UUID getId() {
        return id;
    }

    public String getPreviewUrl() {
        return previewUrl;
    }
}
