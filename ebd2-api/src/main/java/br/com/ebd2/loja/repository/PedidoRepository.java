package br.com.ebd2.loja.repository;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.dto.PedidoResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PedidoRepository {

    private final JdbcTemplate jdbc;

    public PedidoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<AlunoPedido> bloquearAluno(UUID alunoId) {
        return jdbc.query("""
                select id, nome_usuario, saldo_dracmas
                  from usuario
                 where id = ? and perfil = 'ALUNO' and ativo
                 for update
                """, rs -> rs.next()
                ? Optional.of(new AlunoPedido(
                        rs.getObject("id", UUID.class),
                        rs.getString("nome_usuario"),
                        rs.getInt("saldo_dracmas")))
                : Optional.empty(), alunoId);
    }

    public Optional<ProdutoCompra> bloquearProduto(UUID produtoId) {
        return jdbc.query("""
                select id, nome, tipo, preco, ativo
                  from produto
                 where id = ?
                 for update
                """, rs -> rs.next()
                ? Optional.of(new ProdutoCompra(
                        rs.getObject("id", UUID.class),
                        rs.getString("nome"),
                        rs.getString("tipo"),
                        rs.getObject("preco", Integer.class),
                        rs.getBoolean("ativo")))
                : Optional.empty(), produtoId);
    }

    public boolean possuiProdutoDigital(UUID alunoId, UUID produtoId) {
        Boolean possui = jdbc.queryForObject("""
                select exists (
                    select 1
                      from pedido p
                      join item_pedido i on i.pedido_id = p.id
                     where p.usuario_id = ? and i.produto_id = ?
                )
                """, Boolean.class, alunoId, produtoId);
        return Boolean.TRUE.equals(possui);
    }

    public Optional<PeriodoCompra> bloquearPeriodo(LocalDate hoje) {
        return jdbc.query("""
                select id, encerrado_em
                  from periodo
                 where tipo = 'TRIMESTRE' and ? between data_inicio and data_fim
                 for share
                """, rs -> rs.next()
                ? Optional.of(new PeriodoCompra(
                        rs.getObject("id", UUID.class),
                        rs.getTimestamp("encerrado_em") != null))
                : Optional.empty(), hoje);
    }

    public void criarPedido(UUID id, UUID alunoId, String status, OffsetDateTime criadoEm) {
        jdbc.update("""
                insert into pedido (id, usuario_id, status, created_at)
                values (?, ?, ?, ?)
                """, id, alunoId, status, criadoEm);
    }

    public void criarItem(UUID pedidoId, ProdutoCompra produto, int quantidade) {
        jdbc.update("""
                insert into item_pedido (pedido_id, produto_id, quantidade, preco_unitario)
                values (?, ?, ?, ?)
                """, pedidoId, produto.id(), quantidade, produto.preco());
    }

    public int totalPedido(UUID pedidoId) {
        Integer total = jdbc.queryForObject(
                "select total_do_pedido from pedido where id = ?", Integer.class, pedidoId);
        if (total == null) {
            throw new IllegalStateException("Pedido criado sem total calculado");
        }
        return total;
    }

    public void criarDebito(UUID id, UUID pedidoId, UUID alunoId, UUID trimestreId,
            int total, OffsetDateTime criadoEm) {
        jdbc.update("""
                insert into lancamento_dracma
                    (id, origem, valor, conta_pontos, pedido_id, aluno_id, trimestre_id, created_at)
                values (?, 'COMPRA', ?, false, ?, ?, ?, ?)
                """, id, -total, pedidoId, alunoId, trimestreId, criadoEm);
    }

    public void aplicarBackground(UUID alunoId, UUID produtoId) {
        jdbc.update("""
                update usuario
                   set background_produto_id = ?
                 where id = ?
                """, produtoId, alunoId);
    }

    public int saldo(UUID alunoId) {
        Integer saldo = jdbc.queryForObject(
                "select saldo_dracmas from usuario where id = ?", Integer.class, alunoId);
        if (saldo == null) {
            throw new IllegalStateException("Aluno não encontrado após a compra");
        }
        return saldo;
    }

    public Optional<PedidoResponse> buscarResposta(UUID pedidoId) {
        List<PedidoDbRow> rows = jdbc.query("""
                select p.id as pedido_id, p.status, p.total_do_pedido, p.created_at,
                       u.id as aluno_id, u.nome_usuario, pr.id as produto_id, pr.nome as produto_nome,
                       pr.tipo as produto_tipo, i.quantidade, i.preco_unitario
                  from pedido p
                  join usuario u on u.id = p.usuario_id
                  join item_pedido i on i.pedido_id = p.id
                  join produto pr on pr.id = i.produto_id
                 where p.id = ?
                 order by pr.id
                """, (rs, rowNum) -> new PedidoDbRow(
                rs.getObject("pedido_id", UUID.class),
                rs.getString("status"),
                rs.getInt("total_do_pedido"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getObject("produto_id", UUID.class),
                rs.getString("produto_nome"),
                rs.getString("produto_tipo"),
                rs.getInt("quantidade"),
                rs.getInt("preco_unitario")), pedidoId);
        if (rows.isEmpty()) {
            return Optional.empty();
        }

        PedidoDbRow primeiro = rows.getFirst();
        List<PedidoResponse.ItemResponse> itens = new ArrayList<>();
        for (PedidoDbRow row : rows) {
            itens.add(new PedidoResponse.ItemResponse(
                    new PedidoResponse.ProdutoResponse(row.produtoId(), row.produtoNome(), row.produtoTipo()),
                    row.quantidade(),
                    row.precoUnitario()));
        }
        return Optional.of(new PedidoResponse(
                primeiro.pedidoId(),
                primeiro.produtoTipo(),
                primeiro.status(),
                primeiro.total(),
                itens,
                List.of(new PedidoResponse.HistoricoResponse(primeiro.status(), primeiro.createdAt())),
                new PedidoResponse.AlunoResponse(primeiro.alunoId(), primeiro.nomeUsuario()),
                primeiro.createdAt()));
    }

    public Optional<UUID> buscarProfessorId() {
        return jdbc.query("""
                select id from usuario where perfil = 'PROFESSOR'
                """, rs -> rs.next() ? Optional.of(rs.getObject("id", UUID.class)) : Optional.empty());
    }

    public record AlunoPedido(UUID id, String nomeUsuario, int saldo) {
    }

    public record ProdutoCompra(UUID id, String nome, String tipo, Integer preco, boolean ativo) {
    }

    public record PeriodoCompra(UUID id, boolean encerrado) {
    }

    private record PedidoDbRow(
            UUID pedidoId,
            String status,
            int total,
            java.time.Instant createdAt,
            UUID alunoId,
            String nomeUsuario,
            UUID produtoId,
            String produtoNome,
            String produtoTipo,
            int quantidade,
            int precoUnitario) {
    }
}
