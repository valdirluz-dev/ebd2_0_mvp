package br.com.ebd2.versiculo.repository;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.versiculo.domain.Versiculo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VersiculoRepository extends JpaRepository<Versiculo, UUID> {

    @Query("select v from Versiculo v order by lower(v.referencia), v.id")
    List<Versiculo> listarOrdenados();

    @Modifying
    @Query(value = """
            insert into versiculo (id, referencia, texto)
            values (:id, :referencia, :texto)
            on conflict (referencia) do nothing
            """, nativeQuery = true)
    int inserirSeAusente(@Param("id") UUID id,
            @Param("referencia") String referencia, @Param("texto") String texto);
}
