package br.com.ebd2.auditoria.repository;

import java.io.IOException;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.auditoria.dto.AuditoriaResponse;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AuditoriaRepository {

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public AuditoriaRepository(JdbcTemplate jdbc, ObjectMapper objectMapper) {
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    public long contar(LocalDate de, LocalDate ate, String entidade) {
        Consulta consulta = consulta(de, ate, entidade);
        Long total = jdbc.queryForObject("select count(*) from log_auditoria l " + consulta.where(),
                Long.class, consulta.parametros().toArray());
        return total == null ? 0 : total;
    }

    public List<AuditoriaResponse> listar(
            LocalDate de, LocalDate ate, String entidade, int limite, long deslocamento) {
        Consulta consulta = consulta(de, ate, entidade);
        var parametros = new ArrayList<>(consulta.parametros());
        parametros.add(limite);
        parametros.add(deslocamento);
        return jdbc.query("""
                select l.id, u.nome_usuario, l.acao, l.entidade, l.entidade_id,
                       l.dados_antes, l.dados_depois, l.created_at
                  from log_auditoria l
                  left join usuario u on u.id = l.ator_id
                %s
                 order by l.created_at desc, l.id desc
                 limit ? offset ?
                """.formatted(consulta.where()), (rs, rowNum) -> new AuditoriaResponse(
                rs.getLong("id"),
                rs.getString("nome_usuario") == null
                        ? null
                        : new AuditoriaResponse.Ator(rs.getString("nome_usuario")),
                rs.getString("acao"),
                rs.getString("entidade"),
                rs.getObject("entidade_id", UUID.class),
                json(rs.getString("dados_antes")),
                json(rs.getString("dados_depois")),
                instante(rs.getTimestamp("created_at"))), parametros.toArray());
    }

    private Consulta consulta(LocalDate de, LocalDate ate, String entidade) {
        StringBuilder where = new StringBuilder("where true");
        var parametros = new ArrayList<Object>();
        if (de != null) {
            where.append(" and l.created_at >= cast(? as date)");
            parametros.add(de);
        }
        if (ate != null) {
            where.append(" and l.created_at < cast(? as date) + interval '1 day'");
            parametros.add(ate);
        }
        if (entidade != null && !entidade.isBlank()) {
            where.append(" and l.entidade = ?");
            parametros.add(entidade.strip());
        }
        return new Consulta(where.toString(), parametros);
    }

    private JsonNode json(String valor) throws SQLException {
        if (valor == null) {
            return null;
        }
        try {
            return objectMapper.readTree(valor);
        } catch (IOException erro) {
            throw new SQLException("Dados JSON inválidos no log de auditoria", erro);
        }
    }

    private static java.time.Instant instante(Timestamp valor) {
        return valor == null ? null : valor.toInstant();
    }

    private record Consulta(String where, List<Object> parametros) {
    }
}
