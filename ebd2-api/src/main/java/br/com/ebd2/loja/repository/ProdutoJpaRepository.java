package br.com.ebd2.loja.repository;

import java.util.UUID;

import br.com.ebd2.loja.domain.ProdutoEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProdutoJpaRepository extends JpaRepository<ProdutoEntity, UUID> {

    boolean existsByImagemUrl(String imagemUrl);
}
