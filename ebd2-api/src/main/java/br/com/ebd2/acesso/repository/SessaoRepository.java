package br.com.ebd2.acesso.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.usuario.model.Usuario;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class SessaoRepository {

    private final JdbcTemplate jdbc;

    public SessaoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<RefreshRegistro> buscarRefresh(String hash) {
        return jdbc.query("""
                select rt.sessao_id, rt.expira_em as refresh_expira_em, rt.usado_em,
                       s.expira_em as sessao_expira_em, s.revogada_em, s.usuario_id,
                       u.id, u.nome_usuario, u.nome, u.perfil, u.senha_hash, u.deve_trocar_senha,
                       u.data_nascimento, u.bio, u.foto_caminho as foto_url,
                       u.background_produto_id, p.imagem_url as background_url, u.ativo,
                       u.tentativas_login_falhas as tentativas_login, u.bloqueado_ate, u.saldo_dracmas
                  from refresh_token rt
                  join sessao s on s.id = rt.sessao_id
                  join usuario u on u.id = s.usuario_id
                  left join produto p on p.id = u.background_produto_id
                 where rt.token_hash = ?
                """, (rs, rowNum) -> mapearRefresh(rs), hash).stream().findFirst();
    }

    public Optional<RefreshRegistro> buscarRefreshParaAtualizar(String hash) {
        return jdbc.query("""
                select rt.sessao_id, rt.expira_em as refresh_expira_em, rt.usado_em,
                       s.expira_em as sessao_expira_em, s.revogada_em, s.usuario_id,
                       u.id, u.nome_usuario, u.nome, u.perfil, u.senha_hash, u.deve_trocar_senha,
                       u.data_nascimento, u.bio, u.foto_caminho as foto_url,
                       u.background_produto_id, p.imagem_url as background_url, u.ativo,
                       u.tentativas_login_falhas as tentativas_login, u.bloqueado_ate, u.saldo_dracmas
                  from refresh_token rt
                  join sessao s on s.id = rt.sessao_id
                  join usuario u on u.id = s.usuario_id
                  left join produto p on p.id = u.background_produto_id
                 where rt.token_hash = ?
                 for update of rt, s
                """, (rs, rowNum) -> mapearRefresh(rs), hash).stream().findFirst();
    }

    public void criarSessao(UUID sessaoId, UUID usuarioId, Instant expiraEm) {
        jdbc.update("""
                insert into sessao (id, usuario_id, created_at, expira_em)
                values (?, ?, current_timestamp, ?)
                """, sessaoId, usuarioId, Timestamp.from(expiraEm));
    }

    public void criarRefresh(UUID id, UUID sessaoId, String hash, Instant expiraEm) {
        jdbc.update("""
                insert into refresh_token (id, sessao_id, token_hash, created_at, expira_em)
                values (?, ?, ?, current_timestamp, ?)
                """, id, sessaoId, hash, Timestamp.from(expiraEm));
    }

    public List<UUID> sessoesAtivas(UUID usuarioId) {
        return jdbc.query("""
                select id from sessao
                 where usuario_id = ? and revogada_em is null and expira_em > current_timestamp
                 order by created_at asc
                """, (rs, rowNum) -> rs.getObject("id", UUID.class), usuarioId);
    }

    public void revogarSessao(UUID sessaoId, String motivo) {
        jdbc.update("""
                update sessao
                   set revogada_em = current_timestamp, motivo_revogacao = ?
                 where id = ? and revogada_em is null
                """, motivo, sessaoId);
    }

    public List<UUID> revogarTodas(UUID usuarioId, String motivo) {
        List<UUID> ids = jdbc.query("""
                select id from sessao
                 where usuario_id = ? and revogada_em is null
                """, (rs, rowNum) -> rs.getObject("id", UUID.class), usuarioId);
        jdbc.update("""
                update sessao
                   set revogada_em = current_timestamp, motivo_revogacao = ?
                 where usuario_id = ? and revogada_em is null
                """, motivo, usuarioId);
        return ids;
    }

    public List<UUID> revogarOutras(UUID usuarioId, UUID sessaoAtual, String motivo) {
        List<UUID> ids = jdbc.query("""
                select id from sessao
                 where usuario_id = ? and id <> ? and revogada_em is null
                """, (rs, rowNum) -> rs.getObject("id", UUID.class), usuarioId, sessaoAtual);
        jdbc.update("""
                update sessao
                   set revogada_em = current_timestamp, motivo_revogacao = ?
                 where usuario_id = ? and id <> ? and revogada_em is null
                """, motivo, usuarioId, sessaoAtual);
        return ids;
    }

    public List<UUID> buscarSessoesRevogadasRecentes() {
        return jdbc.query("""
                select id from sessao
                 where revogada_em >= current_timestamp - interval '15 minutes'
                """, (rs, rowNum) -> rs.getObject("id", UUID.class));
    }

    public void atualizarExpiracaoSessao(UUID sessaoId, Instant expiraEm) {
        jdbc.update("update sessao set expira_em = ? where id = ?",
                Timestamp.from(expiraEm), sessaoId);
    }

    public void marcarRefreshUsado(UUID sessaoId) {
        jdbc.update("""
                update refresh_token set usado_em = current_timestamp
                 where sessao_id = ? and usado_em is null
                """, sessaoId);
    }

    public void marcarRefreshUsado(String hash) {
        jdbc.update("update refresh_token set usado_em = current_timestamp where token_hash = ?", hash);
    }

    private static RefreshRegistro mapearRefresh(ResultSet rs) throws SQLException {
        var nascimento = rs.getDate("data_nascimento");
        Usuario usuario = new Usuario(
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
        return new RefreshRegistro(
                rs.getObject("sessao_id", UUID.class),
                usuario,
                instante(rs, "refresh_expira_em"),
                instante(rs, "usado_em"),
                instante(rs, "sessao_expira_em"),
                instante(rs, "revogada_em"));
    }

    private static Instant instante(ResultSet rs, String coluna) throws SQLException {
        Timestamp valor = rs.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }

    public record RefreshRegistro(UUID sessaoId, Usuario usuario, Instant refreshExpiraEm,
            Instant usadoEm, Instant sessaoExpiraEm, Instant revogadaEm) {
    }
}
