package br.com.ebd2.material.repository;

import java.util.UUID;

import br.com.ebd2.material.domain.MaterialImagemReference;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MaterialImagemReferenceJpaRepository
        extends JpaRepository<MaterialImagemReference, UUID> {

    boolean existsByPreviewUrl(String previewUrl);
}
