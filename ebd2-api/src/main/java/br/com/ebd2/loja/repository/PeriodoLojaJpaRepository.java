package br.com.ebd2.loja.repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PeriodoLojaJpaRepository extends JpaRepository<PeriodoCalendarioEntity, UUID> {

    @Query(value = """
            select *
              from periodo
             where tipo = 'TRIMESTRE' and :hoje between data_inicio and data_fim
             for share
            """, nativeQuery = true)
    Optional<PeriodoCalendarioEntity> bloquearPeriodo(@Param("hoje") LocalDate hoje);
}
