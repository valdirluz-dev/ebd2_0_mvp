package br.com.ebd2.aniversario.repository;

import java.util.UUID;

import br.com.ebd2.aniversario.domain.LancamentoAniversario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LancamentoAniversarioJpaRepository
        extends JpaRepository<LancamentoAniversario, UUID> {

    boolean existsByAlunoIdAndOrigemAndAnoAniversario(UUID alunoId, String origem, Short ano);
}
