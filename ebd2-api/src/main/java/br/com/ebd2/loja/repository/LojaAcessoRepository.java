package br.com.ebd2.loja.repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class LojaAcessoRepository {

    private final JdbcTemplate jdbc;

    public LojaAcessoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean existeAluno(UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from usuario
                     where id = ? and perfil = 'ALUNO'
                )
                """, Boolean.class, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public List<AulaDaSemana> listarAulasDaSemana(LocalDate semanaInicio) {
        return jdbc.query("""
                select id, tipo, status
                  from aula
                 where semana_inicio = ?
                 order by tipo, data, id
                """, (rs, rowNum) -> new AulaDaSemana(
                rs.getObject("id", UUID.class),
                rs.getString("tipo"),
                rs.getString("status")), semanaInicio);
    }

    public List<FrequenciaDaSemana> listarSituacoesFrequencia(UUID alunoId, List<UUID> aulaIds) {
        if (aulaIds.isEmpty()) {
            return List.of();
        }
        String placeholders = String.join(",", java.util.Collections.nCopies(aulaIds.size(), "?"));
        List<Object> parametros = new ArrayList<>();
        parametros.add(alunoId);
        parametros.addAll(aulaIds);
        return jdbc.query("""
                select aula_id, situacao
                  from frequencia
                 where aluno_id = ? and aula_id in (%s)
                """.formatted(placeholders),
                (rs, rowNum) -> new FrequenciaDaSemana(
                        rs.getObject("aula_id", UUID.class),
                        rs.getString("situacao")), parametros.toArray());
    }

    public record AulaDaSemana(UUID id, String tipo, String status) {
    }

    public record FrequenciaDaSemana(UUID aulaId, String situacao) {
    }
}
