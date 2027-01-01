package br.com.ebd2.loja.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.domain.ProdutoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProdutoJpaRepository extends JpaRepository<ProdutoEntity, UUID> {

    boolean existsByImagemUrl(String imagemUrl);

    @Query(value = """
            select exists (select 1 from tema_ui_kit where produto_id = :produtoId)
            """, nativeQuery = true)
    boolean eTemaUiKit(@Param("produtoId") UUID produtoId);

    @Query(value = """
            select manifesto_slug from tema_ui_kit where produto_id = :produtoId
            """, nativeQuery = true)
    Optional<String> manifestoSlugUiKit(@Param("produtoId") UUID produtoId);

    @Query(value = "select * from produto where id = :id for update", nativeQuery = true)
    java.util.Optional<ProdutoEntity> bloquearPorId(@Param("id") UUID id);

    @Query("""
            select p from ProdutoEntity p
             where (:tipo is null or p.tipo = :tipo)
               and (:incluirInativos = true or p.ativo = true)
             order by lower(p.nome), p.id
            """)
    java.util.List<ProdutoEntity> listar(
            @Param("tipo") String tipo, @Param("incluirInativos") boolean incluirInativos);
}
