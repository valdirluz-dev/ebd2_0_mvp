package br.com.ebd2.aniversario.repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.aniversario.domain.PeriodoAniversarioEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PeriodoAniversarioJpaRepository
        extends JpaRepository<PeriodoAniversarioEntity, UUID> {

    Optional<PeriodoAniversarioEntity> findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
            String tipo, LocalDate dataInicio, LocalDate dataFim);
}
