package br.com.ebd2.temas.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.loja.dto.AtualizarProdutoRequest;
import br.com.ebd2.loja.dto.CriarProdutoRequest;
import br.com.ebd2.loja.service.PedidoService;
import br.com.ebd2.loja.service.ProdutoService;
import br.com.ebd2.temas.domain.TemaUiKitEntity;
import br.com.ebd2.temas.dto.AtualizarTemaRequest;
import br.com.ebd2.temas.dto.CriarTemaRequest;
import br.com.ebd2.temas.dto.TemaAtivoResponse;
import br.com.ebd2.temas.dto.TemaInventarioResponse;
import br.com.ebd2.temas.dto.TemaResponse;
import br.com.ebd2.temas.repository.TemaUiKitJpaRepository;
import br.com.ebd2.temas.repository.TemaUiKitJpaRepository.TemaInventarioProjection;
import br.com.ebd2.temas.repository.TemaUiKitJpaRepository.TemaProjection;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
public class TemaUiKitService {

    private final TemaUiKitJpaRepository repository;
    private final ProdutoService produtos;
    private final PedidoService pedidos;
    private final ManifestoTemaValidator manifestoValidator;
    private final JsonMapper jsonMapper;

    public TemaUiKitService(TemaUiKitJpaRepository repository, ProdutoService produtos,
            PedidoService pedidos, ManifestoTemaValidator manifestoValidator, JsonMapper jsonMapper) {
        this.repository = repository;
        this.produtos = produtos;
        this.pedidos = pedidos;
        this.manifestoValidator = manifestoValidator;
        this.jsonMapper = jsonMapper;
    }

    @Transactional(readOnly = true)
    public List<TemaResponse> listar(boolean incluirNaoPublicados) {
        if (incluirNaoPublicados && !professorAtual()) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Acesso não permitido");
        }
        List<TemaProjection> temas = incluirNaoPublicados
                ? repository.listarTodos()
                : repository.listarPublicados();
        return temas.stream().map(this::resposta).toList();
    }

    @Transactional(readOnly = true)
    public TemaResponse buscar(UUID id) {
        return resposta(buscarProjection(id, professorAtual()));
    }

    @Transactional(readOnly = true)
    public JsonNode buscarManifesto(UUID id) {
        String manifestoJson = repository.buscarManifestoJson(id, professorAtual())
                .orElseThrow(this::naoEncontrado);
        try {
            return jsonMapper.readTree(manifestoJson);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Manifesto persistido inválido para o tema " + id, exception);
        }
    }

    @Transactional
    public TemaResponse criar(CriarTemaRequest request) {
        ManifestoTemaValidator.Manifesto manifesto = manifestoValidator.validar(request.manifesto());
        if (repository.existsByManifestoSlug(manifesto.slug())) {
            throw erro(HttpStatus.CONFLICT, "MANIFESTO_ID_EM_USO",
                    "O id do manifesto já está em uso");
        }
        String manifestoJson = serializar(request.manifesto());
        UUID id = produtos.criar(new CriarProdutoRequest(
                request.nome().strip(), stripOuNulo(request.descricao()), "DIGITAL",
                request.precoDracmas(), request.imagemPreviewUrl().strip())).id();
        String url = urlManifesto(id);
        repository.save(new TemaUiKitEntity(id, manifesto.slug(), url, manifestoJson, manifesto.versao()));
        repository.flush();
        return resposta(repository.buscar(id, true).orElseThrow(
                () -> new IllegalStateException("Tema criado não pôde ser carregado")));
    }

    @Transactional
    public TemaResponse atualizar(UUID id, AtualizarTemaRequest request) {
        TemaUiKitEntity atual = repository.bloquearPorId(id).orElseThrow(this::naoEncontrado);
        ManifestoTemaValidator.Manifesto manifesto = manifestoValidator.validar(request.manifesto());
        if (manifesto.versao() <= atual.getVersao()) {
            throw erro(HttpStatus.BAD_REQUEST, "MANIFESTO_INVALIDO",
                    "A versão do manifesto deve ser maior que a versão atual");
        }
        if (repository.existsByManifestoSlugAndIdNot(manifesto.slug(), id)) {
            throw erro(HttpStatus.CONFLICT, "MANIFESTO_ID_EM_USO",
                    "O id do manifesto já está em uso");
        }

        produtos.atualizar(id, new AtualizarProdutoRequest(
                request.nome().strip(), stripOuNulo(request.descricao()), request.precoDracmas(),
                request.imagemPreviewUrl().strip(), null, request.publicado()));
        atual.atualizarManifesto(manifesto.slug(), urlManifesto(id),
                serializar(request.manifesto()), manifesto.versao());
        repository.save(atual);
        repository.flush();
        return resposta(repository.buscar(id, true).orElseThrow(
                () -> new IllegalStateException("Tema atualizado não pôde ser carregado")));
    }

    @Transactional
    public TemaInventarioResponse comprar(UUID temaId) {
        UsuarioPrincipal aluno = alunoAtual();
        TemaProjection tema = buscarProjection(temaId, false);
        if (!tema.getPublicado() || tema.getPrecoDracmas() == null) {
            throw naoEncontrado();
        }
        pedidos.comprarTemaDigital(temaId);
        List<TemaInventarioProjection> inventario = repository.listarInventario(aluno.id());
        return inventario.stream()
                .filter(item -> item.getId().equals(temaId))
                .findFirst()
                .map(item -> inventario(item, item.getAtivo()))
                .orElseThrow(() -> new IllegalStateException(
                        "A compra do tema " + temaId + " não gerou inventário"));
    }

    @Transactional(readOnly = true)
    public List<TemaInventarioResponse> meusTemas() {
        UUID alunoId = alunoAtual().id();
        return repository.listarInventario(alunoId).stream()
                .map(item -> inventario(item, item.getAtivo()))
                .toList();
    }

    @Transactional(readOnly = true)
    public TemaAtivoResponse temaAtivo() {
        UUID alunoId = alunoAtual().id();
        return repository.buscarAtivo(alunoId)
                .map(tema -> new TemaAtivoResponse(resposta(tema), tema.getAtivadoEm()))
                .orElseGet(() -> new TemaAtivoResponse(null, null));
    }

    @Transactional
    public TemaAtivoResponse ativar(UUID temaId) {
        UUID alunoId = alunoAtual().id();
        if (repository.listarInventario(alunoId).stream()
                .noneMatch(item -> item.getId().equals(temaId))) {
            throw naoEncontrado();
        }
        repository.ativar(alunoId, temaId);
        return temaAtivo();
    }

    @Transactional
    public void desativar() {
        repository.desativar(alunoAtual().id());
    }

    private TemaProjection buscarProjection(UUID id, boolean incluirIndisponivel) {
        return repository.buscar(id, incluirIndisponivel)
                .orElseThrow(this::naoEncontrado);
    }

    private TemaResponse resposta(TemaProjection tema) {
        return new TemaResponse(tema.getId(), tema.getChave(), tema.getNome(), tema.getDescricao(),
                tema.getPrecoDracmas(), tema.getPublicado(), tema.getImagemPreviewUrl(),
                tema.getManifestoUrl(), tema.getVersao(), tema.getCreatedAt(), tema.getUpdatedAt());
    }

    private TemaInventarioResponse inventario(TemaInventarioProjection tema, boolean ativo) {
        return new TemaInventarioResponse(resposta(tema), tema.getAdquiridoEm(), ativo);
    }

    private String serializar(JsonNode manifesto) {
        try {
            return jsonMapper.writeValueAsString(manifesto);
        } catch (JacksonException exception) {
            throw new IllegalArgumentException("Não foi possível serializar o manifesto", exception);
        }
    }

    private String urlManifesto(UUID id) {
        return "/api/v1/temas/" + id + "/manifest";
    }

    private UsuarioPrincipal alunoAtual() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Autenticação necessária");
        }
        if (!"ALUNO".equals(usuario.perfil())) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Apenas alunos podem acessar seus temas");
        }
        return usuario;
    }

    private boolean professorAtual() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        return usuario != null && "PROFESSOR".equals(usuario.perfil());
    }

    private String stripOuNulo(String valor) {
        return valor == null ? null : valor.strip();
    }

    private ErroApiException naoEncontrado() {
        return erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Tema não encontrado");
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem, Map.of());
    }
}
