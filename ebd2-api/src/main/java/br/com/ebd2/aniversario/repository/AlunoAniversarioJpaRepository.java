package br.com.ebd2.aniversario.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.aniversario.domain.AlunoAniversarioEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AlunoAniversarioJpaRepository
        extends JpaRepository<AlunoAniversarioEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from AlunoAniversarioEntity a where a.id = :id and a.perfil = 'ALUNO'")
    Optional<AlunoAniversarioEntity> findAlunoForUpdate(@Param("id") UUID id);

    long countByPerfilAndAtivoTrueAndSaldoDracmasGreaterThan(String perfil, int saldoDracmas);
}
