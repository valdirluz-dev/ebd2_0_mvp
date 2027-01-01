package br.com.ebd2.loja.service;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.loja.dto.AtualizarProdutoRequest;
import br.com.ebd2.loja.dto.CriarProdutoRequest;
import br.com.ebd2.loja.dto.ProdutoResponse;
import br.com.ebd2.loja.repository.ProdutoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProdutoService {

    private static final Set<String> TIPOS = Set.of("FISICO", "DIGITAL");

    private final ProdutoRepository repository;
    private final ImagemService imagens;

    public ProdutoService(ProdutoRepository repository, ImagemService imagens) {
        this.repository = repository;
        this.imagens = imagens;
    }

    @Transactional(readOnly = true)
    public List<ProdutoResponse> listar(String tipo, boolean incluirInativos) {
        validarTipoOpcional(tipo);
        if (incluirInativos && !professorAtual()) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Acesso não permitido");
        }
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        UUID alunoId = usuario != null && "ALUNO".equals(usuario.perfil()) ? usuario.id() : null;
        return repository.listar(tipo, incluirInativos, alunoId);
    }

    @Transactional(readOnly = true)
    public ProdutoResponse buscar(UUID id) {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        UUID alunoId = usuario != null && "ALUNO".equals(usuario.perfil()) ? usuario.id() : null;
        ProdutoResponse produto = repository.buscar(id, alunoId)
                .orElseThrow(() -> naoEncontrado());
        if (!produto.ativo() && !professorAtual()) {
            throw naoEncontrado();
        }
        return produto;
    }

    @Transactional
    public ProdutoResponse criar(CriarProdutoRequest request) {
        validarTipo(request.tipo());
        String imagemUrl = normalizarImagem(request.imagemUrl(), null);
        validarImagemDigital(request.tipo(), imagemUrl);
        UUID id = repository.criar(request.nome().strip(),
                stripOuNulo(request.descricao()), request.tipo(),
                request.precoDracmas(), imagemUrl);
        return repository.buscar(id).orElseThrow(() -> erro(HttpStatus.INTERNAL_SERVER_ERROR,
                "ERRO_INTERNO", "Não foi possível carregar o produto criado"));
    }

    @Transactional
    public ProdutoResponse atualizar(UUID id, AtualizarProdutoRequest request) {
        ProdutoResponse atual = repository.buscar(id).orElseThrow(() -> naoEncontrado());
        String imagemUrl = normalizarImagem(
                request.imagemUrl(), repository.manifestoSlugUiKit(id).orElse(null));
        validarImagemDigital(atual.tipo(), imagemUrl);
        repository.atualizar(id, request.nome().strip(), stripOuNulo(request.descricao()),
                request.precoDracmas(), imagemUrl, request.ativo());
        if (!Objects.equals(atual.imagemUrl(), imagemUrl)) {
            imagens.liberar(atual.imagemUrl());
        }
        return repository.buscar(id).orElseThrow(() -> erro(HttpStatus.INTERNAL_SERVER_ERROR,
                "ERRO_INTERNO", "Não foi possível carregar o produto atualizado"));
    }

    private void validarTipoOpcional(String tipo) {
        if (tipo != null) {
            validarTipo(tipo);
        }
    }

    private void validarTipo(String tipo) {
        if (tipo == null || !TIPOS.contains(tipo)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O tipo deve ser FISICO ou DIGITAL");
        }
    }

    private void validarImagemDigital(String tipo, String imagemUrl) {
        if ("DIGITAL".equals(tipo) && imagemUrl == null) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Imagem obrigatória para produto digital");
        }
    }

    private String normalizarImagem(String imagemUrl, String manifestoSlug) {
        String url = stripOuNulo(imagemUrl);
        if (url != null && url.length() > 500) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "A imagem excede o limite de 500 caracteres");
        }
        if (manifestoSlug != null
                && ("/themes/" + manifestoSlug + "/preview.jpg").equals(url)) {
            return url;
        }
        imagens.validarUrlImagem(url);
        return url;
    }

    private boolean professorAtual() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        return usuario != null && "PROFESSOR".equals(usuario.perfil());
    }

    private String stripOuNulo(String valor) {
        return valor == null ? null : valor.strip();
    }

    private ErroApiException naoEncontrado() {
        return erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Produto não encontrado");
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }
}
