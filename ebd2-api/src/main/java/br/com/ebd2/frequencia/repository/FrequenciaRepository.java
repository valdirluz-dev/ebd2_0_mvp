package br.com.ebd2.frequencia.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.frequencia.dto.CriterioResponse;
import br.com.ebd2.frequencia.dto.CriteriosAnterioresResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAulaResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAlunoResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Repository;

@Repository
public class FrequenciaRepository {

    private final JdbcTemplate jdbc;

    public FrequenciaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Aula> buscarAula(UUID aulaId) {
        return jdbc.query("""
                select a.id, a.tipo, a.data, a.status, p.id as trimestre_id
                  from aula a
                  left join periodo p
                    on p.tipo = 'TRIMESTRE' and a.data between p.data_inicio and p.data_fim
                 where a.id = ?
                """, FrequenciaRepository::mapearAula, aulaId).stream().findFirst();
    }

    public Optional<Aula> bloquearAula(UUID aulaId) {
        return jdbc.query("""
                select a.id, a.tipo, a.data, a.status, p.id as trimestre_id
                  from aula a
                  left join periodo p
                    on p.tipo = 'TRIMESTRE' and a.data between p.data_inicio and p.data_fim
                 where a.id = ?
                 for update of a
                """, FrequenciaRepository::mapearAula, aulaId).stream().findFirst();
    }

    public List<UUID> alunosAtivos(Set<UUID> alunoIds) {
        if (alunoIds.isEmpty()) {
            return List.of();
        }
        String placeholders = String.join(",", java.util.Collections.nCopies(alunoIds.size(), "?"));
        return jdbc.query("""
                select id from usuario
                 where perfil = 'ALUNO' and ativo = true and id in (%s)
                """.formatted(placeholders),
                (rs, rowNum) -> rs.getObject("id", UUID.class), alunoIds.toArray());
    }

    public List<UUID> todosAlunosAtivos() {
        return jdbc.query("""
                select id
                  from usuario
                 where perfil = 'ALUNO' and ativo = true
                """, (rs, rowNum) -> rs.getObject("id", UUID.class));
    }

    public Optional<UUID> alunoPresencaUnica(UUID aulaId) {
        return jdbc.query("""
                with ativos as (
                    select id
                      from usuario
                     where perfil = 'ALUNO' and ativo = true
                ),
                frequencias_ativos as (
                    select f.aluno_id, f.situacao
                      from frequencia f
                      join ativos a on a.id = f.aluno_id
                     where f.aula_id = ?
                )
                select fa.aluno_id
                  from frequencias_ativos fa
                 where fa.situacao = 'P'
                   and (select count(*) from ativos)
                       = (select count(*) from frequencias_ativos)
                   and (select count(*) from frequencias_ativos where situacao = 'P') = 1
                """, (rs, rowNum) -> rs.getObject("aluno_id", UUID.class), aulaId)
                .stream().findFirst();
    }

    public List<FrequenciaAulaResponse> listarFrequenciasAula(UUID aulaId) {
        Map<UUID, FrequenciaAulaMutable> frequencias = new LinkedHashMap<>();
        jdbc.query("""
                select u.id as aluno_id, u.nome_usuario, f.situacao, c.codigo
                  from usuario u
                  left join frequencia f on f.aluno_id = u.id and f.aula_id = ?
                  left join lancamento_dracma ld
                    on ld.aluno_id = u.id and ld.aula_id = ? and ld.origem = 'CRITERIO'
                  left join criterio c on c.id = ld.criterio_id
                 where u.perfil = 'ALUNO' and u.ativo = true
                 order by lower(u.nome_usuario), u.id, c.codigo
                """, rs -> {
            UUID alunoId = rs.getObject("aluno_id", UUID.class);
            FrequenciaAulaMutable frequencia = frequencias.computeIfAbsent(alunoId,
                    id -> new FrequenciaAulaMutable(id, rsString(rs, "nome_usuario"), rsString(rs, "situacao")));
            String codigo = rsString(rs, "codigo");
            if (codigo != null) {
                frequencia.criterios().add(codigo);
            }
        }, aulaId, aulaId);
        return frequencias.values().stream()
                .map(item -> new FrequenciaAulaResponse(item.alunoId(), item.nomeUsuario(),
                        item.situacao(), List.copyOf(item.criterios())))
                .toList();
    }

    public List<FrequenciaAlunoResponse> listarHistorico(UUID alunoId, UUID periodoId, String situacao) {
        StringBuilder sql = new StringBuilder("""
                select f.id as frequencia_id, f.aula_id, a.data, a.tipo, f.situacao,
                       jf.status as justificativa_status, jf.rejeicoes as justificativa_rejeicoes
                  from frequencia f
                  join aula a on a.id = f.aula_id
                  left join lateral (
                      select j.status,
                             (select count(*)
                                from justificativa_falta jr
                               where jr.frequencia_id = f.id and jr.status = 'REJEITADA') as rejeicoes
                        from justificativa_falta j
                       where j.frequencia_id = f.id
                       order by j.created_at desc, j.id desc
                       limit 1
                  ) jf on true
                 where f.aluno_id = ?
                """);
        List<Object> parametros = new ArrayList<>();
        parametros.add(alunoId);
        if (periodoId != null) {
            sql.append("""
                     and exists (
                         select 1 from periodo p
                          where p.id = ? and p.tipo = 'TRIMESTRE'
                            and a.data between p.data_inicio and p.data_fim
                     )
                    """);
            parametros.add(periodoId);
        }
        if (situacao != null) {
            sql.append(" and f.situacao = ?");
            parametros.add(situacao);
        }
        sql.append(" order by a.data desc, a.tipo");
        return jdbc.query(sql.toString(), (rs, rowNum) -> new FrequenciaAlunoResponse(
                rs.getObject("frequencia_id", UUID.class),
                rs.getObject("aula_id", UUID.class),
                rs.getDate("data").toLocalDate(),
                rs.getString("tipo"),
                rs.getString("situacao"),
                rs.getString("justificativa_status") == null ? null
                        : new FrequenciaAlunoResponse.Justificativa(
                                rs.getString("justificativa_status"),
                                rs.getInt("justificativa_rejeicoes"))), parametros.toArray());
    }

    public List<CriterioResponse> listarCriterios() {
        return listarCriterios(false);
    }

    public List<CriterioResponse> listarCriterios(boolean incluirInativos) {
        String filtro = incluirInativos ? "" : " where ativo = true";
        return jdbc.query("""
                select id, codigo, nome, grupo, dracmas, ativo
                  from criterio
                %s
                 order by codigo
                """.formatted(filtro), (rs, rowNum) -> mapearCriterio(rs));
    }

    public Optional<CriterioEdicao> buscarCriterioParaEdicao(UUID id) {
        return jdbc.query("""
                select id, codigo, dracmas, ativo
                  from criterio
                 where id = ?
                 for update
                """, (rs, rowNum) -> new CriterioEdicao(
                rs.getObject("id", UUID.class), rs.getString("codigo"),
                rs.getInt("dracmas"), rs.getBoolean("ativo")), id).stream().findFirst();
    }

    public Optional<CriterioResponse> buscarCriterio(UUID id) {
        return jdbc.query("""
                select id, codigo, nome, grupo, dracmas, ativo
                  from criterio
                 where id = ?
                """, (rs, rowNum) -> mapearCriterio(rs), id).stream().findFirst();
    }

    public void atualizarCriterio(UUID id, int dracmas, boolean ativo) {
        jdbc.update("update criterio set dracmas = ?, ativo = ? where id = ?",
                dracmas, ativo, id);
    }

    public Optional<Criterio> buscarCriterioAtivo(String codigo) {
        return jdbc.query("""
                select id, codigo, dracmas
                  from criterio
                 where codigo = ? and ativo = true
                """, (rs, rowNum) -> new Criterio(
                rs.getObject("id", UUID.class), rs.getString("codigo"), rs.getInt("dracmas")),
                codigo).stream().findFirst();
    }

    public Optional<Frequencia> buscarFrequencia(UUID aulaId, UUID alunoId) {
        return jdbc.query("""
                select id, situacao from frequencia
                 where aula_id = ? and aluno_id = ?
                 for update
                """, (rs, rowNum) -> new Frequencia(
                rs.getObject("id", UUID.class), rs.getString("situacao")), aulaId, alunoId)
                .stream().findFirst();
    }

    public void inserirFrequencia(UUID id, UUID aulaId, UUID alunoId, String situacao) {
        jdbc.update("""
                insert into frequencia (id, aula_id, aluno_id, situacao)
                values (?, ?, ?, ?)
                """, id, aulaId, alunoId, situacao);
    }

    public void atualizarFrequencia(UUID aulaId, UUID alunoId, String situacao) {
        jdbc.update("""
                update frequencia set situacao = ?
                 where aula_id = ? and aluno_id = ?
                """, situacao, aulaId, alunoId);
    }

    public boolean existePresencaLancada(UUID aulaId, UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1
                      from lancamento_dracma ld
                      join criterio c on c.id = ld.criterio_id
                     where ld.aula_id = ? and ld.aluno_id = ?
                       and ld.origem = 'CRITERIO' and c.codigo = 'PRESENCA'
                )
                """, Boolean.class, aulaId, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public long saldoCriterio(UUID aulaId, UUID alunoId, UUID criterioId) {
        Long saldo = jdbc.queryForObject("""
                select coalesce(sum(valor), 0)
                  from lancamento_dracma
                 where aula_id = ? and aluno_id = ? and criterio_id = ?
                   and origem in ('CRITERIO', 'AJUSTE')
                """, Long.class, aulaId, alunoId, criterioId);
        return saldo == null ? 0 : saldo;
    }

    public List<SaldoCriterio> listarSaldosCriterios(UUID aulaId, UUID alunoId) {
        return jdbc.query("""
                select criterio_id, sum(valor) as liquido
                  from lancamento_dracma
                 where aula_id = ? and aluno_id = ? and criterio_id is not null
                   and origem in ('CRITERIO', 'AJUSTE')
                 group by criterio_id
                having sum(valor) > 0
                 order by criterio_id
                """, (rs, rowNum) -> new SaldoCriterio(
                rs.getObject("criterio_id", UUID.class), rs.getLong("liquido")), aulaId, alunoId);
    }

    public List<SaldoCriterio> listarCriteriosRevertidos(UUID aulaId, UUID alunoId) {
        return jdbc.query("""
                select ld.criterio_id, ld.valor as liquido
                  from lancamento_dracma ld
                 where ld.aula_id = ? and ld.aluno_id = ?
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
                """, (rs, rowNum) -> new SaldoCriterio(
                rs.getObject("criterio_id", UUID.class), rs.getLong("liquido")), aulaId, alunoId);
    }

    public Optional<Integer> buscarValorLancamentoOriginal(UUID aulaId, UUID alunoId, UUID criterioId) {
        return jdbc.query("""
                select valor
                  from lancamento_dracma
                 where aula_id = ? and aluno_id = ? and criterio_id = ?
                   and origem = 'CRITERIO'
                """, (rs, rowNum) -> rs.getInt("valor"),
                aulaId, alunoId, criterioId).stream().findFirst();
    }

    public boolean existeCriterioLancado(UUID aulaId, UUID alunoId, UUID criterioId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from lancamento_dracma
                     where aula_id = ? and aluno_id = ? and criterio_id = ?
                       and origem = 'CRITERIO'
                )
                """, Boolean.class, aulaId, alunoId, criterioId);
        return Boolean.TRUE.equals(existe);
    }

    public boolean existePontualidadeLancada(UUID aulaId, UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1
                      from lancamento_dracma ld
                      join criterio c on c.id = ld.criterio_id
                     where ld.aula_id = ? and ld.aluno_id = ?
                       and ld.origem = 'CRITERIO'
                       and c.codigo in ('PONTUALIDADE_CULTO', 'PONTUALIDADE_AULA')
                )
                """, Boolean.class, aulaId, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public void inserirLancamento(UUID alunoId, String origem, int valor, String motivo,
            UUID criterioId, UUID aulaId, UUID trimestreId) {
        jdbc.update("""
                insert into lancamento_dracma
                    (id, aluno_id, origem, valor, motivo, conta_pontos,
                     criterio_id, aula_id, trimestre_id)
                values (?, ?, ?, ?, ?, true, ?, ?, ?)
                """, UUID.randomUUID(), alunoId, origem, valor, motivo, criterioId, aulaId, trimestreId);
    }

    public void inserirAjusteReversaoPresenca(UUID alunoId, int valor, UUID criterioId,
            UUID aulaId, UUID trimestreId) {
        inserirLancamento(alunoId, "AJUSTE", valor, "Presença alterada para F",
                criterioId, aulaId, trimestreId);
    }

    public List<CriteriosAnterioresResponse> listarCriteriosAulaAnterior(UUID aulaId) {
        Map<UUID, Set<String>> porAluno = new LinkedHashMap<>();
        jdbc.query("""
                with aula_anterior as (
                    select anterior.id
                      from aula atual
                      join aula anterior
                        on anterior.tipo = atual.tipo
                       and anterior.data < atual.data
                       and anterior.status = 'ATIVA'
                     where atual.id = ?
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
                select ld.aluno_id, c.codigo
                  from aula_anterior aa
                  join lancamento_dracma ld on ld.aula_id = aa.id and ld.origem = 'CRITERIO'
                  join criterio c on c.id = ld.criterio_id
                 where c.codigo <> 'PRESENCA'
                 order by ld.aluno_id, c.codigo
                """, (RowCallbackHandler) rs -> {
            porAluno.computeIfAbsent(rs.getObject("aluno_id", UUID.class), ignored -> new LinkedHashSet<>())
                    .add(rs.getString("codigo"));
        }, aulaId);
        return porAluno.entrySet().stream()
                .map(entry -> new CriteriosAnterioresResponse(entry.getKey(), List.copyOf(entry.getValue())))
                .toList();
    }

    private static Aula mapearAula(ResultSet rs, int rowNum) throws SQLException {
        return new Aula(rs.getObject("id", UUID.class),
                rs.getString("tipo"),
                rs.getDate("data").toLocalDate(),
                rs.getString("status"),
                rs.getObject("trimestre_id", UUID.class));
    }

    private static CriterioResponse mapearCriterio(ResultSet rs) throws SQLException {
        return new CriterioResponse(rs.getObject("id", UUID.class),
                rs.getString("codigo"),
                rs.getString("nome"),
                rs.getString("grupo"),
                rs.getInt("dracmas"),
                rs.getBoolean("ativo"));
    }

    private static String rsString(ResultSet rs, String coluna) {
        try {
            return rs.getString(coluna);
        } catch (SQLException exception) {
            throw new org.springframework.jdbc.UncategorizedSQLException(
                    "Falha ao ler frequência", "consulta de frequência", exception);
        }
    }

    public record Aula(UUID id, String tipo, LocalDate data, String status, UUID trimestreId) {
    }

    public record Frequencia(UUID id, String situacao) {
    }

    public record Criterio(UUID id, String codigo, int dracmas) {
    }

    public record CriterioEdicao(UUID id, String codigo, int dracmas, boolean ativo) {
    }

    public record SaldoCriterio(UUID criterioId, long liquido) {
    }

    private record FrequenciaAulaMutable(UUID alunoId, String nomeUsuario, String situacao,
            Set<String> criterios) {
        private FrequenciaAulaMutable(UUID alunoId, String nomeUsuario, String situacao) {
            this(alunoId, nomeUsuario, situacao, new LinkedHashSet<>());
        }
    }
}
