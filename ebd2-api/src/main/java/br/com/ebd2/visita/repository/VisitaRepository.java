package br.com.ebd2.visita.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.visita.dto.ExtratoDracmaResponse;
import br.com.ebd2.visita.dto.SaldoResponse;
import br.com.ebd2.visita.dto.VisitanteDecisaoResponse;
import br.com.ebd2.visita.dto.VisitanteResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class VisitaRepository {

    private final JdbcTemplate jdbc;

    public VisitaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Aula> buscarAula(UUID aulaId) {
        return jdbc.query("""
                select a.id, a.status, a.data, p.id as trimestre_id
                  from aula a
                  left join periodo p
                    on p.tipo = 'TRIMESTRE' and a.data between p.data_inicio and p.data_fim
                 where a.id = ?
                """, (rs, rowNum) -> new Aula(rs.getObject("id", UUID.class),
                rs.getString("status"), rs.getDate("data").toLocalDate(),
                rs.getObject("trimestre_id", UUID.class)), aulaId).stream().findFirst();
    }

    public Optional<Periodo> buscarTrimestre(LocalDate data) {
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim
                  from periodo
                 where tipo = 'TRIMESTRE' and ? between data_inicio and data_fim
                """, (rs, rowNum) -> new Periodo(rs.getObject("id", UUID.class),
                rs.getString("rotulo"), rs.getDate("data_inicio").toLocalDate(),
                rs.getDate("data_fim").toLocalDate()), data).stream().findFirst();
    }

    public Optional<Periodo> buscarTrimestre(UUID trimestreId) {
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim
                  from periodo
                 where id = ? and tipo = 'TRIMESTRE'
                """, (rs, rowNum) -> new Periodo(rs.getObject("id", UUID.class),
                rs.getString("rotulo"), rs.getDate("data_inicio").toLocalDate(),
                rs.getDate("data_fim").toLocalDate()), trimestreId).stream().findFirst();
    }

    public boolean alunoAtivo(UUID alunoId) {
        Boolean ativo = jdbc.query("""
                select exists(select 1 from usuario
                               where id = ? and perfil = 'ALUNO' and ativo = true)
                """, rs -> rs.next() && rs.getBoolean(1), alunoId);
        return Boolean.TRUE.equals(ativo);
    }

    public Optional<UUID> buscarProfessorId() {
        return jdbc.query("""
                select id from usuario where perfil = 'PROFESSOR'
                """, (rs, rowNum) -> rs.getObject("id", UUID.class)).stream().findFirst();
    }

    public UUID criarVisitante(String nome, boolean convertido) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into visitante (id, nome, convertido)
                values (?, ?, ?)
                """, id, nome, convertido);
        return id;
    }

    public Optional<Visitante> bloquearVisitante(UUID visitanteId) {
        return jdbc.query("""
                select id, nome, convertido from visitante where id = ? for update
                """, (rs, rowNum) -> new Visitante(rs.getObject("id", UUID.class),
                rs.getString("nome"), rs.getBoolean("convertido")), visitanteId)
                .stream().findFirst();
    }

    public void atualizarConvertido(UUID visitanteId, boolean convertido) {
        jdbc.update("update visitante set convertido = ? where id = ?", convertido, visitanteId);
    }

    public boolean existeVisita(UUID visitanteId, UUID aulaId) {
        Boolean existe = jdbc.queryForObject("""
                select exists(select 1 from visita where visitante_id = ? and aula_id = ?)
                """, Boolean.class, visitanteId, aulaId);
        return Boolean.TRUE.equals(existe);
    }

    public Optional<VisitanteTrimestre> bloquearVisitanteTrimestre(UUID visitanteId, UUID trimestreId) {
        return jdbc.query("""
                select id, decisao
                  from visitante_trimestre
                 where visitante_id = ? and trimestre_id = ?
                 for update
                """, (rs, rowNum) -> new VisitanteTrimestre(
                rs.getObject("id", UUID.class), rs.getString("decisao")),
                visitanteId, trimestreId).stream().findFirst();
    }

    public UUID criarVisitanteTrimestre(UUID visitanteId, UUID trimestreId, UUID alunoId,
            boolean convertido) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into visitante_trimestre
                    (id, visitante_id, trimestre_id, trazido_por_aluno_id, convertido_no_credito)
                values (?, ?, ?, ?, ?)
                """, id, visitanteId, trimestreId, alunoId, convertido);
        return id;
    }

    public UUID criarVisita(UUID visitanteId, UUID trimestreId, UUID aulaId) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into visita (id, visitante_id, trimestre_id, aula_id)
                values (?, ?, ?, ?)
                """, id, visitanteId, trimestreId, aulaId);
        return id;
    }

    public int contarVisitas(UUID visitanteId, Periodo periodo) {
        Integer total = jdbc.queryForObject("""
                select count(*)
                  from visita v
                  join aula a on a.id = v.aula_id
                 where v.visitante_id = ? and a.data between ? and ?
                """, Integer.class, visitanteId, periodo.inicio(), periodo.fim());
        return total == null ? 0 : total;
    }

    public void marcarDecisaoPendente(UUID decisaoId) {
        jdbc.update("""
                update visitante_trimestre
                   set decisao = 'PENDENTE'
                 where id = ? and decisao is null
                """, decisaoId);
    }

    public Optional<VisitanteDecisao> bloquearDecisao(UUID decisaoId) {
        return jdbc.query("""
                select vt.id, vt.visitante_id, vt.trimestre_id, vt.decisao
                  from visitante_trimestre vt
                 where vt.id = ?
                 for update of vt
                """, (rs, rowNum) -> new VisitanteDecisao(
                rs.getObject("id", UUID.class), rs.getObject("visitante_id", UUID.class),
                rs.getObject("trimestre_id", UUID.class), rs.getString("decisao")),
                decisaoId).stream().findFirst();
    }

    public List<VisitanteDecisaoResponse> listarDecisoesPendentes() {
        return jdbc.query("""
                select vt.id as decisao_id, v.id as visitante_id, v.nome,
                       u.nome_usuario, p.rotulo, count(a.id) as visitas
                  from visitante_trimestre vt
                  join visitante v on v.id = vt.visitante_id
                  join usuario u on u.id = vt.trazido_por_aluno_id
                  join periodo p on p.id = vt.trimestre_id
                  left join visita vi on vi.visitante_id = v.id
                  left join aula a on a.id = vi.aula_id
                                   and a.data between p.data_inicio and p.data_fim
                 where vt.decisao = 'PENDENTE'
                 group by vt.id, v.id, v.nome, u.nome_usuario, p.rotulo, p.data_inicio
                 order by p.data_inicio, lower(v.nome), vt.id
                """, (rs, rowNum) -> new VisitanteDecisaoResponse(
                rs.getObject("decisao_id", UUID.class),
                new VisitanteDecisaoResponse.Visitante(
                        rs.getObject("visitante_id", UUID.class), rs.getString("nome")),
                new VisitanteDecisaoResponse.TrazidoPor(rs.getString("nome_usuario")),
                rs.getInt("visitas"), rs.getString("rotulo")));
    }

    public void aprovarVisitante(UUID visitanteId, UUID alunoId) {
        jdbc.update("update visitante set aluno_id = ? where id = ?", alunoId, visitanteId);
    }

    public void finalizarDecisao(UUID decisaoId, String decisao) {
        jdbc.update("""
                update visitante_trimestre
                   set decisao = ?, decidida_em = current_timestamp
                 where id = ?
                """, decisao, decisaoId);
    }

    public long contarVisitantes() {
        Long total = jdbc.queryForObject("select count(*) from visitante", Long.class);
        return total == null ? 0 : total;
    }

    public List<VisitanteResponse> listarVisitantes(Periodo periodo, int limite, long deslocamento) {
        if (periodo == null) {
            return jdbc.query("""
                    select v.id, v.nome, v.convertido, 0 as visitas
                      from visitante v
                     order by lower(v.nome), v.id
                     limit ? offset ?
                    """, (rs, rowNum) -> new VisitanteResponse(rs.getObject("id", UUID.class),
                    rs.getString("nome"), rs.getBoolean("convertido"), rs.getInt("visitas")),
                    limite, deslocamento);
        }
        return jdbc.query("""
                select v.id, v.nome, v.convertido, count(distinct a.id) as visitas
                  from visitante v
                  left join visita vi on vi.visitante_id = v.id
                  left join aula a on a.id = vi.aula_id
                                   and a.data between ? and ?
                 group by v.id, v.nome, v.convertido
                 order by lower(v.nome), v.id
                 limit ? offset ?
                """, (rs, rowNum) -> new VisitanteResponse(rs.getObject("id", UUID.class),
                rs.getString("nome"), rs.getBoolean("convertido"), rs.getInt("visitas")),
                periodo.inicio(), periodo.fim(), limite, deslocamento);
    }

    public Optional<SaldoResponse> buscarSaldo(UUID alunoId) {
        return jdbc.query("""
                select u.id, u.saldo_dracmas, max(ld.created_at) as atualizado_em
                  from usuario u
                  left join lancamento_dracma ld on ld.aluno_id = u.id
                 where u.id = ? and u.perfil = 'ALUNO'
                 group by u.id, u.saldo_dracmas
                """, (rs, rowNum) -> new SaldoResponse(rs.getObject("id", UUID.class),
                rs.getInt("saldo_dracmas"), instante(rs, "atualizado_em")), alunoId)
                .stream().findFirst();
    }

    public long contarExtrato(UUID alunoId, UUID periodoId) {
        String sql = "select count(*) from lancamento_dracma where aluno_id = ?"
                + (periodoId == null ? "" : " and trimestre_id = ?");
        Long total = periodoId == null
                ? jdbc.queryForObject(sql, Long.class, alunoId)
                : jdbc.queryForObject(sql, Long.class, alunoId, periodoId);
        return total == null ? 0 : total;
    }

    public List<ExtratoDracmaResponse> listarExtrato(UUID alunoId, UUID periodoId,
            int limite, long deslocamento) {
        StringBuilder sql = new StringBuilder("""
                select ld.id, ld.origem, ld.valor, ld.motivo, ld.aula_id, ld.created_at,
                       coalesce(a.data, (ld.created_at at time zone 'America/Recife')::date)
                           as data_competencia,
                       case when ld.origem = 'VISITANTE' then 'Visitante'
                            when c.nome is not null then c.nome
                            when ld.origem = 'SALDO_INICIAL' then 'Saldo inicial'
                            when ld.origem = 'EXTRA' then 'Extra'
                            when ld.origem = 'DESAFIO' then 'Desafio'
                            else ld.motivo end as descricao
                  from lancamento_dracma ld
                  left join aula a on a.id = ld.aula_id
                  left join criterio c on c.id = ld.criterio_id
                 where ld.aluno_id = ?
                """);
        List<Object> parametros = new ArrayList<>();
        parametros.add(alunoId);
        if (periodoId != null) {
            sql.append(" and ld.trimestre_id = ?");
            parametros.add(periodoId);
        }
        sql.append(" order by ld.created_at desc, ld.id desc limit ? offset ?");
        parametros.add(limite);
        parametros.add(deslocamento);
        return jdbc.query(sql.toString(), (rs, rowNum) -> new ExtratoDracmaResponse(
                rs.getObject("id", UUID.class), rs.getString("origem"), rs.getInt("valor"),
                rs.getDate("data_competencia").toLocalDate(), rs.getString("descricao"),
                rs.getString("motivo"), rs.getObject("aula_id", UUID.class),
                instante(rs, "created_at")), parametros.toArray());
    }

    public Optional<AlunoSaldo> bloquearAluno(UUID alunoId) {
        return jdbc.query("""
                select id, saldo_dracmas from usuario
                 where id = ? and perfil = 'ALUNO'
                 for update
                """, (rs, rowNum) -> new AlunoSaldo(
                rs.getObject("id", UUID.class), rs.getInt("saldo_dracmas")), alunoId)
                .stream().findFirst();
    }

    public boolean estaNoTop3(UUID alunoId) {
        Boolean noTop3 = jdbc.queryForObject("""
                with ranking as (
                    select id, rank() over (order by saldo_dracmas desc) as posicao
                      from usuario
                     where perfil = 'ALUNO' and ativo = true
                )
                select exists(select 1 from ranking where id = ? and posicao <= 3)
                """, Boolean.class, alunoId);
        return Boolean.TRUE.equals(noTop3);
    }

    public int extrasConcedidos(UUID alunoId, UUID trimestreId) {
        Integer total = jdbc.queryForObject("""
                select coalesce(sum(valor), 0)
                  from lancamento_dracma
                 where aluno_id = ? and trimestre_id = ? and origem = 'EXTRA'
                """, Integer.class, alunoId, trimestreId);
        return total == null ? 0 : total;
    }

    public boolean possuiSaldoInicial(UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                select exists(select 1 from lancamento_dracma
                               where aluno_id = ? and origem = 'SALDO_INICIAL')
                """, Boolean.class, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public UUID inserirLancamento(UUID alunoId, String origem, int valor, String motivo,
            boolean contaPontos, UUID trimestreId, UUID visitanteTrimestreId) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into lancamento_dracma
                    (id, aluno_id, origem, valor, motivo, conta_pontos,
                     trimestre_id, visitante_trimestre_id)
                values (?, ?, ?, ?, ?, ?, ?, ?)
                """, id, alunoId, origem, valor, motivo, contaPontos,
                trimestreId, visitanteTrimestreId);
        return id;
    }

    private static Instant instante(java.sql.ResultSet rs, String coluna) throws java.sql.SQLException {
        Timestamp valor = rs.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }

    public record Aula(UUID id, String status, LocalDate data, UUID trimestreId) {
    }

    public record Periodo(UUID id, String rotulo, LocalDate inicio, LocalDate fim) {
    }

    public record Visitante(UUID id, String nome, boolean convertido) {
    }

    public record VisitanteTrimestre(UUID id, String decisao) {
    }

    public record VisitanteDecisao(UUID id, UUID visitanteId, UUID trimestreId, String decisao) {
    }

    public record AlunoSaldo(UUID id, int saldo) {
    }
}
