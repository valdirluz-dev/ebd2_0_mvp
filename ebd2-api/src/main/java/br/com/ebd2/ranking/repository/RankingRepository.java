package br.com.ebd2.ranking.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RankingRepository {

    private static final int PRESENCA_MINIMA_ATIVO_PCT = 40;

    private final JdbcTemplate jdbc;

    public RankingRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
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
        Object[] parametros = escopo == EscopoRanking.GERAL
                ? new Object[]{hoje, PRESENCA_MINIMA_ATIVO_PCT}
                : new Object[]{hoje, trimestreId, trimestreId, PRESENCA_MINIMA_ATIVO_PCT};
        return jdbc.query(sql, (rs, rowNum) -> mapearLinha(rs), parametros);
    }

    public Optional<FrequenciaTrimestre> buscarFrequenciaTrimestre(UUID alunoId, UUID trimestreId) {
        return jdbc.query("""
                select presencas, aulas_total, percentual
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
                           p.valor,
                           coalesce(ps.presencas, 0)::bigint as presencas,
                           (fs.aluno_id is not null and coalesce(fs.percentual, 100) < ?) as inativo
                      from usuario u
                      join pontuacao p on p.aluno_id = u.id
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
                select aluno_id, nome_usuario, foto_url, valor, presencas, inativo, posicao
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
                rs.getLong("valor"),
                rs.getLong("presencas"),
                rs.getBoolean("inativo"),
                posicaoNula ? null : Math.toIntExact(posicao));
    }

    public record Periodo(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
    }

    public record LinhaRanking(
            UUID alunoId,
            String nomeUsuario,
            String fotoUrl,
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
