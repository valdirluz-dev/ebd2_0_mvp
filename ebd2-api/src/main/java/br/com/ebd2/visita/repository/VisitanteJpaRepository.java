package br.com.ebd2.visita.repository;

import java.util.UUID;

import br.com.ebd2.visita.domain.VisitanteEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface VisitanteJpaRepository extends JpaRepository<VisitanteEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from VisitanteEntity v where v.id = :id")
    java.util.Optional<VisitanteEntity> bloquearPorId(@Param("id") UUID id);

    @Modifying
    @Query("update VisitanteEntity v set v.alunoId = :alunoId where v.id = :visitanteId")
    int aprovar(@Param("visitanteId") UUID visitanteId, @Param("alunoId") UUID alunoId);

    @Query("select count(v) from VisitanteEntity v")
    long contarVisitantes();

    @Query(value = """
            select v.id as id, v.nome as nome, v.convertido as convertido,
                   count(distinct a.id) as visitas
              from VisitanteEntity v
              left join VisitaEntity vi on vi.visitanteId = v.id
              left join AulaEntity a on a.id = vi.aulaId
                   and :inicio is not null and a.data between :inicio and :fim
             group by v.id, v.nome, v.convertido
             order by lower(v.nome), v.id
            """, countQuery = "select count(v) from VisitanteEntity v")
    Page<VisitanteListaProjection> listar(
            @Param("inicio") java.time.LocalDate inicio,
            @Param("fim") java.time.LocalDate fim,
            Pageable pageable);

    interface VisitanteListaProjection {
        UUID getId();

        String getNome();

        boolean getConvertido();

        long getVisitas();
    }
}
