package br.com.ebd2.frequencia.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.frequencia.domain.CriterioEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CriterioJpaRepository extends JpaRepository<CriterioEntity, UUID> {

    List<CriterioEntity> findAllByOrderByCodigoAsc();

    List<CriterioEntity> findAllByAtivoTrueOrderByCodigoAsc();

    Optional<CriterioEntity> findByCodigoAndAtivoTrue(String codigo);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from CriterioEntity c where c.id = :id")
    Optional<CriterioEntity> bloquearPorId(@Param("id") UUID id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update CriterioEntity c set c.dracmas = :dracmas, c.ativo = :ativo where c.id = :id")
    int atualizar(@Param("id") UUID id, @Param("dracmas") int dracmas, @Param("ativo") boolean ativo);
}
