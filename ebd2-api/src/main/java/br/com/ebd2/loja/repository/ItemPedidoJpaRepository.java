package br.com.ebd2.loja.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.loja.domain.ItemPedidoEntity;
import br.com.ebd2.loja.domain.ItemPedidoId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ItemPedidoJpaRepository extends JpaRepository<ItemPedidoEntity, ItemPedidoId> {

    @Query("""
            select i.id.pedidoId as pedidoId, i.id.produtoId as produtoId,
                   p.nome as produtoNome, p.tipo as produtoTipo,
                   i.quantidade as quantidade, i.precoUnitario as precoUnitario,
                   u.nomeUsuario as nomeUsuario
              from ItemPedidoEntity i, ProdutoEntity p, PedidoEntity pedido, UsuarioEntity u
             where i.id.produtoId = p.id and i.id.pedidoId = :pedidoId
               and pedido.id = i.id.pedidoId and u.id = pedido.usuarioId
             order by p.nome, p.id
            """)
    List<PedidoLinhaProjection> buscarLinhas(
            @Param("pedidoId") UUID pedidoId);

    @Query("""
            select i.id.pedidoId as pedidoId, i.id.produtoId as produtoId,
                   p.nome as produtoNome, p.tipo as produtoTipo,
                   i.quantidade as quantidade, i.precoUnitario as precoUnitario,
                   u.nomeUsuario as nomeUsuario
              from ItemPedidoEntity i, ProdutoEntity p, PedidoEntity pedido, UsuarioEntity u
             where i.id.produtoId = p.id and i.id.pedidoId in :pedidoIds
               and pedido.id = i.id.pedidoId and u.id = pedido.usuarioId
             order by p.nome, p.id
            """)
    List<PedidoLinhaProjection> buscarLinhas(
            @Param("pedidoIds") Collection<UUID> pedidoIds);

    @Query("""
            select count(i) > 0 from ItemPedidoEntity i, ProdutoEntity p
             where i.id.pedidoId = :pedidoId and i.id.produtoId = p.id and p.tipo = 'DIGITAL'
            """)
    boolean possuiProdutoDigitalNoPedido(@Param("pedidoId") UUID pedidoId);

    @Query("""
            select count(i) > 0 from ItemPedidoEntity i
             where i.id.pedidoId in (
                    select p.id from PedidoEntity p where p.usuarioId = :alunoId
             ) and i.id.produtoId = :produtoId
            """)
    boolean alunoPossuiProduto(@Param("alunoId") UUID alunoId, @Param("produtoId") UUID produtoId);
}
