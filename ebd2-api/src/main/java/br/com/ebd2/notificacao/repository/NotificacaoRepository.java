package br.com.ebd2.notificacao.repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.notificacao.dto.NotificacaoResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class NotificacaoRepository {

    private final JdbcTemplate jdbc;

    public NotificacaoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<NotificacaoResponse> listar(UUID destinatarioId) {
        return jdbc.query("""
                select id, tipo, titulo, mensagem, referencia_tipo, referencia_id,
                       lida_em is not null as lida, lida_em, created_at
                  from notificacao
                 where destinatario_id = ?
                 order by created_at desc, id desc
                """, (rs, rowNum) -> new NotificacaoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("tipo"),
                rs.getString("titulo"),
                rs.getString("mensagem"),
                rs.getString("referencia_tipo"),
                rs.getObject("referencia_id", UUID.class),
                rs.getBoolean("lida"),
                instante(rs.getTimestamp("lida_em")),
                instante(rs.getTimestamp("created_at"))), destinatarioId);
    }

    public void criar(UUID destinatarioId, String tipo, String titulo, String mensagem,
            String referenciaTipo, UUID referenciaId) {
        jdbc.update("""
                insert into notificacao
                    (id, destinatario_id, tipo, titulo, mensagem, referencia_tipo, referencia_id)
                values (?, ?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), destinatarioId, tipo, titulo, mensagem,
                referenciaTipo, referenciaId);
    }

    public long contarNaoLidas(UUID destinatarioId) {
        Long total = jdbc.queryForObject("""
                select count(*)
                  from notificacao
                 where destinatario_id = ? and lida_em is null
                """, Long.class, destinatarioId);
        return total == null ? 0 : total;
    }

    public boolean marcarLida(UUID id, UUID destinatarioId) {
        return jdbc.update("""
                update notificacao
                   set lida_em = coalesce(lida_em, current_timestamp)
                 where id = ? and destinatario_id = ?
                """, id, destinatarioId) > 0;
    }

    public void marcarTodasLidas(UUID destinatarioId) {
        jdbc.update("""
                update notificacao
                   set lida_em = current_timestamp
                 where destinatario_id = ? and lida_em is null
                """, destinatarioId);
    }

    private static java.time.Instant instante(Timestamp valor) {
        return valor == null ? null : valor.toInstant();
    }
}
