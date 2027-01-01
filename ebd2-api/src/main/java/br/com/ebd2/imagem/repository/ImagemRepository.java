package br.com.ebd2.imagem.repository;

import br.com.ebd2.badge.repository.BadgeJpaRepository;
import br.com.ebd2.loja.repository.ProdutoJpaRepository;
import br.com.ebd2.material.repository.MaterialImagemReferenceJpaRepository;
import br.com.ebd2.usuario.repository.UsuarioJpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public class ImagemRepository {

    private final UsuarioJpaRepository usuarios;
    private final ProdutoJpaRepository produtos;
    private final BadgeJpaRepository badges;
    private final MaterialImagemReferenceJpaRepository materiais;

    public ImagemRepository(UsuarioJpaRepository usuarios, ProdutoJpaRepository produtos,
            BadgeJpaRepository badges, MaterialImagemReferenceJpaRepository materiais) {
        this.usuarios = usuarios;
        this.produtos = produtos;
        this.badges = badges;
        this.materiais = materiais;
    }

    public boolean urlEmUso(String url) {
        return url != null && (usuarios.existsByFotoCaminho(url)
                || produtos.existsByImagemUrl(url)
                || badges.existsByImagemCaminho(url)
                || materiais.existsByPreviewUrl(url));
    }
}
