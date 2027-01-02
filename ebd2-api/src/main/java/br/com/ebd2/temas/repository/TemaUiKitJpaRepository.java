package br.com.ebd2.temas.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.temas.domain.TemaUiKitEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TemaUiKitJpaRepository extends JpaRepository<TemaUiKitEntity, UUID> {

    @Query(value = """
            select p.id as id, p.nome as nome, p.descricao as descricao,
                   p.preco as "precoDracmas", p.ativo as publicado,
                   p.imagem_url as "imagemPreviewUrl", t.manifesto_slug as chave,
                   t.manifesto_url as "manifestoUrl",
                   t.versao as versao, t.created_at as "createdAt",
                   t.updated_at as "updatedAt"
              from tema_ui_kit t
              join produto p on p.id = t.produto_id
             where p.ativo and p.preco is not null
             order by lower(p.nome), p.id
            """, nativeQuery = true)
    List<TemaProjection> listarPublicados();

    @Query(value = """
            select p.id as id, p.nome as nome, p.descricao as descricao,
                   p.preco as "precoDracmas", p.ativo as publicado,
                   p.imagem_url as "imagemPreviewUrl", t.manifesto_slug as chave,
                   t.manifesto_url as "manifestoUrl",
                   t.versao as versao, t.created_at as "createdAt",
                   t.updated_at as "updatedAt"
              from tema_ui_kit t
              join produto p on p.id = t.produto_id
             order by lower(p.nome), p.id
            """, nativeQuery = true)
    List<TemaProjection> listarTodos();

    @Query(value = """
            select p.id as id, p.nome as nome, p.descricao as descricao,
                   p.preco as "precoDracmas", p.ativo as publicado,
                   p.imagem_url as "imagemPreviewUrl", t.manifesto_slug as chave,
                   t.manifesto_url as "manifestoUrl",
                   t.versao as versao, t.created_at as "createdAt",
                   t.updated_at as "updatedAt"
              from tema_ui_kit t
              join produto p on p.id = t.produto_id
             where p.id = :id
               and (:incluirIndisponivel = true or (p.ativo and p.preco is not null))
            """, nativeQuery = true)
    Optional<TemaProjection> buscar(@Param("id") UUID id,
            @Param("incluirIndisponivel") boolean incluirIndisponivel);

    @Query(value = """
            select t.manifesto_json
              from tema_ui_kit t
              join produto p on p.id = t.produto_id
             where p.id = :id
               and (:incluirIndisponivel = true or (p.ativo and p.preco is not null))
            """, nativeQuery = true)
    Optional<String> buscarManifestoJson(@Param("id") UUID id,
            @Param("incluirIndisponivel") boolean incluirIndisponivel);

    @Query(value = """
            select p.id as id, p.nome as nome, p.descricao as descricao,
                   p.preco as "precoDracmas", p.ativo as publicado,
                   p.imagem_url as "imagemPreviewUrl", t.manifesto_slug as chave,
                   t.manifesto_url as "manifestoUrl",
                   t.versao as versao, t.created_at as "createdAt",
                   t.updated_at as "updatedAt",
                   inv.adquirido_em as "adquiridoEm",
                   (ativo.aluno_id is not null) as ativo
              from tema_ui_kit_inventario inv
              join tema_ui_kit t on t.produto_id = inv.tema_id
              join produto p on p.id = t.produto_id
              left join tema_ui_kit_ativo ativo
                on ativo.aluno_id = inv.aluno_id and ativo.tema_id = inv.tema_id
             where inv.aluno_id = :alunoId
             order by inv.adquirido_em desc, lower(p.nome)
            """, nativeQuery = true)
    List<TemaInventarioProjection> listarInventario(@Param("alunoId") UUID alunoId);

    @Query(value = """
            select p.id as id, p.nome as nome, p.descricao as descricao,
                   p.preco as "precoDracmas", p.ativo as publicado,
                   p.imagem_url as "imagemPreviewUrl", t.manifesto_slug as chave,
                   t.manifesto_url as "manifestoUrl",
                   t.versao as versao, t.created_at as "createdAt",
                   t.updated_at as "updatedAt",
                   ativo.ativado_em as "ativadoEm"
              from tema_ui_kit_ativo ativo
              join tema_ui_kit t on t.produto_id = ativo.tema_id
              join produto p on p.id = t.produto_id
             where ativo.aluno_id = :alunoId
            """, nativeQuery = true)
    Optional<TemaAtivoProjection> buscarAtivo(@Param("alunoId") UUID alunoId);

    @Query(value = "select * from tema_ui_kit where produto_id = :id for update", nativeQuery = true)
    Optional<TemaUiKitEntity> bloquearPorId(@Param("id") UUID id);

    boolean existsByManifestoSlug(String manifestoSlug);

    boolean existsByManifestoSlugAndIdNot(String manifestoSlug, UUID id);

    @Modifying
    @Query(value = """
            insert into tema_ui_kit_ativo (aluno_id, tema_id)
            values (:alunoId, :temaId)
            on conflict (aluno_id) do update
                set tema_id = excluded.tema_id, ativado_em = now()
            """, nativeQuery = true)
    int ativar(@Param("alunoId") UUID alunoId, @Param("temaId") UUID temaId);

    @Modifying
    @Query(value = "delete from tema_ui_kit_ativo where aluno_id = :alunoId", nativeQuery = true)
    int desativar(@Param("alunoId") UUID alunoId);

    interface TemaProjection {
        UUID getId();
        String getNome();
        String getDescricao();
        Integer getPrecoDracmas();
        boolean getPublicado();
        String getImagemPreviewUrl();
        String getChave();
        String getManifestoUrl();
        int getVersao();
        java.time.Instant getCreatedAt();
        java.time.Instant getUpdatedAt();
    }

    interface TemaInventarioProjection extends TemaProjection {
        java.time.Instant getAdquiridoEm();
        boolean getAtivo();
    }

    interface TemaAtivoProjection extends TemaProjection {
        java.time.Instant getAtivadoEm();
    }
}
