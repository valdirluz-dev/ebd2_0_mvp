package br.com.ebd2.acesso.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.acesso.domain.RefreshTokenEntity;
import br.com.ebd2.acesso.domain.SessaoEntity;
import br.com.ebd2.usuario.domain.UsuarioEntity;
import br.com.ebd2.usuario.model.Usuario;
import br.com.ebd2.usuario.repository.UsuarioJpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public class SessaoRepository {

    private final SessaoJpaRepository sessoes;
    private final RefreshTokenJpaRepository refreshTokens;
    private final UsuarioJpaRepository usuarios;

    public SessaoRepository(SessaoJpaRepository sessoes,
            RefreshTokenJpaRepository refreshTokens, UsuarioJpaRepository usuarios) {
        this.sessoes = sessoes;
        this.refreshTokens = refreshTokens;
        this.usuarios = usuarios;
    }

    public Optional<RefreshRegistro> buscarRefresh(String hash) {
        return refreshTokens.buscarPorHash(hash).map(SessaoRepository::registro);
    }

    @Transactional
    public Optional<RefreshRegistro> buscarRefreshParaAtualizar(String hash) {
        return refreshTokens.bloquearPorHash(hash).map(SessaoRepository::registro);
    }

    @Transactional
    public void criarSessao(UUID sessaoId, UUID usuarioId, Instant expiraEm) {
        UsuarioEntity usuario = usuarios.getReferenceById(usuarioId);
        sessoes.saveAndFlush(new SessaoEntity(sessaoId, usuario, expiraEm));
    }

    @Transactional
    public void criarRefresh(UUID id, UUID sessaoId, String hash, Instant expiraEm) {
        SessaoEntity sessao = sessoes.getReferenceById(sessaoId);
        refreshTokens.saveAndFlush(new RefreshTokenEntity(id, sessao, hash, expiraEm));
    }

    public List<UUID> sessoesAtivas(UUID usuarioId) {
        return sessoes.buscarAtivas(usuarioId);
    }

    @Transactional
    public void revogarSessao(UUID sessaoId, String motivo) {
        sessoes.revogar(sessaoId, motivo);
    }

    @Transactional
    public List<UUID> revogarTodas(UUID usuarioId, String motivo) {
        List<UUID> ids = sessoes.buscarNaoRevogadas(usuarioId);
        sessoes.revogarTodas(usuarioId, motivo);
        return ids;
    }

    @Transactional
    public List<UUID> revogarOutras(UUID usuarioId, UUID sessaoAtual, String motivo) {
        List<UUID> ids = sessoes.buscarOutrasNaoRevogadas(usuarioId, sessaoAtual);
        sessoes.revogarOutras(usuarioId, sessaoAtual, motivo);
        return ids;
    }

    public List<UUID> buscarSessoesRevogadasRecentes() {
        return sessoes.buscarRevogadasRecentes();
    }

    @Transactional
    public void atualizarExpiracaoSessao(UUID sessaoId, Instant expiraEm) {
        sessoes.atualizarExpiracao(sessaoId, expiraEm);
    }

    @Transactional
    public void marcarRefreshUsado(UUID sessaoId) {
        refreshTokens.marcarUsadosDaSessao(sessaoId);
    }

    @Transactional
    public void marcarRefreshUsado(String hash) {
        refreshTokens.marcarUsado(hash);
    }

    private static RefreshRegistro registro(RefreshTokenEntity token) {
        SessaoEntity sessao = token.getSessao();
        UsuarioEntity usuario = sessao.getUsuario();
        Usuario model = new Usuario(
                usuario.getId(),
                usuario.getNomeUsuario(),
                usuario.getNome(),
                usuario.getPerfil(),
                usuario.getSenhaHash(),
                usuario.isDeveTrocarSenha(),
                usuario.getDataNascimento(),
                usuario.getBio(),
                usuario.getFotoCaminho(),
                usuario.getBackgroundProdutoId(),
                usuario.getBackgroundProduto() == null
                        ? null : usuario.getBackgroundProduto().getImagemUrl(),
                usuario.isAtivo(),
                usuario.getTentativasLoginFalhas(),
                usuario.getBloqueadoAte());
        return new RefreshRegistro(
                sessao.getId(), model, token.getExpiraEm(), token.getUsadoEm(),
                sessao.getExpiraEm(), sessao.getRevogadaEm());
    }

    public record RefreshRegistro(UUID sessaoId, Usuario usuario, Instant refreshExpiraEm,
            Instant usadoEm, Instant sessaoExpiraEm, Instant revogadaEm) {
    }
}
