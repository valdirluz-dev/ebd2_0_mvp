package br.com.ebd2.usuario.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.usuario.model.Usuario;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioRepository {

    private static final String COLUNAS = """
            u.id, u.nome_usuario, u.nome, u.perfil, u.senha_hash, u.deve_trocar_senha,
            u.data_nascimento, u.bio, u.foto_caminho as foto_url,
            u.background_produto_id, p.imagem_url as background_url, u.ativo,
            u.tentativas_login_falhas as tentativas_login, u.bloqueado_ate
            """;

    private static final String COLUNAS_ALUNO = """
            id, nome_usuario, nome, data_nascimento, bio,
            foto_caminho as foto_url, ativo, saldo_dracmas
            """;

    private final JdbcTemplate jdbc;

    public UsuarioRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Usuario> buscarPorNomeUsuario(String nomeUsuario) {
        return jdbc.query("select " + COLUNAS + " from usuario u left join produto p on p.id = u.background_produto_id where lower(u.nome_usuario) = lower(?)",
                        MAPPER, nomeUsuario)
                .stream().findFirst();
    }

    public Optional<Usuario> buscarPorId(UUID id) {
        return jdbc.query("select " + COLUNAS + " from usuario u left join produto p on p.id = u.background_produto_id where u.id = ?", MAPPER, id)
                .stream().findFirst();
    }

    public Optional<AlunoResumo> buscarAluno(UUID id) {
        return jdbc.query("""
                select %s from usuario where id = ? and perfil = 'ALUNO'
                """.formatted(COLUNAS_ALUNO), ALUNO_MAPPER, id).stream().findFirst();
    }

    public boolean existeAluno(UUID id) {
        Boolean existe = jdbc.queryForObject("""
                select exists(select 1 from usuario where id = ? and perfil = 'ALUNO')
                """, Boolean.class, id);
        return Boolean.TRUE.equals(existe);
    }

    public List<UUID> listarIdsAlunosAtivos() {
        return jdbc.query("""
                select id from usuario
                 where perfil = 'ALUNO' and ativo = true
                 order by id
                """, (rs, rowNum) -> rs.getObject("id", UUID.class));
    }

    public Optional<PerfilPublico> buscarPerfilPublico(UUID id) {
        return jdbc.query("""
                select u.id, u.nome_usuario, u.bio, u.foto_caminho as foto_url,
                       p.imagem_url as background_url, u.ativo
                  from usuario u
                  left join produto p on p.id = u.background_produto_id
                 where u.id = ? and u.perfil = 'ALUNO'
                """, (rs, rowNum) -> new PerfilPublico(
                rs.getObject("id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getString("bio"),
                rs.getString("foto_url"),
                rs.getString("background_url"),
                rs.getBoolean("ativo")), id).stream().findFirst();
    }

    public record BackgroundAcquired(UUID produtoId, String nome, String imagemUrl) {
    }

    public List<BackgroundAcquired> listarBackgrounds(UUID alunoId) {
        return jdbc.query("""
                select produto_id, nome, imagem_url
                  from vw_backgrounds_do_aluno
                 where aluno_id = ?
                 order by lower(nome), produto_id
                """, (rs, rowNum) -> new BackgroundAcquired(
                rs.getObject("produto_id", UUID.class),
                rs.getString("nome"),
                rs.getString("imagem_url")), alunoId);
    }

    public boolean alunoAdquiriuBackground(UUID alunoId, UUID produtoId) {
        Boolean adquirido = jdbc.queryForObject("""
                select exists (
                    select 1
                      from vw_backgrounds_do_aluno
                     where aluno_id = ? and produto_id = ?
                )
                """, Boolean.class, alunoId, produtoId);
        return Boolean.TRUE.equals(adquirido);
    }

    public void atualizarBackground(UUID alunoId, UUID produtoId) {
        jdbc.update("""
                update usuario
                   set background_produto_id = ?
                 where id = ? and perfil = 'ALUNO'
                """, produtoId, alunoId);
    }

    public List<AlunoResumo> listarAlunos(String busca, Boolean ativo, int limite, long deslocamento) {
        ConsultaAlunos consulta = consultaAlunos(busca, ativo);
        var parametros = new ArrayList<>(consulta.parametros());
        parametros.add(limite);
        parametros.add(deslocamento);
        return jdbc.query("""
                select %s from usuario %s
                 order by lower(nome_usuario), id
                 limit ? offset ?
                """.formatted(COLUNAS_ALUNO, consulta.where()), ALUNO_MAPPER, parametros.toArray());
    }

    public long contarAlunos(String busca, Boolean ativo) {
        ConsultaAlunos consulta = consultaAlunos(busca, ativo);
        Long total = jdbc.queryForObject("select count(*) from usuario " + consulta.where(),
                Long.class, consulta.parametros().toArray());
        return total == null ? 0 : total;
    }

    public void criarAluno(UUID id, String nomeUsuario, String nome, LocalDate nascimento, String senhaHash) {
        jdbc.update("""
                insert into usuario
                    (id, nome_usuario, nome, perfil, senha_hash, deve_trocar_senha,
                     data_nascimento, ativo, tentativas_login_falhas)
                values (?, ?, ?, 'ALUNO', ?, true, ?, true, 0)
                """, id, nomeUsuario, nome, senhaHash, nascimento);
    }

    public void atualizarPerfil(UUID id, String nomeUsuario, String bio, String fotoUrl) {
        jdbc.update("""
                update usuario
                   set nome_usuario = ?, bio = ?, foto_caminho = ?
                 where id = ?
                """, nomeUsuario, bio, fotoUrl, id);
    }

    public void atualizarFoto(UUID id, String fotoUrl) {
        jdbc.update("update usuario set foto_caminho = ? where id = ?", fotoUrl, id);
    }

    public void atualizarAluno(UUID id, String nome, LocalDate nascimento, String bio) {
        jdbc.update("""
                update usuario
                   set nome = ?, data_nascimento = ?, bio = ?
                 where id = ? and perfil = 'ALUNO'
                """, nome, nascimento, bio, id);
    }

    public void removerFoto(UUID id) {
        jdbc.update("update usuario set foto_caminho = null where id = ? and perfil = 'ALUNO'", id);
    }

    public void removerMinhaFoto(UUID id) {
        jdbc.update("update usuario set foto_caminho = null where id = ?", id);
    }

    public void atualizarAtivo(UUID id, boolean ativo) {
        jdbc.update("update usuario set ativo = ? where id = ? and perfil = 'ALUNO'", ativo, id);
    }

    public void atualizarSenhaTemporaria(UUID id, String senhaHash) {
        jdbc.update("""
                update usuario
                   set senha_hash = ?, deve_trocar_senha = true,
                       tentativas_login_falhas = 0, bloqueado_ate = null
                 where id = ? and perfil = 'ALUNO'
                """, senhaHash, id);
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

    public record AlunoResumo(UUID id, String nomeUsuario, String nome,
            LocalDate dataNascimento, String bio, String fotoUrl, boolean ativo, int saldo) {
    }

    public record PerfilPublico(
            UUID id, String nomeUsuario, String bio, String fotoUrl, String backgroundUrl, boolean ativo) {
    }

    private record ConsultaAlunos(String where, List<Object> parametros) {
    }

    private static final RowMapper<Usuario> MAPPER = UsuarioRepository::mapear;
    private static final RowMapper<AlunoResumo> ALUNO_MAPPER = (rs, rowNum) -> {
        var nascimento = rs.getDate("data_nascimento");
        return new AlunoResumo(
                rs.getObject("id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getString("nome"),
                nascimento == null ? null : nascimento.toLocalDate(),
                rs.getString("bio"),
                rs.getString("foto_url"),
                rs.getBoolean("ativo"),
                rs.getInt("saldo_dracmas"));
    };

    private ConsultaAlunos consultaAlunos(String busca, Boolean ativo) {
        StringBuilder where = new StringBuilder("where perfil = 'ALUNO'");
        var parametros = new ArrayList<Object>();
        if (busca != null && !busca.isBlank()) {
            where.append(" and (lower(nome_usuario) like ? or lower(nome) like ?)");
            String termo = "%" + busca.strip().toLowerCase(Locale.ROOT) + "%";
            parametros.add(termo);
            parametros.add(termo);
        }
        if (ativo != null) {
            where.append(" and ativo = ?");
            parametros.add(ativo);
        }
        return new ConsultaAlunos(where.toString(), parametros);
    }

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
                rs.getObject("background_produto_id", UUID.class),
                rs.getString("background_url"),
                rs.getBoolean("ativo"),
                rs.getInt("tentativas_login"),
                instante(rs, "bloqueado_ate"));
    }

    private static Instant instante(ResultSet rs, String coluna) throws SQLException {
        Timestamp valor = rs.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }
}
