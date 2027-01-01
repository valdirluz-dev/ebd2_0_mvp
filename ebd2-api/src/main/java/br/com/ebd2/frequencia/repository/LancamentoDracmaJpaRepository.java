package br.com.ebd2.frequencia.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.frequencia.domain.LancamentoDracma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LancamentoDracmaJpaRepository extends JpaRepository<LancamentoDracma, UUID> {

    boolean existsByAulaIdAndAlunoIdAndCriterioIdAndOrigem(
            UUID aulaId, UUID alunoId, UUID criterioId, String origem);

    boolean existsByAulaIdAndAlunoIdAndOrigemAndCriterioCodigo(
            UUID aulaId, UUID alunoId, String origem, String codigo);

    @Query("""
            select coalesce(sum(l.valor), 0) from LancamentoDracma l
             where l.aulaId = :aulaId and l.alunoId = :alunoId and l.criterioId = :criterioId
               and l.origem in ('CRITERIO', 'AJUSTE')
            """)
    Long saldoCriterio(@Param("aulaId") UUID aulaId, @Param("alunoId") UUID alunoId,
            @Param("criterioId") UUID criterioId);

    @Query("""
            select l.criterioId as criterioId, sum(l.valor) as liquido
              from LancamentoDracma l
             where l.aulaId = :aulaId and l.alunoId = :alunoId and l.criterioId is not null
               and l.origem in ('CRITERIO', 'AJUSTE')
             group by l.criterioId
            having sum(l.valor) > 0
             order by l.criterioId
            """)
    List<SaldoCriterioProjection> listarSaldosCriterios(
            @Param("aulaId") UUID aulaId, @Param("alunoId") UUID alunoId);

    @Query(value = """
            select ld.criterio_id as "criterioId", ld.valor as liquido
              from lancamento_dracma ld
             where ld.aula_id = :aulaId and ld.aluno_id = :alunoId
               and ld.origem = 'CRITERIO'
               and coalesce((
                   select sum(l.valor)
                     from lancamento_dracma l
                    where l.aula_id = ld.aula_id
                      and l.aluno_id = ld.aluno_id
                      and l.criterio_id = ld.criterio_id
                      and l.origem in ('CRITERIO', 'AJUSTE')
               ), 0) = 0
               and exists (
                   select 1
                     from lancamento_dracma ajuste
                    where ajuste.aula_id = ld.aula_id
                      and ajuste.aluno_id = ld.aluno_id
                      and ajuste.criterio_id = ld.criterio_id
                      and ajuste.origem = 'AJUSTE'
                      and ajuste.motivo = 'Presença alterada para F'
                      and ajuste.valor < 0
               )
             order by ld.criterio_id
            """, nativeQuery = true)
    List<SaldoCriterioProjection> listarCriteriosRevertidos(
            @Param("aulaId") UUID aulaId, @Param("alunoId") UUID alunoId);

    @Query("""
            select l.valor from LancamentoDracma l
             where l.aulaId = :aulaId and l.alunoId = :alunoId
               and l.criterioId = :criterioId and l.origem = 'CRITERIO'
            """)
    Optional<Integer> buscarValorLancamentoOriginal(@Param("aulaId") UUID aulaId,
            @Param("alunoId") UUID alunoId, @Param("criterioId") UUID criterioId);

    boolean existsByAulaIdAndAlunoIdAndOrigemAndCriterioCodigoIn(
            UUID aulaId, UUID alunoId, String origem, List<String> codigos);

    @Query(value = """
            with aula_anterior as (
                select anterior.id
                  from aula atual
                  join aula anterior
                    on anterior.tipo = atual.tipo
                   and anterior.data < atual.data
                   and anterior.status = 'ATIVA'
                 where atual.id = :aulaId
                   and exists (
                       select 1
                         from lancamento_dracma lanc
                         join criterio crit on crit.id = lanc.criterio_id
                        where lanc.aula_id = anterior.id
                          and lanc.origem = 'CRITERIO'
                          and crit.codigo <> 'PRESENCA'
                   )
                 order by anterior.data desc, anterior.id
                 limit 1
            )
            select ld.aluno_id as "alunoId", c.codigo as codigo
              from aula_anterior aa
              join lancamento_dracma ld on ld.aula_id = aa.id and ld.origem = 'CRITERIO'
              join criterio c on c.id = ld.criterio_id
             where c.codigo <> 'PRESENCA'
             order by ld.aluno_id, c.codigo
            """, nativeQuery = true)
    List<CriterioAnteriorProjection> listarCriteriosAulaAnterior(@Param("aulaId") UUID aulaId);

    interface SaldoCriterioProjection {
        UUID getCriterioId();

        long getLiquido();
    }

    interface CriterioAnteriorProjection {
        UUID getAlunoId();

        String getCodigo();
    }
}
