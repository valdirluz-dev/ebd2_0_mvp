package br.com.ebd2.calendario.repository;

import java.sql.Array;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.dto.AulaResponse;
import br.com.ebd2.calendario.dto.EventoResponse;
import br.com.ebd2.calendario.dto.PeriodoResponse;
import br.com.ebd2.calendario.dto.SemestreResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CalendarioRepository {

    private final JdbcTemplate jdbc;

    public CalendarioRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<AulaResponse> listarAulas(LocalDate de, LocalDate ate, String tipo) {
        StringBuilder sql = new StringBuilder("""
                select id, tipo, data, data_original, status, ultima_do_trimestre
                  from aula where 1 = 1
                """);
        List<Object> params = new ArrayList<>();
        if (de != null) {
            sql.append(" and data >= ?");
            params.add(de);
        }
        if (ate != null) {
            sql.append(" and data <= ?");
            params.add(ate);
        }
        if (tipo != null && !tipo.isBlank()) {
            sql.append(" and tipo = ?");
            params.add(tipo);
        }
        sql.append(" order by data, tipo limit 200");
        return jdbc.query(sql.toString(), (rs, rowNum) -> new AulaResponse(
                rs.getObject("id", UUID.class),
                rs.getString("tipo"),
                rs.getDate("data").toLocalDate(),
                rs.getDate("data_original").toLocalDate(),
                rs.getString("status"),
                rs.getBoolean("ultima_do_trimestre"),
                temRegistros(rs.getObject("id", UUID.class))), params.toArray());
    }

    public Optional<AulaResponse> buscarAula(UUID id) {
        return jdbc.query("""
                select id, tipo, data, data_original, status, ultima_do_trimestre
                  from aula where id = ?
                """, (rs, rowNum) -> new AulaResponse(
                rs.getObject("id", UUID.class),
                rs.getString("tipo"),
                rs.getDate("data").toLocalDate(),
                rs.getDate("data_original").toLocalDate(),
                rs.getString("status"),
                rs.getBoolean("ultima_do_trimestre"),
                temRegistros(rs.getObject("id", UUID.class))), id).stream().findFirst();
    }

    public UUID criarAula(String tipo, LocalDate data) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into aula (id, tipo, data, data_original, status, ultima_do_trimestre)
                values (?, ?, ?, ?, 'ATIVA', false)
                """, id, tipo, data, data);
        return id;
    }

    public int gerarAulas(LocalDate inicio, LocalDate fim) {
        Integer criadas = jdbc.queryForObject(
                "select fn_gera_aulas_padrao(?, ?)", Integer.class, inicio, fim);
        return criadas == null ? 0 : criadas;
    }

    public void cancelarAula(UUID id) {
        jdbc.update("update aula set status = 'CANCELADA' where id = ?", id);
    }

    public void realocarAula(UUID id, LocalDate novaData) {
        jdbc.update("update aula set data = ? where id = ?", novaData, id);
    }

    public void atualizarUltima(UUID id, boolean valor) {
        jdbc.update("update aula set ultima_do_trimestre = ? where id = ?", valor, id);
    }

    public void removerAula(UUID id) {
        jdbc.update("delete from aula where id = ?", id);
    }

    public boolean temRegistros(UUID id) {
        Boolean existe = jdbc.queryForObject("""
                select exists(select 1 from frequencia where aula_id = ?)
                    or exists(select 1 from visita where aula_id = ?)
                    or exists(select 1 from lancamento_dracma where aula_id = ?)
                """, Boolean.class, id, id, id);
        return Boolean.TRUE.equals(existe);
    }

    public Optional<PeriodoResponse> buscarPeriodoPorId(UUID id) {
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim, encerrado_em
                  from periodo where id = ? and tipo = 'TRIMESTRE'
                """, (rs, rowNum) -> mapearPeriodo(rs), id).stream().findFirst();
    }

    public Optional<PeriodoResponse> buscarPeriodoPorData(LocalDate data) {
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim, encerrado_em
                  from periodo
                 where tipo = 'TRIMESTRE' and ? between data_inicio and data_fim
                """, (rs, rowNum) -> mapearPeriodo(rs), data).stream().findFirst();
    }

    public List<PeriodoResponse> listarPeriodos() {
        LocalDate hoje = LocalDate.now(java.time.ZoneId.of("America/Recife"));
        return jdbc.query("""
                select id, rotulo, data_inicio, data_fim, encerrado_em
                  from periodo where tipo = 'TRIMESTRE'
                 order by data_inicio
                """, (rs, rowNum) -> mapearPeriodo(rs, hoje));
    }

    public UUID criarPeriodo(String rotulo, LocalDate inicio, LocalDate fim) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into periodo (id, tipo, rotulo, data_inicio, data_fim)
                values (?, 'TRIMESTRE', ?, ?, ?)
                """, id, rotulo, inicio, fim);
        return id;
    }

    public void atualizarPeriodo(UUID id, LocalDate inicio, LocalDate fim) {
        jdbc.update("""
                update periodo set data_inicio = ?, data_fim = ?
                 where id = ? and tipo = 'TRIMESTRE'
                """, inicio, fim, id);
    }

    public List<SemestreResponse> listarSemestres() {
        return jdbc.query("""
                select ano, semestre, data_inicio, data_fim, trimestre_ids
                  from vw_semestre order by ano, semestre
                """, (rs, rowNum) -> {
            Array array = rs.getArray("trimestre_ids");
            UUID[] ids = array == null ? new UUID[0] : (UUID[]) array.getArray();
            return new SemestreResponse(
                    rs.getInt("ano"),
                    rs.getInt("semestre"),
                    rs.getDate("data_inicio").toLocalDate(),
                    rs.getDate("data_fim").toLocalDate(),
                    List.of(ids));
        });
    }

    public UUID criarEvento(String titulo, LocalDate data, String descricao, String cor, String categoria) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into evento_calendario (id, titulo, data, descricao, cor, categoria)
                values (?, ?, ?, ?, ?, ?)
                """, id, titulo, data, descricao, cor, categoria);
        return id;
    }

    public Optional<EventoResponse> buscarEvento(UUID id) {
        return jdbc.query("""
                select id, titulo, data, descricao, cor, categoria
                  from evento_calendario where id = ?
                """, (rs, rowNum) -> mapearEvento(rs), id).stream().findFirst();
    }

    public void atualizarEvento(UUID id, String titulo, LocalDate data,
            String descricao, String cor, String categoria) {
        jdbc.update("""
                update evento_calendario
                   set titulo = ?, data = ?, descricao = ?, cor = ?, categoria = ?
                 where id = ?
                """, titulo, data, descricao, cor, categoria, id);
    }

    public void removerEvento(UUID id) {
        jdbc.update("delete from evento_calendario where id = ?", id);
    }

    public List<EventoResponse> listarEventos(LocalDate inicio, LocalDate fim) {
        return jdbc.query("""
                select id, titulo, data, descricao, cor, categoria
                  from evento_calendario
                 where data between ? and ?
                 order by data, titulo
                """, (rs, rowNum) -> mapearEvento(rs), inicio, fim);
    }

    public List<AulaResponse> listarAulasNoMes(LocalDate inicio, LocalDate fim) {
        return jdbc.query("""
                select id, tipo, data, data_original, status, ultima_do_trimestre
                  from aula where data between ? and ?
                 order by data, tipo
                """, (rs, rowNum) -> new AulaResponse(
                rs.getObject("id", UUID.class),
                rs.getString("tipo"),
                rs.getDate("data").toLocalDate(),
                rs.getDate("data_original").toLocalDate(),
                rs.getString("status"),
                rs.getBoolean("ultima_do_trimestre"),
                null), inicio, fim);
    }

    private PeriodoResponse mapearPeriodo(java.sql.ResultSet rs) throws java.sql.SQLException {
        return mapearPeriodo(rs, LocalDate.now(java.time.ZoneId.of("America/Recife")));
    }

    private PeriodoResponse mapearPeriodo(java.sql.ResultSet rs, LocalDate hoje)
            throws java.sql.SQLException {
        LocalDate inicio = rs.getDate("data_inicio").toLocalDate();
        LocalDate fim = rs.getDate("data_fim").toLocalDate();
        Timestamp encerrado = rs.getTimestamp("encerrado_em");
        return new PeriodoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("rotulo"),
                inicio,
                fim,
                encerrado == null ? null : encerrado.toInstant(),
                !hoje.isBefore(inicio) && !hoje.isAfter(fim));
    }

    private EventoResponse mapearEvento(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new EventoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("titulo"),
                rs.getDate("data").toLocalDate(),
                rs.getString("descricao"),
                rs.getString("cor"),
                rs.getString("categoria"));
    }
}
