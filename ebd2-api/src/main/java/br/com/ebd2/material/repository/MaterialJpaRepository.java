package br.com.ebd2.material.repository;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.material.domain.MaterialEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MaterialJpaRepository extends JpaRepository<MaterialEntity, UUID> {

    List<MaterialEntity> findAllByAtivoTrueOrderByOrdemAscTituloAsc();

    boolean existsByArquivoId(UUID arquivoId);
}
