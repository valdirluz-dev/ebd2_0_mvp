package br.com.ebd2.usuario.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.usuario.model.Usuario;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioRepository {

    private static final String COLUNAS = """
            id, nome_usuario, nome, perfil, senha_hash, deve_trocar_senha,
            data_nascimento, bio, null::text as foto_url, ativo,
            tentativas_login_falhas as tentativas_login, bloqueado_ate
            """;

    private final JdbcTemplate jdbc;

    public UsuarioRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Usuario> buscarPorNomeUsuario(String nomeUsuario) {
        return jdbc.query("select " + COLUNAS + " from usuario where lower(nome_usuario) = lower(?)",
                        MAPPER, nomeUsuario)
                .stream().findFirst();
    }

    public Optional<Usuario> buscarPorId(UUID id) {
        return jdbc.query("select " + COLUNAS + " from usuario where id = ?", MAPPER, id)
                .stream().findFirst();
    }

    public boolean existeProfessor() {
        Boolean existe = jdbc.queryForObject(
                "select exists(select 1 from usuario where perfil = 'PROFESSOR')", Boolean.class);
        return Boolean.TRUE.equals(existe);
    }

    public void criarProfessor(UUID id, String username, String nome, String senhaHash) {
        jdbc.update("""
                insert into usuario
                    (id, nome_usuario, nome, perfil, senha_hash, deve_trocar_senha,
                     data_nascimento, ativo, tentativas_login_falhas)
                values (?, ?, ?, 'PROFESSOR', ?, true, null, true, 0)
                """, id, username, nome, senhaHash);
    }

    public LoginFalha registrarFalhaLogin(UUID id, int maxTentativas, int bloqueioMinutos) {
        return jdbc.queryForObject("""
                update usuario
                   set tentativas_login_falhas = case
                           when bloqueado_ate is not null and bloqueado_ate <= current_timestamp then 1
                           else tentativas_login_falhas + 1
                       end,
                       bloqueado_ate = case
                           when (case
                               when bloqueado_ate is not null and bloqueado_ate <= current_timestamp then 1
                               else tentativas_login_falhas + 1
                           end) >= ? then current_timestamp + (? * interval '1 minute')
                           else null
                       end
                 where id = ?
                returning tentativas_login_falhas as tentativas_login, bloqueado_ate
                """, (rs, rowNum) -> new LoginFalha(rs.getInt("tentativas_login"), instante(rs, "bloqueado_ate")),
                maxTentativas, bloqueioMinutos, id);
    }

    public void zerarFalhasLogin(UUID id) {
        jdbc.update("update usuario set tentativas_login_falhas = 0, bloqueado_ate = null where id = ?", id);
    }

    public void atualizarSenha(UUID id, String senhaHash) {
        jdbc.update("""
                update usuario
                   set senha_hash = ?, deve_trocar_senha = false,
                       tentativas_login_falhas = 0, bloqueado_ate = null
                 where id = ?
                """, senhaHash, id);
    }

    public record LoginFalha(int tentativas, java.time.Instant bloqueadoAte) {
    }

    private static final RowMapper<Usuario> MAPPER = UsuarioRepository::mapear;

    private static Usuario mapear(ResultSet rs, int rowNum) throws SQLException {
        var nascimento = rs.getDate("data_nascimento");
        return new Usuario(
                rs.getObject("id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getString("nome"),
                rs.getString("perfil"),
                rs.getString("senha_hash"),
                rs.getBoolean("deve_trocar_senha"),
                nascimento == null ? null : nascimento.toLocalDate(),
                rs.getString("bio"),
                rs.getString("foto_url"),
                rs.getBoolean("ativo"),
                rs.getInt("tentativas_login"),
                instante(rs, "bloqueado_ate"));
    }

    private static java.time.Instant instante(ResultSet rs, String coluna) throws SQLException {
        Timestamp valor = rs.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }
}
