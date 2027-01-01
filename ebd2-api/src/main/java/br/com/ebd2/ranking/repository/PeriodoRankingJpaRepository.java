package br.com.ebd2.ranking.repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PeriodoRankingJpaRepository extends JpaRepository<PeriodoCalendarioEntity, UUID> {

    Optional<PeriodoCalendarioEntity> findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
            String tipo, LocalDate dataInicio, LocalDate dataFim);

    Optional<PeriodoCalendarioEntity> findByIdAndTipo(UUID id, String tipo);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select p from PeriodoCalendarioEntity p
             where p.id = :id and p.tipo = 'TRIMESTRE'
            """)
    Optional<PeriodoCalendarioEntity> bloquearTrimestre(@Param("id") UUID id);

    @Modifying
    @Query("""
            update PeriodoCalendarioEntity p
               set p.encerradoEm = CURRENT_TIMESTAMP
             where p.id = :id and p.tipo = 'TRIMESTRE' and p.encerradoEm is null
            """)
    int encerrarTrimestre(@Param("id") UUID id);

    @Modifying
    @Query("""
            update PeriodoCalendarioEntity p
               set p.encerradoEm = null
             where p.id = :id and p.tipo = 'TRIMESTRE'
            """)
    int reabrirTrimestre(@Param("id") UUID id);
}
