package br.com.ebd2.material.armazenamento.repository;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.material.armazenamento.domain.ArquivoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ArquivoJpaRepository extends JpaRepository<ArquivoEntity, UUID> {

    @Query("select a.id as id, a.tamanhoBytes as tamanhoBytes from ArquivoEntity a where a.id in :ids")
    List<TamanhoArquivoProjection> buscarTamanhos(List<UUID> ids);

    @Query("select a.sha256 from ArquivoEntity a where a.id = :id")
    java.util.Optional<String> buscarHash(UUID id);

    @Query("select a.id from ArquivoEntity a")
    List<UUID> buscarIds();

    interface TamanhoArquivoProjection {
        UUID getId();
        long getTamanhoBytes();
    }
}
