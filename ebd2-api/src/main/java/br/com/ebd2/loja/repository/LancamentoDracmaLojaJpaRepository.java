package br.com.ebd2.loja.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.loja.domain.LancamentoDracmaLojaEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LancamentoDracmaLojaJpaRepository
        extends JpaRepository<LancamentoDracmaLojaEntity, UUID> {

    Optional<LancamentoDracmaLojaEntity> findFirstByPedidoIdAndOrigem(
            UUID pedidoId, String origem);
}
