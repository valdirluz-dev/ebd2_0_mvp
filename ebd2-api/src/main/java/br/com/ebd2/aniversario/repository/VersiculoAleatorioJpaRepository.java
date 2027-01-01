package br.com.ebd2.aniversario.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.versiculo.domain.Versiculo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface VersiculoAleatorioJpaRepository extends JpaRepository<Versiculo, UUID> {

    @Query(value = """
            select referencia as referencia, texto as texto
              from versiculo
             order by random()
             limit 1
            """, nativeQuery = true)
    Optional<VersiculoAleatorio> findRandomVerse();
}
