package br.com.ebd2.loja.repository;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.domain.ItemPedidoEntity;
import br.com.ebd2.loja.domain.ItemPedidoId;
import br.com.ebd2.loja.domain.LancamentoDracmaLojaEntity;
import br.com.ebd2.loja.domain.PedidoEntity;
import br.com.ebd2.loja.dto.ConsolidadoPedidosResponse;
import br.com.ebd2.loja.dto.PedidoResponse;
import br.com.ebd2.usuario.domain.UsuarioEntity;
import br.com.ebd2.usuario.repository.UsuarioJpaRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class PedidoRepository {

    private final LojaUsuarioJpaRepository usuarios;
    private final UsuarioJpaRepository usuarioUpdates;
    private final ProdutoJpaRepository produtos;
    private final PedidoJpaRepository pedidos;
    private final ItemPedidoJpaRepository itens;
    private final PeriodoLojaJpaRepository periodos;
    private final LancamentoDracmaLojaJpaRepository lancamentos;

    @PersistenceContext
    private EntityManager entityManager;

    public PedidoRepository(LojaUsuarioJpaRepository usuarios, UsuarioJpaRepository usuarioUpdates,
            ProdutoJpaRepository produtos, PedidoJpaRepository pedidos,
            ItemPedidoJpaRepository itens, PeriodoLojaJpaRepository periodos,
            LancamentoDracmaLojaJpaRepository lancamentos) {
        this.usuarios = usuarios;
        this.usuarioUpdates = usuarioUpdates;
        this.produtos = produtos;
        this.pedidos = pedidos;
        this.itens = itens;
        this.periodos = periodos;
        this.lancamentos = lancamentos;
    }

    @Transactional
    public Optional<AlunoPedido> bloquearAluno(UUID alunoId) {
        return usuarios.bloquearAluno(alunoId).map(aluno -> new AlunoPedido(
                aluno.getId(), aluno.getNomeUsuario(), aluno.getSaldoDracmas()));
    }

    @Transactional
    public Optional<ProdutoCompra> bloquearProduto(UUID produtoId) {
        return produtos.bloquearPorId(produtoId).map(produto -> new ProdutoCompra(
                produto.getId(), produto.getNome(), produto.getTipo(),
                produto.getPreco(), produto.isAtivo()));
    }

    public boolean possuiProdutoDigital(UUID alunoId, UUID produtoId) {
        return itens.alunoPossuiProduto(alunoId, produtoId);
    }

    public boolean eTemaUiKit(UUID produtoId) {
        return produtos.eTemaUiKit(produtoId);
    }

    public Optional<PeriodoCompra> bloquearPeriodo(LocalDate hoje) {
        return periodos.bloquearPeriodo(hoje).map(periodo ->
                new PeriodoCompra(periodo.getId(), periodo.getEncerradoEm() != null));
    }

    public void criarPedido(UUID id, UUID alunoId, String status, OffsetDateTime criadoEm) {
        pedidos.save(new PedidoEntity(id, alunoId, status, criadoEm.toInstant()));
    }

    public void criarItem(UUID pedidoId, ProdutoCompra produto, int quantidade) {
        itens.save(new ItemPedidoEntity(
                new ItemPedidoId(pedidoId, produto.id()), quantidade, produto.preco()));
    }

    @Transactional
    public int totalPedido(UUID pedidoId) {
        pedidos.flush();
        PedidoEntity pedido = pedidos.findById(pedidoId)
                .orElseThrow(() -> new IllegalStateException("Pedido criado sem total calculado"));
        entityManager.refresh(pedido);
        return pedido.getTotal();
    }

    public void criarDebito(UUID id, UUID pedidoId, UUID alunoId, UUID trimestreId,
            int total, OffsetDateTime criadoEm) {
        lancamentos.save(new LancamentoDracmaLojaEntity(
                id, "COMPRA", -total, pedidoId, alunoId, trimestreId, criadoEm.toInstant()));
    }

    public void aplicarBackground(UUID alunoId, UUID produtoId) {
        usuarioUpdates.atualizarBackground(alunoId, produtoId);
    }

    public int saldo(UUID alunoId) {
        return usuarios.buscarSaldo(alunoId)
                .orElseThrow(() -> new IllegalStateException("Aluno não encontrado após a compra"));
    }

    public Optional<PedidoResponse> buscarResposta(UUID pedidoId) {
        return pedidos.findById(pedidoId).map(pedido -> mapearPedido(pedido, itens.buscarLinhas(pedidoId)));
    }

    @Transactional
    public Optional<PedidoBloqueado> bloquearPedido(UUID pedidoId) {
        return pedidos.bloquearPedido(pedidoId).map(pedido -> new PedidoBloqueado(
                pedido.getId(), pedido.getStatus(), pedido.getTotal(), pedido.getUsuarioId(),
                itens.possuiProdutoDigitalNoPedido(pedidoId)));
    }

    public void cancelar(UUID pedidoId, String canceladoPor) {
        pedidos.cancelar(pedidoId, canceladoPor);
    }

    public void marcarComprado(UUID pedidoId) {
        pedidos.marcarComprado(pedidoId);
    }

    public void marcarEntregue(UUID pedidoId) {
        pedidos.marcarEntregue(pedidoId);
    }

    public Optional<UUID> buscarTrimestrePedido(UUID pedidoId) {
        return lancamentos.findFirstByPedidoIdAndOrigem(pedidoId, "COMPRA")
                .map(LancamentoDracmaLojaEntity::getTrimestreId);
    }

    public void criarEstorno(UUID id, UUID pedidoId, UUID alunoId,
            UUID trimestreId, int total, OffsetDateTime criadoEm) {
        lancamentos.save(new LancamentoDracmaLojaEntity(
                id, "ESTORNO", total, pedidoId, alunoId, trimestreId, criadoEm.toInstant()));
    }

    public long contarPedidos(UUID donoId, List<String> statuses, String tipo, UUID alunoId) {
        return pedidos.contar(donoId, alunoId, !statuses.isEmpty(), statusesOrPlaceholder(statuses), tipo);
    }

    public List<PedidoResponse> listarPedidos(UUID donoId, List<String> statuses, String tipo,
            UUID alunoId, int tamanho, long deslocamento) {
        int pagina = Math.toIntExact(deslocamento / tamanho);
        Page<UUID> paginaIds = pedidos.selecionarIds(donoId, alunoId, !statuses.isEmpty(),
                statusesOrPlaceholder(statuses), tipo, PageRequest.of(pagina, tamanho));
        List<UUID> ids = paginaIds.getContent();
        if (ids.isEmpty()) {
            return List.of();
        }

        Map<UUID, PedidoEntity> pedidosPorId = new LinkedHashMap<>();
        pedidos.findAllById(ids).forEach(pedido -> pedidosPorId.put(pedido.getId(), pedido));
        Map<UUID, List<PedidoLinhaProjection>> linhasPorPedido = new LinkedHashMap<>();
        itens.buscarLinhas(ids).forEach(linha ->
                linhasPorPedido.computeIfAbsent(linha.getPedidoId(), ignored -> new ArrayList<>()).add(linha));

        return ids.stream()
                .map(id -> mapearPedido(pedidosPorId.get(id),
                        linhasPorPedido.getOrDefault(id, List.of())))
                .filter(java.util.Objects::nonNull)
                .toList();
    }

    public ConsolidadoPedidosResponse consolidado(List<String> statuses) {
        Map<UUID, ConsolidadoPedidosResponse.PorAluno> porAluno = new LinkedHashMap<>();
        for (PedidoJpaRepository.ConsolidadoAlunoProjection row
                : pedidos.consolidarPorAluno(statuses)) {
            ConsolidadoPedidosResponse.PorAluno aluno = porAluno.computeIfAbsent(row.getAlunoId(),
                    ignored -> new ConsolidadoPedidosResponse.PorAluno(
                            new PedidoResponse.AlunoResponse(row.getAlunoId(), row.getNomeUsuario()),
                            new ArrayList<>()));
            @SuppressWarnings("unchecked")
            List<ConsolidadoPedidosResponse.ItemConsolidado> itensAluno =
                    (List<ConsolidadoPedidosResponse.ItemConsolidado>) aluno.itens();
            itensAluno.add(new ConsolidadoPedidosResponse.ItemConsolidado(
                    row.getProdutoNome(), (int) row.getQuantidade()));
        }

        List<ConsolidadoPedidosResponse.PorProduto> porProduto =
                pedidos.consolidarPorProduto(statuses).stream()
                        .map(row -> new ConsolidadoPedidosResponse.PorProduto(
                                row.getProdutoId(), row.getProdutoNome(), (int) row.getQuantidade()))
                        .toList();
        return new ConsolidadoPedidosResponse(new ArrayList<>(porAluno.values()), porProduto);
    }

    public Optional<UUID> buscarProfessorId() {
        return usuarios.findFirstByPerfil("PROFESSOR").map(UsuarioEntity::getId);
    }

    private List<String> statusesOrPlaceholder(List<String> statuses) {
        return statuses.isEmpty() ? List.of("") : statuses;
    }

    private PedidoResponse mapearPedido(PedidoEntity pedido, List<PedidoLinhaProjection> linhas) {
        if (pedido == null || linhas.isEmpty()) {
            return null;
        }
        PedidoLinhaProjection primeira = linhas.getFirst();
        List<PedidoResponse.ItemResponse> itensResponse = linhas.stream()
                .map(linha -> new PedidoResponse.ItemResponse(
                        new PedidoResponse.ProdutoResponse(
                                linha.getProdutoId(), linha.getProdutoNome(), linha.getProdutoTipo()),
                        linha.getQuantidade(), linha.getPrecoUnitario()))
                .toList();

        List<PedidoResponse.HistoricoResponse> historico = new ArrayList<>();
        String statusInicial = "DIGITAL".equals(primeira.getProdutoTipo()) ? "CONCLUIDO" : "FEITO";
        historico.add(new PedidoResponse.HistoricoResponse(statusInicial, pedido.getCreatedAt()));
        if (pedido.getCompradoEm() != null) {
            historico.add(new PedidoResponse.HistoricoResponse("COMPRADO", pedido.getCompradoEm()));
        }
        if (pedido.getEntregueEm() != null) {
            historico.add(new PedidoResponse.HistoricoResponse("ENTREGUE", pedido.getEntregueEm()));
        }
        if (pedido.getCanceladoEm() != null) {
            historico.add(new PedidoResponse.HistoricoResponse("CANCELADO", pedido.getCanceladoEm()));
        }

        return new PedidoResponse(
                pedido.getId(), primeira.getProdutoTipo(), pedido.getStatus(), pedido.getTotal(),
                itensResponse, historico,
                new PedidoResponse.AlunoResponse(pedido.getUsuarioId(), primeira.getNomeUsuario()),
                pedido.getCreatedAt());
    }

    public record AlunoPedido(UUID id, String nomeUsuario, int saldo) {
    }

    public record ProdutoCompra(UUID id, String nome, String tipo, Integer preco,
            boolean ativo) {
    }

    public record PeriodoCompra(UUID id, boolean encerrado) {
    }

    public record PedidoBloqueado(UUID id, String status, int total,
            UUID alunoId, boolean digital) {
    }
}
