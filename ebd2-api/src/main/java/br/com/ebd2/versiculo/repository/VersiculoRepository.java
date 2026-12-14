package br.com.ebd2.versiculo.repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.versiculo.dto.VersiculoRequest;
import br.com.ebd2.versiculo.dto.VersiculoResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class VersiculoRepository {

    private final JdbcTemplate jdbc;

    public VersiculoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<VersiculoResponse> listar() {
        return jdbc.query("""
                select id, referencia, texto, created_at
                  from versiculo
                 order by lower(referencia), id
                """, (rs, rowNum) -> new VersiculoResponse(
                rs.getObject("id", UUID.class),
                rs.getString("referencia"),
                rs.getString("texto"),
                instante(rs.getTimestamp("created_at"))));
    }

    public int cadastrarLote(List<VersiculoRequest> versiculos) {
        int criados = 0;
        for (VersiculoRequest versiculo : versiculos) {
            criados += jdbc.update("""
                    insert into versiculo (id, referencia, texto)
                    values (?, ?, ?)
                    on conflict (referencia) do nothing
                    """, UUID.randomUUID(), versiculo.referencia(), versiculo.texto());
        }
        return criados;
    }

    private static java.time.Instant instante(Timestamp valor) {
        return valor == null ? null : valor.toInstant();
    }
}
