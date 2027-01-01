package br.com.ebd2.loja.repository;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.dto.ConsolidadoPedidosResponse;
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
        List<PedidoDbRow> rows = buscarLinhas(List.of("p.id = ?"), List.of(pedidoId),
                "pr.nome, pr.id");
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(montarPedido(rows));
    }

    public Optional<PedidoBloqueado> bloquearPedido(UUID pedidoId) {
        return jdbc.query("""
                select p.id, p.status, p.total_do_pedido, p.usuario_id,
                       exists (
                           select 1
                             from item_pedido i
                             join produto pr on pr.id = i.produto_id
                            where i.pedido_id = p.id and pr.tipo = 'DIGITAL'
                       ) as digital
                  from pedido p
                 where p.id = ?
                 for update of p
                """, rs -> rs.next()
                ? Optional.of(new PedidoBloqueado(
                        rs.getObject("id", UUID.class),
                        rs.getString("status"),
                        rs.getInt("total_do_pedido"),
                        rs.getObject("usuario_id", UUID.class),
                        rs.getBoolean("digital")))
                : Optional.empty(), pedidoId);
    }

    public void cancelar(UUID pedidoId, String canceladoPor) {
        jdbc.update("""
                update pedido
                   set status = 'CANCELADO',
                       cancelado_por = ?,
                       cancelado_em = now()
                 where id = ? and status = 'FEITO'
                """, canceladoPor, pedidoId);
    }

    public void marcarComprado(UUID pedidoId) {
        jdbc.update("""
                update pedido
                   set status = 'COMPRADO'
                 where id = ? and status = 'FEITO'
                """, pedidoId);
    }

    public void marcarEntregue(UUID pedidoId) {
        jdbc.update("""
                update pedido
                   set status = 'ENTREGUE'
                 where id = ? and status = 'COMPRADO'
                """, pedidoId);
    }

    public Optional<UUID> buscarTrimestrePedido(UUID pedidoId) {
        return jdbc.query("""
                select trimestre_id
                  from lancamento_dracma
                 where pedido_id = ? and origem = 'COMPRA'
                """, rs -> rs.next()
                ? Optional.of(rs.getObject("trimestre_id", UUID.class))
                : Optional.empty(), pedidoId);
    }

    public void criarEstorno(UUID id, UUID pedidoId, UUID alunoId,
            UUID trimestreId, int total, OffsetDateTime criadoEm) {
        jdbc.update("""
                insert into lancamento_dracma
                    (id, origem, valor, conta_pontos, pedido_id, aluno_id, trimestre_id, created_at)
                values (?, 'ESTORNO', ?, false, ?, ?, ?, ?)
                """, id, total, pedidoId, alunoId, trimestreId, criadoEm);
    }

    public long contarPedidos(UUID donoId, List<String> statuses, String tipo, UUID alunoId) {
        List<String> where = new ArrayList<>();
        List<Object> params = new ArrayList<>();
        if (donoId != null) {
            where.add("p.usuario_id = ?");
            params.add(donoId);
        }
        if (alunoId != null) {
            where.add("p.usuario_id = ?");
            params.add(alunoId);
        }
        if (!statuses.isEmpty()) {
            where.add("p.status in (" + placeholders(statuses.size()) + ")");
            params.addAll(statuses);
        }
        if (tipo != null) {
            where.add("""
                    exists (select 1 from item_pedido ti
                             join produto tp on tp.id = ti.produto_id
                             where ti.pedido_id = p.id and tp.tipo = ?)
                    """);
            params.add(tipo);
        }
        String sql = "select count(*) from pedido p";
        if (!where.isEmpty()) {
            sql += " where " + String.join(" and ", where);
        }
        Long total = jdbc.queryForObject(sql, Long.class, params.toArray());
        return total == null ? 0 : total;
    }

    public List<PedidoResponse> listarPedidos(UUID donoId, List<String> statuses, String tipo,
            UUID alunoId, int tamanho, long deslocamento) {
        List<String> where = new ArrayList<>();
        List<Object> params = new ArrayList<>();
        if (donoId != null) {
            where.add("p.usuario_id = ?");
            params.add(donoId);
        }
        if (alunoId != null) {
            where.add("p.usuario_id = ?");
            params.add(alunoId);
        }
        if (!statuses.isEmpty()) {
            where.add("p.status in (" + placeholders(statuses.size()) + ")");
            params.addAll(statuses);
        }
        if (tipo != null) {
            where.add("""
                    exists (select 1 from item_pedido ti
                             join produto tp on tp.id = ti.produto_id
                             where ti.pedido_id = p.id and tp.tipo = ?)
                    """);
            params.add(tipo);
        }
        params.add(tamanho);
        params.add(deslocamento);
        List<PedidoDbRow> rows = buscarLinhas(where, params.subList(0, params.size() - 2),
                "p.created_at desc, pr.nome, pr.id", tamanho, deslocamento);
        return agruparPedidos(rows);
    }

    public ConsolidadoPedidosResponse consolidado(List<String> statuses) {
        List<Object> params = new ArrayList<>(statuses);
        String in = placeholders(statuses.size());

        List<ConsolidadoPedidosResponse.PorAluno> porAluno =
                new ArrayList<>();
        Map<UUID, ConsolidadoPedidosResponse.PorAluno> alunos = new LinkedHashMap<>();
        jdbc.query("""
                select u.id as aluno_id, u.nome_usuario, pr.id as produto_id,
                       pr.nome as produto_nome, sum(i.quantidade) as quantidade
                  from pedido p
                  join usuario u on u.id = p.usuario_id
                  join item_pedido i on i.pedido_id = p.id
                  join produto pr on pr.id = i.produto_id
                 where p.status in (""" + in + ") and pr.tipo = 'FISICO'\n" +
                """
                 group by u.id, u.nome_usuario, pr.id, pr.nome
                 order by u.nome_usuario, pr.nome
                """,
                rs -> {
                    UUID alunoId = rs.getObject("aluno_id", UUID.class);
                    ConsolidadoPedidosResponse.PorAluno atual = alunos.get(alunoId);
                    if (atual == null) {
                        atual = new ConsolidadoPedidosResponse.PorAluno(
                                new PedidoResponse.AlunoResponse(
                                        alunoId, rs.getString("nome_usuario")),
                                new ArrayList<>());
                        alunos.put(alunoId, atual);
                    }
                    @SuppressWarnings("unchecked")
                    List<ConsolidadoPedidosResponse.ItemConsolidado> itens =
                            (List<ConsolidadoPedidosResponse.ItemConsolidado>) atual.itens();
                    itens.add(new ConsolidadoPedidosResponse.ItemConsolidado(
                            rs.getString("produto_nome"), rs.getInt("quantidade")));
                }, params.toArray());
        porAluno.addAll(alunos.values());

        List<ConsolidadoPedidosResponse.PorProduto> porProduto = jdbc.query("""
                select pr.id as produto_id, pr.nome as produto_nome,
                       sum(i.quantidade) as quantidade
                  from pedido p
                  join item_pedido i on i.pedido_id = p.id
                  join produto pr on pr.id = i.produto_id
                 where p.status in (""" + in + ") and pr.tipo = 'FISICO'\n" +
                """
                 group by pr.id, pr.nome
                 order by pr.nome
                """,
                (rs, rowNum) -> new ConsolidadoPedidosResponse.PorProduto(
                        rs.getObject("produto_id", UUID.class),
                        rs.getString("produto_nome"),
                        rs.getInt("quantidade")),
                params.toArray());

        return new ConsolidadoPedidosResponse(porAluno, porProduto);
    }

    private List<PedidoDbRow> buscarLinhas(List<String> where, List<Object> params,
            String order) {
        return buscarLinhas(where, params, order, null, null);
    }

    private List<PedidoDbRow> buscarLinhas(List<String> where, List<Object> params,
            String order, Integer tamanho, Long deslocamento) {
        String select = """
                select p.id as pedido_id, p.status, p.total_do_pedido, p.created_at,
                       p.comprado_em, p.entregue_em, p.cancelado_em,
                       u.id as aluno_id, u.nome_usuario, pr.id as produto_id,
                       pr.nome as produto_nome, pr.tipo as produto_tipo,
                       i.quantidade, i.preco_unitario
                  from pedido p
                  join usuario u on u.id = p.usuario_id
                  join item_pedido i on i.pedido_id = p.id
                  join produto pr on pr.id = i.produto_id
                """;
        String sql;
        if (tamanho != null) {
            List<String> innerWhere = where.stream()
                    .map(condicao -> condicao.replace("p.", "pp."))
                    .toList();
            String inner = "select pp.id from pedido pp";
            if (!innerWhere.isEmpty()) {
                inner += " where " + String.join(" and ", innerWhere);
            }
            inner += " order by pp.created_at desc";
            inner += " limit ? offset ?";

            sql = "with pedidos_paginados as (" + inner + ") " + select
                    + " where p.id in (select id from pedidos_paginados)";
        } else {
            sql = select;
            if (!where.isEmpty()) {
                sql += " where " + String.join(" and ", where);
            }
        }
        sql += " order by " + order;
        List<Object> finalParams = new ArrayList<>(params);
        if (tamanho != null) {
            finalParams.add(tamanho);
            finalParams.add(deslocamento);
        }
        return jdbc.query(sql, (rs, rowNum) -> new PedidoDbRow(
                rs.getObject("pedido_id", UUID.class),
                rs.getString("status"),
                rs.getInt("total_do_pedido"),
                rs.getTimestamp("created_at").toInstant(),
                instante(rs, "comprado_em"),
                instante(rs, "entregue_em"),
                instante(rs, "cancelado_em"),
                rs.getObject("aluno_id", UUID.class),
                rs.getString("nome_usuario"),
                rs.getObject("produto_id", UUID.class),
                rs.getString("produto_nome"),
                rs.getString("produto_tipo"),
                rs.getInt("quantidade"),
                rs.getInt("preco_unitario")), finalParams.toArray());
    }

    private java.time.Instant instante(java.sql.ResultSet rs, String coluna) throws java.sql.SQLException {
        java.sql.Timestamp valor = rs.getTimestamp(coluna);
        return valor == null ? null : valor.toInstant();
    }

    private List<PedidoResponse> agruparPedidos(List<PedidoDbRow> rows) {
        Map<UUID, List<PedidoDbRow>> porPedido = new LinkedHashMap<>();
        for (PedidoDbRow row : rows) {
            porPedido.computeIfAbsent(row.pedidoId(), id -> new ArrayList<>()).add(row);
        }
        List<PedidoResponse> respostas = new ArrayList<>();
        for (List<PedidoDbRow> pedidoRows : porPedido.values()) {
            respostas.add(montarPedido(pedidoRows));
        }
        return respostas;
    }

    private PedidoResponse montarPedido(List<PedidoDbRow> rows) {
        PedidoDbRow primeiro = rows.getFirst();
        List<PedidoResponse.ItemResponse> itens = rows.stream()
                .map(row -> new PedidoResponse.ItemResponse(
                        new PedidoResponse.ProdutoResponse(
                                row.produtoId(), row.produtoNome(), row.produtoTipo()),
                        row.quantidade(),
                        row.precoUnitario()))
                .toList();

        String statusInicial = "DIGITAL".equals(primeiro.produtoTipo())
                ? "CONCLUIDO" : "FEITO";
        List<PedidoResponse.HistoricoResponse> historico = new ArrayList<>();
        historico.add(new PedidoResponse.HistoricoResponse(statusInicial, primeiro.createdAt()));
        if (primeiro.compradoEm() != null) {
            historico.add(new PedidoResponse.HistoricoResponse("COMPRADO", primeiro.compradoEm()));
        }
        if (primeiro.entregueEm() != null) {
            historico.add(new PedidoResponse.HistoricoResponse("ENTREGUE", primeiro.entregueEm()));
        }
        if (primeiro.canceladoEm() != null) {
            historico.add(new PedidoResponse.HistoricoResponse("CANCELADO", primeiro.canceladoEm()));
        }

        return new PedidoResponse(
                primeiro.pedidoId(),
                primeiro.produtoTipo(),
                primeiro.status(),
                primeiro.total(),
                itens,
                historico,
                new PedidoResponse.AlunoResponse(primeiro.alunoId(), primeiro.nomeUsuario()),
                primeiro.createdAt());
    }

    private String placeholders(int quantidade) {
        return String.join(",", Collections.nCopies(quantidade, "?"));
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

    public record PedidoBloqueado(UUID id, String status, int total,
            UUID alunoId, boolean digital) {
    }

    private record PedidoDbRow(
            UUID pedidoId,
            String status,
            int total,
            java.time.Instant createdAt,
            java.time.Instant compradoEm,
            java.time.Instant entregueEm,
            java.time.Instant canceladoEm,
            UUID alunoId,
            String nomeUsuario,
            UUID produtoId,
            String produtoNome,
            String produtoTipo,
            int quantidade,
            int precoUnitario) {
    }
}
