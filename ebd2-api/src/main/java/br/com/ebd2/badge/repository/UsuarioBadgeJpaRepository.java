package br.com.ebd2.badge.repository;

import java.util.UUID;

import br.com.ebd2.badge.domain.UsuarioBadgeEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioBadgeJpaRepository extends JpaRepository<UsuarioBadgeEntity, UUID> {

    boolean existsByIdAndPerfil(UUID id, String perfil);
}
