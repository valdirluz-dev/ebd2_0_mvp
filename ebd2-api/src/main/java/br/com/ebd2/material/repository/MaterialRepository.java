package br.com.ebd2.material.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.material.CategoriaMaterial;
import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.domain.MaterialEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public class MaterialRepository {

    private final MaterialJpaRepository jpa;

    public MaterialRepository(MaterialJpaRepository jpa) {
        this.jpa = jpa;
    }

    public List<Material> listarAtivos() {
        return jpa.findAllByAtivoTrueOrderByOrdemAscTituloAsc().stream()
                .map(MaterialRepository::mapear)
                .toList();
    }

    public Optional<Material> buscar(UUID id) {
        return jpa.findById(id).map(MaterialRepository::mapear);
    }

    @Transactional
    public void criar(Material material) {
        jpa.saveAndFlush(entidade(material));
    }

    @Transactional
    public void atualizar(Material material) {
        jpa.saveAndFlush(entidade(material));
    }

    @Transactional
    public void excluir(UUID id) {
        jpa.deleteById(id);
    }

    public boolean existeReferenciaArquivo(UUID arquivoId) {
        return jpa.existsByArquivoId(arquivoId);
    }

    private static Material mapear(MaterialEntity entidade) {
        return new Material(
                entidade.getId(), entidade.getTitulo(), entidade.getDescricao(),
                entidade.getCategoria(), entidade.getTipoConteudo(), entidade.getUrl(),
                entidade.getNomeArquivo(), entidade.getPreviewUrl(), entidade.getOrdem(),
                entidade.isAtivo(), entidade.getArquivoId());
    }

    private static MaterialEntity entidade(Material material) {
        return new MaterialEntity(material.id(), material.titulo(), material.descricao(),
                material.categoria(), material.tipoConteudo(), material.url(),
                material.nomeArquivo(), material.previewUrl(), material.ordem(),
                material.ativo(), material.arquivoId());
    }

    public record Material(
            UUID id,
            String titulo,
            String descricao,
            CategoriaMaterial categoria,
            TipoConteudo tipoConteudo,
            String url,
            String nomeArquivo,
            String previewUrl,
            Integer ordem,
            boolean ativo,
            UUID arquivoId) {
    }
}
