package br.com.ebd2.loja.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.domain.PedidoEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PedidoJpaRepository extends JpaRepository<PedidoEntity, UUID> {

    @Query(value = "select * from pedido where id = :pedidoId for update", nativeQuery = true)
    Optional<PedidoEntity> bloquearPedido(@Param("pedidoId") UUID pedidoId);

    @Query("""
            select p.id from PedidoEntity p
             where (:donoId is null or p.usuarioId = :donoId)
               and (:alunoId is null or p.usuarioId = :alunoId)
               and (:filtrarStatus = false or p.status in :statuses)
               and (:tipo is null or exists (
                    select i.id.pedidoId from ItemPedidoEntity i, ProdutoEntity pr
                     where i.id.pedidoId = p.id and i.id.produtoId = pr.id and pr.tipo = :tipo
               ))
             order by p.createdAt desc
            """)
    Page<UUID> selecionarIds(
            @Param("donoId") UUID donoId,
            @Param("alunoId") UUID alunoId,
            @Param("filtrarStatus") boolean filtrarStatus,
            @Param("statuses") List<String> statuses,
            @Param("tipo") String tipo,
            Pageable pageable);

    @Query("""
            select count(p) from PedidoEntity p
             where (:donoId is null or p.usuarioId = :donoId)
               and (:alunoId is null or p.usuarioId = :alunoId)
               and (:filtrarStatus = false or p.status in :statuses)
               and (:tipo is null or exists (
                    select i.id.pedidoId from ItemPedidoEntity i, ProdutoEntity pr
                     where i.id.pedidoId = p.id and i.id.produtoId = pr.id and pr.tipo = :tipo
               ))
            """)
    long contar(
            @Param("donoId") UUID donoId,
            @Param("alunoId") UUID alunoId,
            @Param("filtrarStatus") boolean filtrarStatus,
            @Param("statuses") List<String> statuses,
            @Param("tipo") String tipo);

    @Query("""
            select u.id as alunoId, u.nomeUsuario as nomeUsuario,
                   pr.id as produtoId, pr.nome as produtoNome,
                   sum(i.quantidade) as quantidade
              from PedidoEntity p, UsuarioEntity u, ItemPedidoEntity i, ProdutoEntity pr
             where p.usuarioId = u.id and i.id.pedidoId = p.id
               and i.id.produtoId = pr.id and p.status in :statuses and pr.tipo = 'FISICO'
             group by u.id, u.nomeUsuario, pr.id, pr.nome
             order by u.nomeUsuario, pr.nome
            """)
    List<ConsolidadoAlunoProjection> consolidarPorAluno(
            @Param("statuses") List<String> statuses);

    @Query("""
            select pr.id as produtoId, pr.nome as produtoNome,
                   sum(i.quantidade) as quantidade
              from PedidoEntity p, ItemPedidoEntity i, ProdutoEntity pr
             where i.id.pedidoId = p.id and i.id.produtoId = pr.id
               and p.status in :statuses and pr.tipo = 'FISICO'
             group by pr.id, pr.nome
             order by pr.nome
            """)
    List<ConsolidadoProdutoProjection> consolidarPorProduto(
            @Param("statuses") List<String> statuses);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update PedidoEntity p
               set p.status = 'CANCELADO', p.canceladoPor = :canceladoPor,
                   p.canceladoEm = current_timestamp
             where p.id = :pedidoId and p.status = 'FEITO'
            """)
    int cancelar(@Param("pedidoId") UUID pedidoId, @Param("canceladoPor") String canceladoPor);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PedidoEntity p set p.status = 'COMPRADO' where p.id = :pedidoId and p.status = 'FEITO'")
    int marcarComprado(@Param("pedidoId") UUID pedidoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update PedidoEntity p set p.status = 'ENTREGUE' where p.id = :pedidoId and p.status = 'COMPRADO'")
    int marcarEntregue(@Param("pedidoId") UUID pedidoId);

    interface ConsolidadoAlunoProjection {
        UUID getAlunoId();

        String getNomeUsuario();

        UUID getProdutoId();

        String getProdutoNome();

        long getQuantidade();
    }

    interface ConsolidadoProdutoProjection {
        UUID getProdutoId();

        String getProdutoNome();

        long getQuantidade();
    }
}
