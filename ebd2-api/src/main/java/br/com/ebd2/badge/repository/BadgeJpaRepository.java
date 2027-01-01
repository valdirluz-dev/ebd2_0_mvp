package br.com.ebd2.badge.repository;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.badge.domain.Badge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BadgeJpaRepository extends JpaRepository<Badge, UUID> {

    @Query("select b from Badge b order by lower(b.nome), b.id")
    List<Badge> findAllOrderByNome();

    boolean existsByImagemCaminho(String imagemCaminho);
}
