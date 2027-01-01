package br.com.ebd2.ranking.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.ranking.domain.ResultadoTrimestralEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RankingJpaRepository extends JpaRepository<ResultadoTrimestralEntity, UUID> {

    @Query(value = """
            with metricas as (
                select aluno_id, pontos
                  from vw_pontos_trimestre
                 where trimestre_id = :periodoId
            ),
            frequencias as (
                select aluno_id, presencas, percentual_frequencia as percentual
                  from vw_frequencia_trimestre
                 where trimestre_id = :periodoId
            ),
            base as (
                select u.id as "alunoId",
                       u.nome_usuario as "nomeUsuario",
                       coalesce(m.pontos, 0)::bigint as pontos,
                       coalesce(f.presencas, 0)::integer as presencas,
                       f.percentual
                  from usuario u
                  left join metricas m on m.aluno_id = u.id
                  left join frequencias f on f.aluno_id = u.id
                 where u.perfil = 'ALUNO' and u.ativo = true
            )
            select "alunoId", "nomeUsuario", pontos, presencas, percentual as "percentualFrequencia",
                   rank() over (order by pontos desc, presencas desc)::integer as posicao
              from base
             order by pontos desc, presencas desc, lower("nomeUsuario"), "alunoId"
            """, nativeQuery = true)
    List<ResultadoAtualProjection> listarResultadoAtual(@Param("periodoId") UUID periodoId);

    @Query(value = """
            with ultimas_aulas as (
                select a.id
                  from aula a
                 where a.tipo = 'EBD'
                   and a.status = 'ATIVA'
                   and a.data <= :hoje
                   and a.data between (
                       select p.data_inicio from periodo p where p.id = :periodoId
                   ) and (
                       select p.data_fim from periodo p where p.id = :periodoId
                   )
                   and exists (
                       select 1 from frequencia f where f.aula_id = a.id
                   )
                 order by a.data desc, a.id
                 limit 3
            )
            select distinct f.aluno_id
              from frequencia f
              join ultimas_aulas ua on ua.id = f.aula_id
             where f.situacao = 'F'
            """, nativeQuery = true)
    Set<UUID> listarAlunosComFaltaNasUltimasTres(
            @Param("periodoId") UUID periodoId, @Param("hoje") LocalDate hoje);

    @Query("""
            select r.alunoId as alunoId, u.nomeUsuario as nomeUsuario, r.posicao as posicao,
                   r.pontos as pontos, r.presencas as presencas,
                   r.percentualFrequencia as percentualFrequencia, r.elegivel as elegivel,
                   r.motivoInelegibilidade as motivoInelegivel, r.premiado as premiado
              from ResultadoTrimestralEntity r
              join r.aluno u
             where r.trimestreId = :periodoId
             order by r.posicao, lower(u.nomeUsuario), r.alunoId
            """)
    List<ResultadoArquivadoProjection> listarResultadoArquivado(@Param("periodoId") UUID periodoId);

    @Modifying
    @Query("delete from ResultadoTrimestralEntity r where r.trimestreId = :periodoId")
    int excluirResultadosDoTrimestre(@Param("periodoId") UUID periodoId);

    @Query(value = """
            with periodo_alvo as (
                select data_inicio, data_fim
                  from periodo
                 where id = :periodoId and tipo = 'TRIMESTRE'
            ),
            aulas_com_frequencia as (
                select a.id
                  from aula a
                  cross join periodo_alvo p
                 where a.tipo = 'EBD'
                   and a.status = 'ATIVA'
                   and a.data between p.data_inicio and p.data_fim
                   and exists (
                       select 1 from frequencia f where f.aula_id = a.id
                   )
            ),
            total_aulas as (
                select count(*)::integer as total
                  from aulas_com_frequencia
            ),
            frequencias_aluno as (
                select u.id as "alunoId",
                       u.nome_usuario as "nomeUsuario",
                       count(f.id) filter (where f.situacao = 'P')::integer as presencas,
                       count(f.id)::integer as "aulasRegistradas"
                  from usuario u
                  cross join aulas_com_frequencia a
                  left join frequencia f
                    on f.aula_id = a.id and f.aluno_id = u.id
                 where u.perfil = 'ALUNO' and u.ativo = true
                 group by u.id, u.nome_usuario
            ),
            max_presencas as (
                select max(presencas) as maximo
                  from frequencias_aluno
            )
            select f."alunoId", f."nomeUsuario",
                   f.presencas = t.total
                       and f."aulasRegistradas" = t.total
                       and t.total > 0 as "cemPorCento",
                   f.presencas = m.maximo and m.maximo > 0 as "alunoModelo"
              from frequencias_aluno f
              cross join total_aulas t
              cross join max_presencas m
             where (f.presencas = t.total
                        and f."aulasRegistradas" = t.total
                        and t.total > 0)
                or (f.presencas = m.maximo and m.maximo > 0)
             order by lower(f."nomeUsuario"), f."alunoId"
            """, nativeQuery = true)
    List<AlunoBadgeProjection> listarAlunosParaBadgesEncerramento(@Param("periodoId") UUID periodoId);

    @Query(value = """
            select presencas, aulas_registradas as "aulasTotal",
                   percentual_frequencia as percentual
              from vw_frequencia_trimestre
             where aluno_id = :alunoId and trimestre_id = :periodoId
            """, nativeQuery = true)
    FrequenciaTrimestreProjection buscarFrequenciaTrimestre(
            @Param("alunoId") UUID alunoId, @Param("periodoId") UUID periodoId);

    @Query(value = """
            with ultimas_aulas as (
                select a.id, a.data
                  from aula a
                 where a.tipo = 'EBD'
                   and a.status = 'ATIVA'
                   and a.data <= :hoje
                   and a.data between (
                       select p.data_inicio from periodo p where p.id = :periodoId
                   ) and (
                       select p.data_fim from periodo p where p.id = :periodoId
                   )
                   and exists (
                       select 1 from frequencia f where f.aula_id = a.id
                   )
                 order by a.data desc, a.id
                 limit 3
            )
            select ua.id as "aulaId", ua.data, f.situacao
              from ultimas_aulas ua
              left join frequencia f on f.aula_id = ua.id and f.aluno_id = :alunoId
             order by ua.data desc, ua.id
            """, nativeQuery = true)
    List<AulaFrequenciaProjection> listarUltimasAulas(
            @Param("alunoId") UUID alunoId,
            @Param("periodoId") UUID periodoId,
            @Param("hoje") LocalDate hoje);

    @Query(value = """
            with ativos as (
                select id
                  from usuario
                 where perfil = 'ALUNO' and ativo = true
            ),
            grupos(grupo) as (
                values ('PRESENCA'), ('BIBLIA'), ('PERGUNTAS'), ('INTERACAO'),
                       ('PONTUALIDADE'), ('AULA_MINISTRADA'), ('VISITANTES')
            ),
            pontos_por_aluno as (
                select a.id as aluno_id, g.grupo,
                       coalesce(sum(v.pontos), 0)::integer as pontos
                  from ativos a
                  cross join grupos g
                  left join vw_pontos_grupo_trimestre v
                    on v.aluno_id = a.id
                   and v.grupo = g.grupo
                   and (:periodoId is null or v.trimestre_id = :periodoId)
                 group by a.id, g.grupo
            )
            select grupo,
                   max(pontos) filter (where aluno_id = :alunoId)::integer as "pontosAluno",
                   round(avg(pontos), 2) as "mediaTurma"
              from pontos_por_aluno
             group by grupo
             order by array_position(
                 array['PRESENCA','BIBLIA','PERGUNTAS','INTERACAO','PONTUALIDADE','AULA_MINISTRADA','VISITANTES'],
                 grupo)
            """, nativeQuery = true)
    List<PontosGrupoProjection> listarPontosPorGrupo(
            @Param("alunoId") UUID alunoId, @Param("periodoId") UUID periodoId);

    @Query(value = """
            select exists (
                select 1
                  from vw_pontos_grupo_trimestre v
                  join usuario u on u.id = v.aluno_id
                 where u.perfil = 'ALUNO' and u.ativo = true
                   and (:periodoId is null or v.trimestre_id = :periodoId)
            )
            """, nativeQuery = true)
    boolean existeLancamentoNaEscala(@Param("periodoId") UUID periodoId);

    @Query(value = """
            with semestre_atual as (
                select ano, semestre
                  from vw_semestre
                 where :hoje between data_inicio and data_fim
            ),
            presencas_scope as (
                select f.aluno_id,
                       count(*) filter (where f.situacao = 'P') as presencas
                  from frequencia f
                  join aula a on a.id = f.aula_id
                 where :escopo = 'GERAL'
                   and a.tipo = 'EBD' and a.status = 'ATIVA'
                 group by f.aluno_id
                union all
                select aluno_id, presencas
                  from vw_frequencia_trimestre
                 where :escopo <> 'GERAL' and trimestre_id = :periodoId
            ),
            metricas as (
                select id as aluno_id, saldo_dracmas as valor
                  from usuario
                 where :tipo = 'DRACMAS' and :escopo = 'GERAL'
                union all
                select aluno_id, dracmas as valor
                  from vw_dracmas_trimestre
                 where :tipo = 'DRACMAS' and :escopo <> 'GERAL'
                   and trimestre_id = :periodoId
                union all
                select aluno_id, sum(pontos) as valor
                  from vw_pontos_trimestre
                 where :tipo = 'DESEMPENHO' and :escopo = 'GERAL'
                 group by aluno_id
                union all
                select aluno_id, pontos as valor
                  from vw_pontos_trimestre
                 where :tipo = 'DESEMPENHO' and :escopo <> 'GERAL'
                   and trimestre_id = :periodoId
            ),
            pontuacao as (
                select u.id as aluno_id,
                       coalesce(m.valor, 0)::bigint as valor
                  from usuario u
                  left join metricas m on m.aluno_id = u.id
            ),
            base as (
                select u.id as "alunoId",
                       u.nome_usuario as "nomeUsuario",
                       u.foto_caminho as "fotoUrl",
                       bp.imagem_url as "backgroundUrl",
                       pt.valor,
                       coalesce(ps.presencas, 0)::bigint as presencas,
                       (fs.aluno_id is not null
                           and coalesce(fs.percentual_frequencia, 100) < :limiteInatividade) as inativo
                  from usuario u
                  join pontuacao pt on pt.aluno_id = u.id
                  left join produto bp on bp.id = u.background_produto_id
                  left join presencas_scope ps on ps.aluno_id = u.id
                  left join vw_frequencia_semestre fs
                    on fs.aluno_id = u.id
                   and exists (
                       select 1 from semestre_atual sa
                        where sa.ano = fs.ano and sa.semestre = fs.semestre
                   )
                 where u.perfil = 'ALUNO' and u.ativo = true
            ),
            ranqueado as (
                select base.*,
                       case when inativo then null
                            else rank() over (
                                partition by inativo
                                order by valor desc, presencas desc
                            )
                       end as posicao
                  from base
            )
            select "alunoId", "nomeUsuario", "fotoUrl", "backgroundUrl", valor,
                   presencas, inativo, posicao
              from ranqueado
             order by inativo, posicao nulls last, lower("nomeUsuario"), "alunoId"
            """, nativeQuery = true)
    List<LinhaRankingProjection> listarRanking(
            @Param("tipo") String tipo,
            @Param("escopo") String escopo,
            @Param("periodoId") UUID periodoId,
            @Param("hoje") LocalDate hoje,
            @Param("limiteInatividade") int limiteInatividade);

    interface ResultadoAtualProjection {
        UUID getAlunoId();

        String getNomeUsuario();

        Integer getPosicao();

        Long getPontos();

        Integer getPresencas();

        BigDecimal getPercentualFrequencia();
    }

    interface ResultadoArquivadoProjection {
        UUID getAlunoId();

        String getNomeUsuario();

        Integer getPosicao();

        Integer getPontos();

        Integer getPresencas();

        BigDecimal getPercentualFrequencia();

        Boolean getElegivel();

        String getMotivoInelegivel();

        Boolean getPremiado();
    }

    interface AlunoBadgeProjection {
        UUID getAlunoId();

        String getNomeUsuario();

        Boolean getCemPorCento();

        Boolean getAlunoModelo();
    }

    interface FrequenciaTrimestreProjection {
        Integer getPresencas();

        Integer getAulasTotal();

        BigDecimal getPercentual();
    }

    interface AulaFrequenciaProjection {
        UUID getAulaId();

        LocalDate getData();

        String getSituacao();
    }

    interface PontosGrupoProjection {
        String getGrupo();

        Integer getPontosAluno();

        BigDecimal getMediaTurma();
    }

    interface LinhaRankingProjection {
        UUID getAlunoId();

        String getNomeUsuario();

        String getFotoUrl();

        String getBackgroundUrl();

        Long getValor();

        Long getPresencas();

        Boolean getInativo();

        Long getPosicao();
    }
}
