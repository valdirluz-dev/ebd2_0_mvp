package br.com.ebd2.usuario.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.domain.ProdutoEntity;
import br.com.ebd2.usuario.domain.BackgroundAdquiridoView;
import br.com.ebd2.usuario.domain.UsuarioEntity;
import br.com.ebd2.usuario.model.Usuario;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public class UsuarioRepository {

    private static final String ALUNO = "ALUNO";
    private static final String PROFESSOR = "PROFESSOR";

    private final UsuarioJpaRepository usuarios;
    private final BackgroundAdquiridoJpaRepository backgrounds;

    public UsuarioRepository(UsuarioJpaRepository usuarios,
            BackgroundAdquiridoJpaRepository backgrounds) {
        this.usuarios = usuarios;
        this.backgrounds = backgrounds;
    }

    public Optional<Usuario> buscarPorNomeUsuario(String nomeUsuario) {
        return usuarios.findByNomeUsuarioIgnoreCase(nomeUsuario).map(UsuarioRepository::mapear);
    }

    public Optional<Usuario> buscarPorId(UUID id) {
        return usuarios.buscarComBackground(id).map(UsuarioRepository::mapear);
    }

    public Optional<AlunoResumo> buscarAluno(UUID id) {
        return usuarios.findByIdAndPerfil(id, ALUNO).map(UsuarioRepository::resumo);
    }

    public boolean existeAluno(UUID id) {
        return usuarios.existsByIdAndPerfil(id, ALUNO);
    }

    public List<UUID> listarIdsAlunosAtivos() {
        return usuarios.listarIdsAlunosAtivos();
    }

    public Optional<PerfilPublico> buscarPerfilPublico(UUID id) {
        return usuarios.buscarAlunoComBackground(id).map(usuario -> new PerfilPublico(
                usuario.getId(), usuario.getNomeUsuario(), usuario.getBio(),
                usuario.getFotoCaminho(), imagemBackground(usuario), usuario.isAtivo()));
    }

    public record BackgroundAcquired(UUID produtoId, String nome, String imagemUrl) {
    }

    public List<BackgroundAcquired> listarBackgrounds(UUID alunoId) {
        return backgrounds.findAllByAlunoIdOrderByNomeAscProdutoIdAsc(alunoId).stream()
                .map(background -> new BackgroundAcquired(
                        background.getProdutoId(), background.getNome(), background.getImagemUrl()))
                .toList();
    }

    public boolean alunoAdquiriuBackground(UUID alunoId, UUID produtoId) {
        return backgrounds.existsByAlunoIdAndProdutoId(alunoId, produtoId);
    }

    @Transactional
    public void atualizarBackground(UUID alunoId, UUID produtoId) {
        usuarios.atualizarBackground(alunoId, produtoId);
    }

    public List<AlunoResumo> listarAlunos(String busca, Boolean ativo, int limite, long deslocamento) {
        String termo = busca == null || busca.isBlank()
                ? null : "%" + busca.strip().toLowerCase(Locale.ROOT) + "%";
        int pagina = Math.toIntExact(deslocamento / limite);
        return usuarios.listarAlunos(busca == null || busca.isBlank() ? null : busca,
                        termo, ativo, PageRequest.of(pagina, limite))
                .stream().map(UsuarioRepository::resumo).toList();
    }

    public long contarAlunos(String busca, Boolean ativo) {
        String termo = busca == null || busca.isBlank()
                ? null : "%" + busca.strip().toLowerCase(Locale.ROOT) + "%";
        return usuarios.contarAlunos(busca == null || busca.isBlank() ? null : busca, termo, ativo);
    }

    @Transactional
    public void criarAluno(UUID id, String nomeUsuario, String nome,
            LocalDate nascimento, String senhaHash) {
        usuarios.saveAndFlush(new UsuarioEntity(id, nomeUsuario, nome, ALUNO, senhaHash, nascimento));
    }

    @Transactional
    public void atualizarPerfil(UUID id, String nomeUsuario, String bio, String fotoUrl) {
        usuarios.atualizarPerfil(id, nomeUsuario, bio, fotoUrl);
    }

    @Transactional
    public void atualizarFoto(UUID id, String fotoUrl) {
        usuarios.atualizarFoto(id, fotoUrl);
    }

    @Transactional
    public void atualizarAluno(UUID id, String nome, LocalDate nascimento, String bio) {
        usuarios.atualizarAluno(id, nome, nascimento, bio);
    }

    @Transactional
    public void removerFoto(UUID id) {
        usuarios.removerFoto(id);
    }

    @Transactional
    public void removerMinhaFoto(UUID id) {
        usuarios.removerMinhaFoto(id);
    }

    @Transactional
    public void atualizarAtivo(UUID id, boolean ativo) {
        usuarios.atualizarAtivo(id, ativo);
    }

    @Transactional
    public void atualizarSenhaTemporaria(UUID id, String senhaHash) {
        usuarios.atualizarSenhaTemporaria(id, senhaHash);
    }

    public boolean existeProfessor() {
        return usuarios.existsByPerfil(PROFESSOR);
    }

    @Transactional
    public void criarProfessor(UUID id, String username, String nome, String senhaHash) {
        usuarios.saveAndFlush(new UsuarioEntity(id, username, nome, PROFESSOR, senhaHash, null));
    }

    @Transactional
    public LoginFalha registrarFalhaLogin(UUID id, int maxTentativas, int bloqueioMinutos) {
        UsuarioJpaRepository.LoginFalhaProjection resultado = usuarios.registrarFalhaLogin(
                        id, maxTentativas, bloqueioMinutos)
                .orElseThrow(() -> new EmptyResultDataAccessException(1));
        return new LoginFalha(resultado.getTentativas(), resultado.getBloqueadoAte());
    }

    @Transactional
    public void zerarFalhasLogin(UUID id) {
        usuarios.zerarFalhasLogin(id);
    }

    @Transactional
    public void atualizarSenha(UUID id, String senhaHash) {
        usuarios.atualizarSenha(id, senhaHash);
    }

    public record LoginFalha(int tentativas, Instant bloqueadoAte) {
    }

    public record AlunoResumo(UUID id, String nomeUsuario, String nome,
            LocalDate dataNascimento, String bio, String fotoUrl, boolean ativo, int saldo) {
    }

    public record PerfilPublico(
            UUID id, String nomeUsuario, String bio, String fotoUrl, String backgroundUrl, boolean ativo) {
    }

    private static AlunoResumo resumo(UsuarioEntity usuario) {
        return new AlunoResumo(usuario.getId(), usuario.getNomeUsuario(), usuario.getNome(),
                usuario.getDataNascimento(), usuario.getBio(), usuario.getFotoCaminho(),
                usuario.isAtivo(), usuario.getSaldoDracmas());
    }

    private static Usuario mapear(UsuarioEntity usuario) {
        return new Usuario(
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
                imagemBackground(usuario),
                usuario.isAtivo(),
                usuario.getTentativasLoginFalhas(),
                usuario.getBloqueadoAte());
    }

    private static String imagemBackground(UsuarioEntity usuario) {
        ProdutoEntity background = usuario.getBackgroundProduto();
        return background == null ? null : background.getImagemUrl();
    }
}
