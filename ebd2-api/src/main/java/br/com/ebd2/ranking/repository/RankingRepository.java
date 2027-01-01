package br.com.ebd2.ranking.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import br.com.ebd2.ranking.dto.ResultadoTrimestralResponse;
import br.com.ebd2.comum.parametro.ParametroService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RankingRepository {
    private final JdbcTemplate jdbc;
    private final ParametroService parametros;

    public RankingRepository(JdbcTemplate jdbc) {
        this(jdbc, null);
    }

    @Autowired
    public RankingRepository(JdbcTemplate jdbc, ParametroService parametros) {
        this.jdbc = jdbc;
        this.parametros = parametros;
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

    public Optional<PeriodoResultado> buscarPeriodoResultado(UUID periodoId) {
        return jdbc.query("""
                select id, rotulo, encerrado_em
                  from periodo
                 where id = ? and tipo = 'TRIMESTRE'
                """, (rs, rowNum) -> new PeriodoResultado(
                rs.getObject("id", UUID.class),
                rs.getString("rotulo"),
                rs.getTimestamp("encerrado_em") == null
                        ? null : rs.getTimestamp("encerrado_em").toInstant()),
                periodoId).stream().findFirst();
    }

    public Optional<PeriodoResultado> bloquearPeriodoResultado(UUID periodoId) {
        return jdbc.query("""
                select id, rotulo, encerrado_em
                  from periodo
                 where id = ? and tipo = 'TRIMESTRE'
                 for update
                """, (rs, rowNum) -> new PeriodoResultado(
                rs.getObject("id", UUID.class),
                rs.getString("rotulo"),
                rs.getTimestamp("encerrado_em") == null
                        ? null : rs.getTimestamp("encerrado_em").toInstant()),
                periodoId).stream().findFirst();
    }

    public List<ResultadoBase> listarResultadoAtual(UUID periodoId) {
        return jdbc.query("""
                with metricas as (
                    select aluno_id, pontos
                      from vw_pontos_trimestre
                     where trimestre_id = ?
                ),
                frequencias as (
                    select aluno_id, presencas, percentual_frequencia as percentual
                      from vw_frequencia_trimestre
                     where trimestre_id = ?
                ),
                base as (
                    select u.id as aluno_id,
                           u.nome_usuario,
                           coalesce(m.pontos, 0)::bigint as pontos,
                           coalesce(f.presencas, 0)::integer as presencas,
                           f.percentual
                      from usuario u
                      left join metricas m on m.aluno_id = u.id
                      left join frequencias f on f.aluno_id = u.id
                     where u.perfil = 'ALUNO' and u.ativo = true
                )
                select aluno_id, nome_usuario, pontos, presencas, percentual,
                       rank() over (order by pontos desc, presencas desc)::integer as posicao
                  from base
                 order by pontos desc, presencas desc, lower(nome_usuario), aluno_id
                """, (rs, rowNum) -> new ResultadoBase(
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getInt("posicao"),
                rs.getLong("pontos"),
                rs.getInt("presencas"),
                rs.getBigDecimal("percentual")), periodoId, periodoId);
    }

    public Set<UUID> listarAlunosComFaltaNasUltimasTres(UUID periodoId, LocalDate hoje) {
        return Set.copyOf(jdbc.query("""
                with ultimas_aulas as (
                    select a.id
                      from aula a
                     where a.tipo = 'EBD'
                       and a.status = 'ATIVA'
                       and a.data <= ?
                       and a.data between (
                           select p.data_inicio from periodo p where p.id = ?
                       ) and (
                           select p.data_fim from periodo p where p.id = ?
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
                """, (rs, rowNum) -> rs.getObject("aluno_id", UUID.class),
                hoje, periodoId, periodoId));
    }

    public List<ResultadoTrimestralResponse> listarResultadoArquivado(UUID periodoId) {
        return jdbc.query("""
                select r.aluno_id, u.nome_usuario, r.posicao, r.pontos, r.presencas,
                       r.percentual_frequencia, r.elegivel, r.motivo_inelegibilidade, r.premiado
                  from resultado_trimestral r
                  join usuario u on u.id = r.aluno_id
                 where r.trimestre_id = ?
                 order by r.posicao, lower(u.nome_usuario), r.aluno_id
                """, (rs, rowNum) -> new ResultadoTrimestralResponse(
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getInt("posicao"),
                rs.getLong("pontos"),
                rs.getInt("presencas"),
                rs.getBigDecimal("percentual_frequencia"),
                rs.getBoolean("elegivel"),
                rs.getString("motivo_inelegibilidade"),
                rs.getBoolean("premiado")), periodoId);
    }

    public void arquivarResultado(UUID periodoId, List<ResultadoTrimestralResponse> resultados) {
        jdbc.update("delete from resultado_trimestral where trimestre_id = ?", periodoId);
        jdbc.batchUpdate("""
                insert into resultado_trimestral
                    (id, trimestre_id, aluno_id, pontos, presencas, percentual_frequencia,
                     posicao, elegivel, motivo_inelegibilidade, premiado)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, resultados, resultados.size(), (statement, resultado) -> {
            statement.setObject(1, UUID.randomUUID());
            statement.setObject(2, periodoId);
            statement.setObject(3, resultado.alunoId());
            statement.setLong(4, resultado.pontos());
            statement.setInt(5, resultado.presencas());
            statement.setBigDecimal(6, resultado.percentualFrequencia());
            statement.setInt(7, resultado.posicao());
            statement.setBoolean(8, resultado.elegivel());
            statement.setString(9, resultado.motivoInelegivel());
            statement.setBoolean(10, resultado.premiado());
        });
        jdbc.update("""
                update periodo
                   set encerrado_em = current_timestamp
                 where id = ? and tipo = 'TRIMESTRE' and encerrado_em is null
                """, periodoId);
    }

    public void reabrirPeriodo(UUID periodoId) {
        jdbc.update("delete from resultado_trimestral where trimestre_id = ?", periodoId);
        jdbc.update("""
                update periodo set encerrado_em = null
                 where id = ? and tipo = 'TRIMESTRE'
                """, periodoId);
    }

    public List<AlunoBadgeEncerramento> listarAlunosParaBadgesEncerramento(UUID periodoId) {
        return jdbc.query("""
                with periodo_alvo as (
                    select data_inicio, data_fim
                      from periodo
                     where id = ? and tipo = 'TRIMESTRE'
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
                    select u.id as aluno_id,
                           u.nome_usuario,
                           count(f.id) filter (where f.situacao = 'P')::integer as presencas,
                           count(f.id)::integer as aulas_registradas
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
                select f.aluno_id, f.nome_usuario,
                       f.presencas = t.total
                           and f.aulas_registradas = t.total
                           and t.total > 0 as cem_por_cento,
                       f.presencas = m.maximo and m.maximo > 0 as aluno_modelo
                  from frequencias_aluno f
                  cross join total_aulas t
                  cross join max_presencas m
                 where (f.presencas = t.total
                            and f.aulas_registradas = t.total
                            and t.total > 0)
                    or (f.presencas = m.maximo and m.maximo > 0)
                 order by lower(f.nome_usuario), f.aluno_id
                """, (rs, rowNum) -> new AlunoBadgeEncerramento(
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getBoolean("cem_por_cento"),
                rs.getBoolean("aluno_modelo")), periodoId);
    }

    public boolean alunoExiste(UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from usuario
                     where id = ? and perfil = 'ALUNO'
                )
                """, Boolean.class, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public List<LinhaRanking> listarRanking(
            TipoRanking tipo, EscopoRanking escopo, UUID trimestreId, LocalDate hoje) {
        String sql = sqlRanking(tipo, escopo);
        int limiteInatividade = parametros == null
                ? ParametroService.padrao("PRESENCA_MINIMA_ATIVO_PCT")
                : parametros.obter("PRESENCA_MINIMA_ATIVO_PCT");
        Object[] parametros = escopo == EscopoRanking.GERAL
                ? new Object[]{hoje, limiteInatividade}
                : new Object[]{hoje, trimestreId, trimestreId, limiteInatividade};
        return jdbc.query(sql, (rs, rowNum) -> mapearLinha(rs), parametros);
    }

    public Optional<FrequenciaTrimestre> buscarFrequenciaTrimestre(UUID alunoId, UUID trimestreId) {
        return jdbc.query("""
                select presencas, aulas_registradas as aulas_total,
                       percentual_frequencia as percentual
                  from vw_frequencia_trimestre
                 where aluno_id = ? and trimestre_id = ?
                """, (rs, rowNum) -> new FrequenciaTrimestre(
                rs.getInt("presencas"),
                rs.getInt("aulas_total"),
                rs.getBigDecimal("percentual")), alunoId, trimestreId).stream().findFirst();
    }

    public List<AulaFrequencia> listarUltimasAulas(UUID alunoId, UUID trimestreId, LocalDate hoje) {
        return jdbc.query("""
                with ultimas_aulas as (
                    select a.id, a.data
                      from aula a
                     where a.tipo = 'EBD'
                       and a.status = 'ATIVA'
                       and a.data <= ?
                       and a.data between (
                           select p.data_inicio from periodo p where p.id = ?
                       ) and (
                           select p.data_fim from periodo p where p.id = ?
                       )
                       and exists (
                           select 1 from frequencia f where f.aula_id = a.id
                       )
                     order by a.data desc, a.id
                     limit 3
                )
                select ua.id as aula_id, ua.data, f.situacao
                  from ultimas_aulas ua
                  left join frequencia f on f.aula_id = ua.id and f.aluno_id = ?
                 order by ua.data desc, ua.id
                """, (rs, rowNum) -> new AulaFrequencia(
                rs.getObject("aula_id", UUID.class),
                rs.getDate("data").toLocalDate(),
                rs.getString("situacao")), hoje, trimestreId, trimestreId, alunoId);
    }

    public List<PontosGrupo> listarPontosPorGrupo(UUID alunoId, UUID trimestreId) {
        String filtroTrimestre = trimestreId == null ? "" : "and v.trimestre_id = ?";
        Object[] parametros = trimestreId == null
                ? new Object[]{alunoId}
                : new Object[]{trimestreId, alunoId};
        String sql = """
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
                       %s
                     group by a.id, g.grupo
                )
                select grupo,
                       max(pontos) filter (where aluno_id = ?)::integer as pontos_aluno,
                       round(avg(pontos), 2) as media_turma
                  from pontos_por_aluno
                 group by grupo
                 order by array_position(
                     array['PRESENCA','BIBLIA','PERGUNTAS','INTERACAO','PONTUALIDADE','AULA_MINISTRADA','VISITANTES'],
                     grupo)
                """.formatted(filtroTrimestre);
        return jdbc.query(sql, (rs, rowNum) -> new PontosGrupo(
                rs.getString("grupo"),
                rs.getInt("pontos_aluno"),
                rs.getBigDecimal("media_turma")), parametros);
    }

    public boolean existeLancamentoNaEscala(UUID trimestreId) {
        String sql = trimestreId == null
                ? """
                  select exists (
                      select 1
                        from vw_pontos_grupo_trimestre v
                        join usuario u on u.id = v.aluno_id
                       where u.perfil = 'ALUNO' and u.ativo = true
                  )
                  """
                : """
                  select exists (
                      select 1
                        from vw_pontos_grupo_trimestre v
                        join usuario u on u.id = v.aluno_id
                       where u.perfil = 'ALUNO' and u.ativo = true
                         and v.trimestre_id = ?
                  )
                  """;
        Boolean existe = trimestreId == null
                ? jdbc.queryForObject(sql, Boolean.class)
                : jdbc.queryForObject(sql, Boolean.class, trimestreId);
        return Boolean.TRUE.equals(existe);
    }

    private String sqlRanking(TipoRanking tipo, EscopoRanking escopo) {
        String presencas = escopo == EscopoRanking.GERAL
                ? """
                  presencas_scope as (
                      select f.aluno_id,
                             count(*) filter (where f.situacao = 'P') as presencas
                        from frequencia f
                        join aula a on a.id = f.aula_id
                       where a.tipo = 'EBD' and a.status = 'ATIVA'
                       group by f.aluno_id
                  )
                  """
                : """
                  presencas_scope as (
                      select aluno_id, presencas
                        from vw_frequencia_trimestre
                       where trimestre_id = ?
                  )
                  """;

        String metricas = switch (tipo) {
            case DRACMAS -> escopo == EscopoRanking.GERAL
                    ? """
                      select id as aluno_id, saldo_dracmas as valor
                        from usuario
                      """
                    : """
                      select aluno_id, dracmas as valor
                        from vw_dracmas_trimestre
                       where trimestre_id = ?
                      """;
            case DESEMPENHO -> escopo == EscopoRanking.GERAL
                    ? """
                      select aluno_id, sum(pontos) as valor
                        from vw_pontos_trimestre
                       group by aluno_id
                      """
                    : """
                      select aluno_id, pontos as valor
                        from vw_pontos_trimestre
                       where trimestre_id = ?
                      """;
        };

        return """
                with semestre_atual as (
                    select ano, semestre
                      from vw_semestre
                     where ? between data_inicio and data_fim
                ),
                %s,
                metricas as (
                    %s
                ),
                pontuacao as (
                    select u.id as aluno_id,
                           coalesce(m.valor, 0)::bigint as valor
                      from usuario u
                      left join metricas m on m.aluno_id = u.id
                ),
                base as (
                    select u.id as aluno_id,
                           u.nome_usuario,
                           u.foto_caminho as foto_url,
                           bp.imagem_url as background_url,
                           pt.valor,
                           coalesce(ps.presencas, 0)::bigint as presencas,
                           (fs.aluno_id is not null
                               and coalesce(fs.percentual_frequencia, 100) < ?) as inativo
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
                select aluno_id, nome_usuario, foto_url, background_url, valor, presencas, inativo, posicao
                  from ranqueado
                 order by inativo, posicao nulls last, lower(nome_usuario), aluno_id
                """.formatted(presencas, metricas);
    }

    private static LinhaRanking mapearLinha(ResultSet rs) throws SQLException {
        long posicao = rs.getLong("posicao");
        boolean posicaoNula = rs.wasNull();
        return new LinhaRanking(
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getString("foto_url"),
                rs.getString("background_url"),
                rs.getLong("valor"),
                rs.getLong("presencas"),
                rs.getBoolean("inativo"),
                posicaoNula ? null : Math.toIntExact(posicao));
    }

    public record PontosGrupo(String grupo, int pontosAluno, BigDecimal mediaTurma) {
    }

    public record Periodo(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
    }

    public record PeriodoResultado(UUID id, String rotulo, java.time.Instant encerradoEm) {
    }

    public record AlunoBadgeEncerramento(
            UUID alunoId, String nomeUsuario, boolean cemPorCento, boolean alunoModelo) {
    }

    public record ResultadoBase(
            UUID alunoId,
            String nomeUsuario,
            int posicao,
            long pontos,
            int presencas,
            java.math.BigDecimal percentualFrequencia) {
    }

    public record LinhaRanking(
            UUID alunoId,
            String nomeUsuario,
            String fotoUrl,
            String backgroundUrl,
            long valor,
            long presencas,
            boolean inativo,
            Integer posicao) {
    }

    public record FrequenciaTrimestre(int presencas, int aulasTotal, java.math.BigDecimal percentual) {
    }

    public record AulaFrequencia(UUID aulaId, LocalDate data, String situacao) {
    }
}
