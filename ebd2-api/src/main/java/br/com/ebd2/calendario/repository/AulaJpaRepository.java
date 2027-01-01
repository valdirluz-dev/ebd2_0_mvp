package br.com.ebd2.calendario.repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.calendario.domain.AulaEntity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AulaJpaRepository extends JpaRepository<AulaEntity, UUID> {

    @Query("""
            select a from AulaEntity a
             where (:de is null or a.data >= :de)
               and (:ate is null or a.data <= :ate)
               and (:tipo is null or :tipo = '' or a.tipo = :tipo)
             order by a.data, a.tipo
            """)
    List<AulaEntity> filtrar(
            @Param("de") LocalDate de, @Param("ate") LocalDate ate,
            @Param("tipo") String tipo, Pageable pageable);

    List<AulaEntity> findAllByDataBetweenOrderByDataAscTipoAsc(LocalDate inicio, LocalDate fim);

    @Query(value = """
            select a.id as "aulaId",
                   exists(select 1 from frequencia f where f.aula_id = a.id)
                    or exists(select 1 from visita v where v.aula_id = a.id)
                    or exists(select 1 from lancamento_dracma l where l.aula_id = a.id)
                       as "temRegistros"
              from aula a
             where a.id in (:ids)
            """, nativeQuery = true)
    List<AulaRegistrosProjection> buscarRegistros(@Param("ids") Collection<UUID> ids);

    @Query(value = "select fn_gera_aulas_padrao(:inicio, :fim)", nativeQuery = true)
    int gerarPadrao(@Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update AulaEntity a set a.status = 'CANCELADA' where a.id = :id")
    int cancelar(@Param("id") UUID id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update AulaEntity a set a.data = :data where a.id = :id")
    int realocar(@Param("id") UUID id, @Param("data") LocalDate data);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update AulaEntity a set a.ultimaDoTrimestre = :valor where a.id = :id")
    int atualizarUltima(@Param("id") UUID id, @Param("valor") boolean valor);

    interface AulaRegistrosProjection {
        UUID getAulaId();

        boolean getTemRegistros();
    }
}
