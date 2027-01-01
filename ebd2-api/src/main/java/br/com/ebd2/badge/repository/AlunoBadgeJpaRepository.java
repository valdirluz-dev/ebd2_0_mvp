package br.com.ebd2.badge.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.badge.domain.AlunoBadge;
import br.com.ebd2.badge.domain.AlunoBadgeId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AlunoBadgeJpaRepository extends JpaRepository<AlunoBadge, AlunoBadgeId> {

    @Query("""
            select b.id as id, b.nome as nome, b.imagemCaminho as imagemCaminho
              from AlunoBadge ab
              join ab.badge b
             where ab.id.alunoId = :alunoId and ab.removidoEm is null
             order by lower(b.nome), b.id
            """)
    List<BadgeAlunoProjection> listarAtivos(@Param("alunoId") UUID alunoId);

    boolean existsByIdAlunoIdAndIdBadgeIdAndRemovidoEmIsNull(UUID alunoId, UUID badgeId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update AlunoBadge ab
               set ab.removidoEm = null, ab.concedidoEm = current_timestamp
             where ab.id.alunoId = :alunoId and ab.id.badgeId = :badgeId
            """)
    int restaurar(@Param("alunoId") UUID alunoId, @Param("badgeId") UUID badgeId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update AlunoBadge ab
               set ab.removidoEm = current_timestamp
             where ab.id.alunoId = :alunoId and ab.id.badgeId = :badgeId
               and ab.removidoEm is null
            """)
    int remover(@Param("alunoId") UUID alunoId, @Param("badgeId") UUID badgeId);

    @Query("""
            select ab from AlunoBadge ab
             where ab.id.alunoId = :alunoId and ab.id.badgeId = :badgeId
            """)
    Optional<AlunoBadge> buscarConcessao(
            @Param("alunoId") UUID alunoId, @Param("badgeId") UUID badgeId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = """
            insert into aluno_badge (aluno_id, badge_id)
            select :alunoId, b.id
              from badge b
             where b.codigo = :codigo
            on conflict (aluno_id, badge_id) do nothing
            """, nativeQuery = true)
    int concederPorCodigo(@Param("alunoId") UUID alunoId, @Param("codigo") String codigo);

    @Query(value = """
            with concedido as (
                insert into aluno_badge (aluno_id, badge_id)
                select :alunoId, b.id
                  from badge b
                 where b.codigo = :codigo
                on conflict (aluno_id, badge_id) do nothing
                returning badge_id
            )
            select b.nome
              from concedido c
              join badge b on b.id = c.badge_id
            """, nativeQuery = true)
    Optional<String> concederPorCodigoSeNovo(
            @Param("alunoId") UUID alunoId, @Param("codigo") String codigo);
}
