package br.com.ebd2.comum.parametro;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

public interface ParametroRepository extends JpaRepository<Parametro, String> {

    List<Parametro> findAllByOrderByChaveAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Parametro p where p.chave = :chave")
    Optional<Parametro> findByChaveForUpdate(@Param("chave") String chave);
}
