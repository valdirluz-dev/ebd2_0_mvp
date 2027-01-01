package br.com.ebd2.justificativa.repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.justificativa.dto.JustificativaResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JustificativaRepository {

    private final JdbcTemplate jdbc;

    public JustificativaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Frequencia> bloquearFrequencia(UUID frequenciaId, UUID alunoId) {
        return jdbc.query("""
                select id, situacao
                  from frequencia
                 where id = ? and aluno_id = ?
                 for update
                """, (rs, rowNum) -> new Frequencia(
                rs.getObject("id", UUID.class), rs.getString("situacao")), frequenciaId, alunoId)
                .stream().findFirst();
    }

    public boolean existePendente(UUID frequenciaId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from justificativa_falta
                     where frequencia_id = ? and status = 'PENDENTE'
                )
                """, Boolean.class, frequenciaId);
        return Boolean.TRUE.equals(existe);
    }

    public UUID criar(UUID frequenciaId, String texto) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                insert into justificativa_falta (id, frequencia_id, texto, status)
                values (?, ?, ?, 'PENDENTE')
                """, id, frequenciaId, texto);
        return id;
    }

    public long contar(String status) {
        Long total = jdbc.queryForObject("""
                select count(*) from justificativa_falta where status = ?
                """, Long.class, status);
        return total == null ? 0 : total;
    }

    public List<JustificativaResponse> listar(String status, int limite, long deslocamento) {
        return jdbc.query("""
                select j.id, j.texto, j.status, u.nome_usuario, u.nome,
                       a.data, a.tipo,
                       (select count(*)
                          from justificativa_falta jr
                         where jr.frequencia_id = f.id and jr.status = 'REJEITADA') as rejeicoes,
                       j.created_at
                  from justificativa_falta j
                  join frequencia f on f.id = j.frequencia_id
                  join usuario u on u.id = f.aluno_id
                  join aula a on a.id = f.aula_id
                 where j.status = ?
                 order by j.created_at desc, j.id
                 limit ? offset ?
                """, (rs, rowNum) -> new JustificativaResponse(
                rs.getObject("id", UUID.class),
                rs.getString("texto"),
                rs.getString("status"),
                new JustificativaResponse.Aluno(rs.getString("nome_usuario"), rs.getString("nome")),
                new JustificativaResponse.Aula(rs.getDate("data").toLocalDate(), rs.getString("tipo")),
                rs.getInt("rejeicoes"),
                instante(rs.getTimestamp("created_at"))), status, limite, deslocamento);
    }

    public Optional<Justificativa> bloquearJustificativa(UUID id) {
        return jdbc.query("""
                select j.id, j.frequencia_id, j.status, f.aluno_id
                  from justificativa_falta j
                  join frequencia f on f.id = j.frequencia_id
                 where j.id = ?
                 for update of j
                """, (rs, rowNum) -> new Justificativa(
                rs.getObject("id", UUID.class),
                rs.getObject("frequencia_id", UUID.class),
                rs.getString("status"),
                rs.getObject("aluno_id", UUID.class)), id).stream().findFirst();
    }

    public void atualizarStatus(UUID id, String status) {
        jdbc.update("update justificativa_falta set status = ? where id = ?", status, id);
    }

    public void atualizarFrequenciaParaFj(UUID frequenciaId) {
        jdbc.update("update frequencia set situacao = 'FJ' where id = ?", frequenciaId);
    }

    private static Instant instante(Timestamp valor) {
        return valor == null ? null : valor.toInstant();
    }

    public record Frequencia(UUID id, String situacao) {
    }

    public record Justificativa(UUID id, UUID frequenciaId, String status, UUID alunoId) {
    }
}
