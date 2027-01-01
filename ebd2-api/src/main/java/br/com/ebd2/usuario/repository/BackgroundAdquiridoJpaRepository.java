package br.com.ebd2.usuario.repository;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.usuario.domain.BackgroundAdquiridoView;
import br.com.ebd2.usuario.domain.BackgroundViewId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BackgroundAdquiridoJpaRepository
        extends JpaRepository<BackgroundAdquiridoView, BackgroundViewId> {

    List<BackgroundAdquiridoView> findAllByAlunoIdOrderByNomeAscProdutoIdAsc(UUID alunoId);

    boolean existsByAlunoIdAndProdutoId(UUID alunoId, UUID produtoId);
}
