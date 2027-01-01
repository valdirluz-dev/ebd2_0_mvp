package br.com.ebd2.usuario.service;

import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

import br.com.ebd2.acesso.dto.MeResponse;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.security.RevokedSessionRegistry;
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.ranking.service.RankingService;
import br.com.ebd2.badge.repository.BadgeRepository;
import br.com.ebd2.usuario.dto.AlunoResponse;
import br.com.ebd2.usuario.dto.AtualizarAlunoRequest;
import br.com.ebd2.usuario.dto.BackgroundResponse;
import br.com.ebd2.usuario.dto.CriarAlunoRequest;
import br.com.ebd2.usuario.dto.PaginaResponse;
import br.com.ebd2.usuario.dto.PatchMeRequest;
import br.com.ebd2.usuario.dto.PerfilPublicoResponse;
import br.com.ebd2.usuario.dto.SenhaTemporariaRequest;
import br.com.ebd2.usuario.model.Usuario;
import br.com.ebd2.usuario.repository.UsuarioRepository;
import br.com.ebd2.usuario.repository.UsuarioRepository.AlunoResumo;
import br.com.ebd2.usuario.repository.UsuarioRepository.PerfilPublico;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;

@Service
public class UsuarioService {

    private static final Pattern NOME_USUARIO = Pattern.compile("^[A-Za-z0-9._-]{3,30}$");

    private final UsuarioRepository usuarios;
    private final UsuarioWriteService writes;
    private final RevokedSessionRegistry revokedSessions;
    private final RankingService ranking;
    private final BadgeRepository badges;
    private final ImagemService imagens;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);

    public UsuarioService(UsuarioRepository usuarios, UsuarioWriteService writes,
            RevokedSessionRegistry revokedSessions, RankingService ranking, BadgeRepository badges,
            ImagemService imagens) {
        this.usuarios = usuarios;
        this.writes = writes;
        this.revokedSessions = revokedSessions;
        this.ranking = ranking;
        this.badges = badges;
        this.imagens = imagens;
    }

    @Transactional
    public MeResponse atualizarMeuPerfil(PatchMeRequest request) {
        UsuarioPrincipal principal = exigirUsuarioLogado();
        JsonNode campos = request == null ? null : request.campos();
        if (campos == null || !campos.isObject()) {
            throw validacao("O corpo da requisição deve ser um objeto");
        }
        validarCamposPermitidos(campos, List.of("nomeUsuario", "bio", "fotoUrl", "backgroundProdutoId"));
        if (campos.isEmpty()) {
            throw validacao("Informe ao menos um campo para atualizar");
        }

        var usuario = usuarios.buscarPorId(principal.id())
                .orElseThrow(() -> naoEncontrado("Usuário"));
        String nomeUsuario = campos.has("nomeUsuario")
                ? textoObrigatorio(campos.get("nomeUsuario"), "nomeUsuario")
                : usuario.nomeUsuario();
        if (!NOME_USUARIO.matcher(nomeUsuario).matches()) {
            throw validacao("Use de 3 a 30 letras, números, ponto, hífen ou sublinhado");
        }
        String bio = campos.has("bio")
                ? textoOpcional(campos.get("bio"), "bio", 300)
                : usuario.bio();
        String fotoUrl = campos.has("fotoUrl")
                ? validarFotoDoPerfil(principal, campos.get("fotoUrl"), usuario.fotoUrl())
                : usuario.fotoUrl();

        writes.atualizarPerfil(principal.id(), nomeUsuario, bio, fotoUrl);
        if (!java.util.Objects.equals(usuario.fotoUrl(), fotoUrl)) {
            imagens.liberar(usuario.fotoUrl());
        }
        if (campos.has("backgroundProdutoId")) {
            JsonNode background = campos.get("backgroundProdutoId");
            UUID backgroundProdutoId = null;
            if (!background.isNull()) {
                if (!background.isTextual()) {
                    throw validacao("backgroundProdutoId deve ser UUID ou null");
                }
                try {
                    backgroundProdutoId = UUID.fromString(background.textValue());
                } catch (IllegalArgumentException exception) {
                    throw validacao("backgroundProdutoId deve ser UUID ou null");
                }
                if (!usuarios.alunoAdquiriuBackground(principal.id(), backgroundProdutoId)) {
                    throw erro(HttpStatus.CONFLICT, "BACKGROUND_NAO_ADQUIRIDO",
                            "O background não foi adquirido pelo aluno");
                }
            }
            usuarios.atualizarBackground(principal.id(), backgroundProdutoId);
        }
        var atualizado = usuarios.buscarPorId(principal.id())
                .orElseThrow(() -> naoEncontrado("Usuário"));
        return new MeResponse(atualizado.id(), atualizado.nomeUsuario(), atualizado.nome(),
                atualizado.perfil(), atualizado.dataNascimento(), atualizado.bio(),
                atualizado.fotoUrl(), atualizado.backgroundProdutoId(),
                atualizado.backgroundUrl(), atualizado.deveTrocarSenha());
    }

    @Transactional
    public String atualizarMinhaFoto(MultipartFile arquivo, UUID usuarioId) {
        Usuario usuario = usuarios.buscarPorId(usuarioId)
                .orElseThrow(() -> naoEncontrado("Usuário"));
        return substituirFoto(usuarioId, usuarioId, arquivo, usuario.fotoUrl());
    }

    @Transactional
    public String enviarFotoAluno(UUID alunoId, MultipartFile arquivo) {
        var aluno = usuarios.buscarAluno(alunoId)
                .orElseThrow(() -> naoEncontrado("Aluno"));
        UsuarioPrincipal professor = exigirUsuarioLogado();
        return substituirFoto(alunoId, professor.id(), arquivo, aluno.fotoUrl());
    }

    @Transactional
    public String definirFotoAluno(UUID alunoId, String fotoUrl) {
        var aluno = usuarios.buscarAluno(alunoId)
                .orElseThrow(() -> naoEncontrado("Aluno"));
        String novaFotoUrl = validarFotoUrl(fotoUrl);
        if (novaFotoUrl == null) {
            throw validacao("A foto é obrigatória");
        }
        if (!java.util.Objects.equals(aluno.fotoUrl(), novaFotoUrl)) {
            writes.atualizarFoto(alunoId, novaFotoUrl);
            imagens.liberar(aluno.fotoUrl());
        }
        return novaFotoUrl;
    }

    @Transactional
    public void removerMinhaFoto(UUID usuarioId) {
        Usuario usuario = usuarios.buscarPorId(usuarioId)
                .orElseThrow(() -> naoEncontrado("Usuário"));
        writes.removerMinhaFoto(usuarioId);
        imagens.liberar(usuario.fotoUrl());
    }

    public AlunoResponse criarAluno(CriarAlunoRequest request) {
        UUID id = writes.criarAluno(request.nomeUsuario(), request.nome(), request.dataNascimento(),
                passwordEncoder.encode(request.senhaTemporaria()));
        return buscarAluno(id);
    }

    public PaginaResponse<AlunoResponse> listarAlunos(String q, Boolean ativo, int pagina, int tamanho) {
        if (pagina < 0 || tamanho < 1 || tamanho > 100) {
            throw validacao("A paginação solicitada é inválida");
        }
        long total = usuarios.contarAlunos(q, ativo);
        List<AlunoResponse> alunos = usuarios.listarAlunos(q, ativo, tamanho, (long) pagina * tamanho)
                .stream().map(UsuarioService::respostaAluno).toList();
        int paginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaResponse<>(alunos, pagina, tamanho, total, paginas);
    }

    public PerfilPublicoResponse buscarPerfilPublico(UUID id) {
        PerfilPublico perfil = usuarios.buscarPerfilPublico(id)
                .orElseThrow(() -> naoEncontrado("Aluno"));
        UsuarioPrincipal solicitante = exigirUsuarioLogado();
        if (!perfil.ativo() && "ALUNO".equals(solicitante.perfil()) && !solicitante.id().equals(id)) {
            throw naoEncontrado("Aluno");
        }
        RankingService.PosicoesPerfil posicoes = ranking.posicoesPerfil(id);
        return new PerfilPublicoResponse(perfil.id(), perfil.nomeUsuario(), perfil.bio(),
                perfil.fotoUrl(), perfil.backgroundUrl(), posicoes.dracmas(), posicoes.desempenho(),
                badges.listarConcedidos(id));
    }

    @Transactional(readOnly = true)
    public List<BackgroundResponse> listarBackgrounds(UUID alunoId) {
        UsuarioPrincipal principal = exigirUsuarioLogado();
        if (!"PROFESSOR".equals(principal.perfil()) && !principal.id().equals(alunoId)) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Acesso não permitido");
        }
        if (!usuarios.existeAluno(alunoId)) {
            throw naoEncontrado("Aluno");
        }
        return usuarios.listarBackgrounds(alunoId).stream()
                .map(background -> new BackgroundResponse(
                        background.produtoId(), background.nome(), background.imagemUrl()))
                .toList();
    }

    public AlunoResponse buscarAluno(UUID id) {
        return usuarios.buscarAluno(id).map(UsuarioService::respostaAluno)
                .orElseThrow(() -> naoEncontrado("Aluno"));
    }

    public boolean existeAluno(UUID id) {
        return usuarios.existeAluno(id);
    }

    public List<UUID> listarIdsAlunosAtivos() {
        return usuarios.listarIdsAlunosAtivos();
    }

    public AlunoResponse atualizarAluno(UUID id, AtualizarAlunoRequest request) {
        exigirAluno(id);
        writes.atualizarAluno(id, request.nome(), request.dataNascimento(), request.bio());
        return buscarAluno(id);
    }

    public void removerFoto(UUID id) {
        var aluno = usuarios.buscarAluno(id).orElseThrow(() -> naoEncontrado("Aluno"));
        writes.removerFoto(id);
        imagens.liberar(aluno.fotoUrl());
    }

    public void atualizarAtivo(UUID id, boolean ativo) {
        UsuarioPrincipal principal = exigirUsuarioLogado();
        if (!ativo && principal.id().equals(id)) {
            throw new ErroApiException(HttpStatus.FORBIDDEN, "SEM_PERMISSAO",
                    "O professor não pode desativar a própria conta");
        }
        exigirAluno(id);
        writes.atualizarAtivo(id, ativo).forEach(revokedSessions::revogar);
    }

    public void definirSenhaTemporaria(UUID id, SenhaTemporariaRequest request) {
        exigirAluno(id);
        writes.definirSenhaTemporaria(id, passwordEncoder.encode(request.senhaTemporaria()))
                .forEach(revokedSessions::revogar);
    }

    public void revogarSessoes(UUID id) {
        exigirAluno(id);
        writes.revogarSessoes(id).forEach(revokedSessions::revogar);
    }

    private void exigirAluno(UUID id) {
        if (usuarios.buscarAluno(id).isEmpty()) {
            throw naoEncontrado("Aluno");
        }
    }

    private UsuarioPrincipal exigirUsuarioLogado() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw new ErroApiException(HttpStatus.UNAUTHORIZED,
                    "TOKEN_AUSENTE_OU_INVALIDO", "Autenticação necessária");
        }
        return usuario;
    }

    private static AlunoResponse respostaAluno(AlunoResumo aluno) {
        return new AlunoResponse(aluno.id(), aluno.nomeUsuario(), aluno.nome(),
                aluno.dataNascimento(), aluno.bio(), aluno.fotoUrl(), aluno.ativo(), aluno.saldo());
    }

    private String textoObrigatorio(JsonNode campo, String nome) {
        if (campo == null || !campo.isTextual() || campo.asString().isBlank()) {
            throw validacao("O campo " + nome + " deve ser um texto não vazio");
        }
        return campo.asString();
    }

    private String textoOpcional(JsonNode campo, String nome, int tamanhoMaximo) {
        if (campo == null || campo.isNull()) {
            return null;
        }
        if (!campo.isTextual() || campo.asString().length() > tamanhoMaximo) {
            throw validacao("O campo " + nome + " deve ser um texto de até " + tamanhoMaximo + " caracteres");
        }
        return campo.asString();
    }

    private String validarFoto(JsonNode campo) {
        String fotoUrl = textoOpcional(campo, "fotoUrl", 255);
        return validarFotoUrl(fotoUrl);
    }

    private String validarFotoUrl(String fotoUrl) {
        if (fotoUrl != null && fotoUrl.length() > 255) {
            throw validacao("O campo fotoUrl deve ter até 255 caracteres");
        }
        if (fotoUrl == null) {
            return null;
        }
        URI uri;
        try {
            uri = URI.create(fotoUrl);
        } catch (IllegalArgumentException exception) {
            throw validacao("A foto deve usar uma URL HTTPS válida");
        }
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null
                || uri.getHost().isBlank()) {
            throw validacao("A foto deve usar uma URL HTTPS válida");
        }
        return fotoUrl;
    }

    private String validarFotoDoPerfil(UsuarioPrincipal principal, JsonNode campo, String fotoAtual) {
        if (!"ALUNO".equals(principal.perfil())) {
            return validarFoto(campo);
        }
        if (campo == null || campo.isNull()) {
            return null;
        }
        if (campo.isTextual() && campo.asString().equals(fotoAtual)) {
            return fotoAtual;
        }
        throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Acesso não permitido");
    }

    private String substituirFoto(UUID usuarioId, UUID enviadoPor,
            MultipartFile arquivo, String fotoAtual) {
        String novaFotoUrl = imagens.salvar(arquivo, enviadoPor);
        try {
            writes.atualizarFoto(usuarioId, novaFotoUrl);
        } catch (RuntimeException exception) {
            try {
                imagens.descartar(novaFotoUrl);
            } catch (RuntimeException falhaAoDescartar) {
                exception.addSuppressed(falhaAoDescartar);
            }
            throw exception;
        }
        imagens.liberar(fotoAtual);
        return novaFotoUrl;
    }

    private void validarCamposPermitidos(JsonNode campos, List<String> permitidos) {
        campos.propertyNames().forEach(nome -> {
            if (!permitidos.contains(nome)) {
                throw validacao("Campo não permitido: " + nome);
            }
        });
    }

    private ErroApiException validacao(String mensagem) {
        return new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO", mensagem, Map.of());
    }

    private ErroApiException naoEncontrado(String tipo) {
        return new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", tipo + " não encontrado");
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }
}
