package br.com.ebd2.loja.repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.frequencia.domain.Frequencia;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FrequenciaLojaJpaRepository extends JpaRepository<Frequencia, UUID> {

    List<Frequencia> findAllByAlunoIdAndAulaIdIn(UUID alunoId, Collection<UUID> aulaIds);
}
