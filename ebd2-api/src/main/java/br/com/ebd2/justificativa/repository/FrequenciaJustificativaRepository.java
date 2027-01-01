package br.com.ebd2.justificativa.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.frequencia.domain.Frequencia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface FrequenciaJustificativaRepository extends JpaRepository<Frequencia, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Frequencia f where f.id = :id and f.alunoId = :alunoId")
    Optional<Frequencia> bloquearPorAluno(@Param("id") UUID id, @Param("alunoId") UUID alunoId);
}
