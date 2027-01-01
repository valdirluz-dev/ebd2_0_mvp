package br.com.ebd2.calendario.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PeriodoCalendarioJpaRepository
        extends JpaRepository<PeriodoCalendarioEntity, UUID> {

    Optional<PeriodoCalendarioEntity> findByIdAndTipo(UUID id, String tipo);

    Optional<PeriodoCalendarioEntity> findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
            String tipo, LocalDate dataInicio, LocalDate dataFim);

    List<PeriodoCalendarioEntity> findAllByTipoOrderByDataInicioAsc(String tipo);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update PeriodoCalendarioEntity p
               set p.dataInicio = :inicio, p.dataFim = :fim
             where p.id = :id and p.tipo = 'TRIMESTRE'
            """)
    int atualizarDatas(
            @Param("id") UUID id, @Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);
}
