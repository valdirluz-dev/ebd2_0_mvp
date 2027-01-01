package br.com.ebd2.estatisticas.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class EstatisticasRepository {

    private final JdbcTemplate jdbc;

    public EstatisticasRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Periodo> buscarPeriodo(UUID periodoId) {
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim
                  from periodo
                 where id = ? and tipo = 'TRIMESTRE'
                """, (rs, rowNum) -> new Periodo(
                rs.getObject("id", UUID.class),
                rs.getString("rotulo"),
                rs.getDate("data_inicio").toLocalDate(),
                rs.getDate("data_fim").toLocalDate()), periodoId).stream().findFirst();
    }

    public Optional<Periodo> buscarTrimestreAtual(LocalDate hoje) {
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim
                  from periodo
                 where tipo = 'TRIMESTRE' and ? between data_inicio and data_fim
                """, (rs, rowNum) -> new Periodo(
                rs.getObject("id", UUID.class),
                rs.getString("rotulo"),
                rs.getDate("data_inicio").toLocalDate(),
                rs.getDate("data_fim").toLocalDate()), hoje).stream().findFirst();
    }

    public List<FrequenciaAula> listarFrequenciaPorAula(UUID periodoId) {
        return jdbc.query("""
                select a.id as aula_id, a.data,
                       count(f.id) filter (where f.situacao = 'P')::integer as presentes,
                       count(f.id)::integer as total
                  from aula a
                  join periodo p
                    on p.id = ? and a.data between p.data_inicio and p.data_fim
                  join frequencia f on f.aula_id = a.id
                  join usuario u on u.id = f.aluno_id
                                and u.perfil = 'ALUNO' and u.ativo = true
                 where a.tipo = 'EBD' and a.status = 'ATIVA'
                 group by a.id, a.data
                 order by a.data, a.id
                """, (rs, rowNum) -> new FrequenciaAula(
                rs.getObject("aula_id", UUID.class),
                rs.getDate("data").toLocalDate(),
                rs.getInt("presentes"),
                rs.getInt("total")), periodoId);
    }

    public List<DracmasGrupo> listarDracmasPorGrupo(UUID periodoId) {
        return jdbc.query("""
                with grupos(grupo) as (
                    values ('PRESENCA'), ('BIBLIA'), ('PERGUNTAS'), ('INTERACAO'),
                           ('PONTUALIDADE'), ('AULA_MINISTRADA'), ('VISITANTES')
                ),
                lancamentos as (
                    select case when l.visitante_trimestre_id is not null
                                then 'VISITANTES'
                                else c.grupo
                           end as grupo,
                           sum(l.valor) as dracmas
                      from lancamento_dracma l
                      join usuario u on u.id = l.aluno_id
                                    and u.perfil = 'ALUNO' and u.ativo = true
                      left join criterio c on c.id = l.criterio_id
                     where l.trimestre_id = ? and l.conta_pontos
                     group by 1
                )
                select g.grupo, coalesce(l.dracmas, 0)::bigint as dracmas
                  from grupos g
                  left join lancamentos l on l.grupo = g.grupo
                 order by array_position(
                     array['PRESENCA','BIBLIA','PERGUNTAS','INTERACAO',
                           'PONTUALIDADE','AULA_MINISTRADA','VISITANTES'],
                     g.grupo)
                """, (rs, rowNum) -> new DracmasGrupo(
                rs.getString("grupo"), rs.getLong("dracmas")), periodoId);
    }

    public List<EvolucaoSemana> listarEvolucao(UUID periodoId) {
        return jdbc.query("""
                with lancamentos as (
                    select l.valor,
                           case when l.aula_id is not null then a.data
                                else (l.created_at at time zone 'America/Recife')::date
                           end as competencia
                      from lancamento_dracma l
                      join usuario u on u.id = l.aluno_id
                                    and u.perfil = 'ALUNO' and u.ativo = true
                      left join aula a on a.id = l.aula_id
                     where l.trimestre_id = ? and l.conta_pontos
                )
                select ((date_trunc('week', competencia)::date) + 6) as semana,
                       sum(valor)::bigint as dracmas
                  from lancamentos
                 group by 1
                 order by 1
                """, (rs, rowNum) -> new EvolucaoSemana(
                rs.getDate("semana").toLocalDate(), rs.getLong("dracmas")), periodoId);
    }

    public List<AlunoResumo> listarAusentes(UUID periodoId) {
        return jdbc.query("""
                with ultima_aula as (
                    select a.id
                      from aula a
                      join periodo p
                        on p.id = ? and a.data between p.data_inicio and p.data_fim
                     where a.tipo = 'EBD' and a.status = 'ATIVA'
                       and exists (select 1 from frequencia f where f.aula_id = a.id)
                     order by a.data desc, a.id desc
                     limit 1
                )
                select u.id as aluno_id, u.nome_usuario
                  from ultima_aula ua
                  join frequencia f on f.aula_id = ua.id and f.situacao = 'F'
                  join usuario u on u.id = f.aluno_id
                                and u.perfil = 'ALUNO' and u.ativo = true
                 order by lower(u.nome_usuario), u.id
                """, (rs, rowNum) -> new AlunoResumo(
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario")), periodoId);
    }

    public List<AlunoResumo> listarInativos(UUID periodoId, int percentualMinimo) {
        return jdbc.query("""
                select u.id as aluno_id, u.nome_usuario
                  from periodo p
                  join vw_semestre s
                    on p.id = any(s.trimestre_ids)
                  join vw_frequencia_semestre fs
                    on fs.ano = s.ano and fs.semestre = s.semestre
                  join usuario u on u.id = fs.aluno_id
                                and u.perfil = 'ALUNO' and u.ativo = true
                 where p.id = ? and p.tipo = 'TRIMESTRE'
                   and fs.percentual_frequencia < ?
                 order by lower(u.nome_usuario), u.id
                """, (rs, rowNum) -> new AlunoResumo(
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario")), periodoId, percentualMinimo);
    }

    public record Periodo(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
    }

    public record FrequenciaAula(UUID aulaId, LocalDate data, int presentes, int total) {
    }

    public record DracmasGrupo(String grupo, long dracmas) {
    }

    public record EvolucaoSemana(LocalDate semana, long dracmas) {
    }

    public record AlunoResumo(UUID alunoId, String nomeUsuario) {
    }
}
