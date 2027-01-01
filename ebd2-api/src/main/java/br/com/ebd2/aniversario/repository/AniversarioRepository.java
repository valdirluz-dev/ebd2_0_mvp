package br.com.ebd2.aniversario.repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.aniversario.dto.AniversarioResponse.VersiculoAniversario;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AniversarioRepository {

    private final JdbcTemplate jdbc;

    public AniversarioRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<AlunoAniversario> bloquearAluno(UUID alunoId) {
        return jdbc.query("""
                select id, data_nascimento, ativo
                  from usuario
                 where id = ? and perfil = 'ALUNO'
                 for update
                """, (rs, rowNum) -> new AlunoAniversario(
                rs.getObject("id", UUID.class),
                rs.getDate("data_nascimento") == null
                        ? null : rs.getDate("data_nascimento").toLocalDate(),
                rs.getBoolean("ativo")), alunoId).stream().findFirst();
    }

    public Optional<PeriodoAniversario> buscarTrimestre(LocalDate hoje) {
        return jdbc.query("""
                select id, encerrado_em
                  from periodo
                 where tipo = 'TRIMESTRE' and ? between data_inicio and data_fim
                """, (rs, rowNum) -> new PeriodoAniversario(
                rs.getObject("id", UUID.class),
                rs.getTimestamp("encerrado_em") != null), hoje).stream().findFirst();
    }

    public boolean jaResgatou(UUID alunoId, int ano) {
        Boolean existe = jdbc.queryForObject("""
                select exists (
                    select 1 from lancamento_dracma
                     where aluno_id = ? and origem = 'ANIVERSARIO'
                       and ano_aniversario = ?
                )
                """, Boolean.class, alunoId, ano);
        return Boolean.TRUE.equals(existe);
    }

    public boolean estaNoTop3(UUID alunoId) {
        Boolean existe = jdbc.queryForObject("""
                with ranking as (
                    select id, rank() over (order by saldo_dracmas desc) as posicao
                      from usuario
                     where perfil = 'ALUNO' and ativo = true
                )
                select exists(select 1 from ranking where id = ? and posicao <= 3)
                """, Boolean.class, alunoId);
        return Boolean.TRUE.equals(existe);
    }

    public UUID inserirLancamento(UUID alunoId, UUID trimestreId, int ano, int valor) {
        UUID lancamentoId = UUID.randomUUID();
        jdbc.update("""
                insert into lancamento_dracma
                    (id, origem, valor, conta_pontos, motivo, ano_aniversario, aluno_id, trimestre_id)
                values (?, 'ANIVERSARIO', ?, false, null, ?, ?, ?)
                """, lancamentoId, valor, ano, alunoId, trimestreId);
        return lancamentoId;
    }

    public Optional<VersiculoAniversario> versiculoAleatorio() {
        return jdbc.query("""
                select referencia, texto
                  from versiculo
                 order by random()
                 limit 1
                """, (rs, rowNum) -> new VersiculoAniversario(
                rs.getString("referencia"), rs.getString("texto"))).stream().findFirst();
    }

    public record AlunoAniversario(UUID id, LocalDate nascimento, boolean ativo) {
    }

    public record PeriodoAniversario(UUID id, boolean encerrado) {
    }
}
