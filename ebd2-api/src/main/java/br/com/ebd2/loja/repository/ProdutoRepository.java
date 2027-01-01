package br.com.ebd2.loja.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.domain.ProdutoEntity;
import br.com.ebd2.loja.dto.ProdutoResponse;
import br.com.ebd2.usuario.repository.BackgroundAdquiridoJpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public class ProdutoRepository {

    private final ProdutoJpaRepository produtos;
    private final BackgroundAdquiridoJpaRepository backgrounds;

    public ProdutoRepository(ProdutoJpaRepository produtos,
            BackgroundAdquiridoJpaRepository backgrounds) {
        this.produtos = produtos;
        this.backgrounds = backgrounds;
    }

    public List<ProdutoResponse> listar(String tipo, boolean incluirInativos) {
        return listar(tipo, incluirInativos, null);
    }

    public List<ProdutoResponse> listar(String tipo, boolean incluirInativos, UUID alunoId) {
        return produtos.listar(tipo, incluirInativos).stream()
                .map(produto -> mapear(produto, alunoId))
                .toList();
    }

    public Optional<ProdutoResponse> buscar(UUID id) {
        return buscar(id, null);
    }

    public Optional<ProdutoResponse> buscar(UUID id, UUID alunoId) {
        return produtos.findById(id).map(produto -> mapear(produto, alunoId));
    }

    public Optional<String> manifestoSlugUiKit(UUID produtoId) {
        return produtos.manifestoSlugUiKit(produtoId);
    }

    public UUID criar(String nome, String descricao, String tipo,
            Integer precoDracmas, String imagemUrl) {
        ProdutoEntity produto = produtos.save(new ProdutoEntity(
                UUID.randomUUID(), nome, descricao, tipo, precoDracmas, imagemUrl, true));
        return produto.getId();
    }

    public void atualizar(UUID id, String nome, String descricao,
            Integer precoDracmas, String imagemUrl, boolean ativo) {
        produtos.findById(id).ifPresent(produto -> {
            produto.atualizar(nome, descricao, precoDracmas, imagemUrl, ativo);
            produtos.save(produto);
        });
    }

    private ProdutoResponse mapear(ProdutoEntity produto, UUID alunoId) {
        Integer preco = produto.getPreco();
        String situacaoPreco = preco == null ? "EM_BREVE" : preco == 0 ? "GRATUITO" : "COM_PRECO";
        Boolean jaAdquirido = "DIGITAL".equals(produto.getTipo()) && alunoId != null
                ? backgrounds.existsByAlunoIdAndProdutoId(alunoId, produto.getId())
                : null;
        return new ProdutoResponse(
                produto.getId(), produto.getNome(), produto.getDescricao(), produto.getTipo(),
                preco, situacaoPreco, produto.getImagemUrl(), produto.isAtivo(), jaAdquirido);
    }
}
