package br.com.ebd2.imagem.armazenamento.repository;

import java.util.UUID;

import br.com.ebd2.imagem.armazenamento.domain.ImagemEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ImagemJpaRepository extends JpaRepository<ImagemEntity, UUID> {
}
