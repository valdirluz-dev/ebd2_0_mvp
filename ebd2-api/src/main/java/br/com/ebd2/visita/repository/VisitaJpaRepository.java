package br.com.ebd2.visita.repository;

import java.time.LocalDate;
import java.util.UUID;

import br.com.ebd2.visita.domain.VisitaEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VisitaJpaRepository extends JpaRepository<VisitaEntity, UUID> {

    boolean existsByVisitanteIdAndAulaId(UUID visitanteId, UUID aulaId);

    @Query("""
            select count(v) from VisitaEntity v, AulaEntity a
             where a.id = v.aulaId and v.visitanteId = :visitanteId
               and a.data between :inicio and :fim
            """)
    long contarPorVisitanteEDatas(
            @Param("visitanteId") UUID visitanteId,
            @Param("inicio") LocalDate inicio,
            @Param("fim") LocalDate fim);
}
