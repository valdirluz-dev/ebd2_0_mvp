package br.com.ebd2.estatisticas.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EstatisticasJpaRepository extends JpaRepository<PeriodoCalendarioEntity, UUID> {

    Optional<PeriodoCalendarioEntity> findByIdAndTipo(UUID id, String tipo);

    Optional<PeriodoCalendarioEntity> findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
            String tipo, LocalDate dataInicio, LocalDate dataFim);

    @Query(value = """
            select a.id as "aulaId", a.data as data,
                   count(f.id) filter (where f.situacao = 'P')::integer as presentes,
                   count(f.id)::integer as total
              from aula a
              join periodo p on p.id = :periodoId
                           and a.data between p.data_inicio and p.data_fim
              join frequencia f on f.aula_id = a.id
              join usuario u on u.id = f.aluno_id
                            and u.perfil = 'ALUNO' and u.ativo = true
             where a.tipo = 'EBD' and a.status = 'ATIVA'
             group by a.id, a.data
             order by a.data, a.id
            """, nativeQuery = true)
    List<FrequenciaAulaProjection> listarFrequenciaPorAula(@Param("periodoId") UUID periodoId);

    @Query(value = """
            with grupos(grupo) as (
                values ('PRESENCA'), ('BIBLIA'), ('PERGUNTAS'), ('INTERACAO'),
                       ('PONTUALIDADE'), ('AULA_MINISTRADA'), ('VISITANTES')
            ),
            lancamentos as (
                select case when l.visitante_trimestre_id is not null then 'VISITANTES'
                            else c.grupo end as grupo,
                       sum(l.valor) as dracmas
                  from lancamento_dracma l
                  join usuario u on u.id = l.aluno_id
                                and u.perfil = 'ALUNO' and u.ativo = true
                  left join criterio c on c.id = l.criterio_id
                 where l.trimestre_id = :periodoId and l.conta_pontos
                 group by 1
            )
            select g.grupo as grupo, coalesce(l.dracmas, 0)::bigint as dracmas
              from grupos g
              left join lancamentos l on l.grupo = g.grupo
             order by array_position(
                 array['PRESENCA','BIBLIA','PERGUNTAS','INTERACAO',
                       'PONTUALIDADE','AULA_MINISTRADA','VISITANTES'], g.grupo)
            """, nativeQuery = true)
    List<DracmasGrupoProjection> listarDracmasPorGrupo(@Param("periodoId") UUID periodoId);

    @Query(value = """
            with lancamentos as (
                select l.valor,
                       case when l.aula_id is not null then a.data
                            else (l.created_at at time zone 'America/Recife')::date
                       end as competencia
                  from lancamento_dracma l
                  join usuario u on u.id = l.aluno_id
                                and u.perfil = 'ALUNO' and u.ativo = true
                  left join aula a on a.id = l.aula_id
                 where l.trimestre_id = :periodoId and l.conta_pontos
            )
            select ((date_trunc('week', competencia)::date) + 6) as semana,
                   sum(valor)::bigint as dracmas
              from lancamentos
             group by 1
             order by 1
            """, nativeQuery = true)
    List<EvolucaoSemanaProjection> listarEvolucao(@Param("periodoId") UUID periodoId);

    @Query(value = """
            with ultima_aula as (
                select a.id
                  from aula a
                  join periodo p on p.id = :periodoId
                               and a.data between p.data_inicio and p.data_fim
                 where a.tipo = 'EBD' and a.status = 'ATIVA'
                   and exists (select 1 from frequencia f where f.aula_id = a.id)
                 order by a.data desc, a.id desc
                 limit 1
            )
            select u.id as "alunoId", u.nome_usuario as "nomeUsuario"
              from ultima_aula ua
              join frequencia f on f.aula_id = ua.id and f.situacao = 'F'
              join usuario u on u.id = f.aluno_id
                            and u.perfil = 'ALUNO' and u.ativo = true
             order by lower(u.nome_usuario), u.id
            """, nativeQuery = true)
    List<AlunoResumoProjection> listarAusentes(@Param("periodoId") UUID periodoId);

    @Query(value = """
            select u.id as "alunoId", u.nome_usuario as "nomeUsuario"
              from periodo p
              join vw_semestre s on p.id = any(s.trimestre_ids)
              join vw_frequencia_semestre fs
                on fs.ano = s.ano and fs.semestre = s.semestre
              join usuario u on u.id = fs.aluno_id
                            and u.perfil = 'ALUNO' and u.ativo = true
             where p.id = :periodoId and p.tipo = 'TRIMESTRE'
               and fs.percentual_frequencia < :percentualMinimo
             order by lower(u.nome_usuario), u.id
            """, nativeQuery = true)
    List<AlunoResumoProjection> listarInativos(
            @Param("periodoId") UUID periodoId,
            @Param("percentualMinimo") int percentualMinimo);

    interface FrequenciaAulaProjection {
        UUID getAulaId();
        LocalDate getData();
        int getPresentes();
        int getTotal();
    }

    interface DracmasGrupoProjection {
        String getGrupo();
        long getDracmas();
    }

    interface EvolucaoSemanaProjection {
        LocalDate getSemana();
        long getDracmas();
    }

    interface AlunoResumoProjection {
        UUID getAlunoId();
        String getNomeUsuario();
    }
}
