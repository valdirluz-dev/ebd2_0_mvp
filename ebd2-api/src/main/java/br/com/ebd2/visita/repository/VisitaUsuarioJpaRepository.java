package br.com.ebd2.visita.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.usuario.domain.UsuarioEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface VisitaUsuarioJpaRepository extends Repository<UsuarioEntity, UUID> {

    boolean existsByIdAndPerfilAndAtivoTrue(UUID id, String perfil);

    @Query("select u.id from UsuarioEntity u where u.perfil = 'PROFESSOR'")
    Optional<UUID> buscarProfessorId();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from UsuarioEntity u where u.id = :id and u.perfil = 'ALUNO'")
    Optional<UsuarioEntity> bloquearAluno(@Param("id") UUID id);
}
