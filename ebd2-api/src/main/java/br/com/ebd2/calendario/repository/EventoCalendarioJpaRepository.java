package br.com.ebd2.calendario.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.calendario.domain.EventoCalendarioEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventoCalendarioJpaRepository
        extends JpaRepository<EventoCalendarioEntity, UUID> {

    List<EventoCalendarioEntity> findAllByDataBetweenOrderByDataAscTituloAsc(
            LocalDate inicio, LocalDate fim);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update EventoCalendarioEntity e
               set e.titulo = :titulo, e.data = :data, e.descricao = :descricao,
                   e.cor = :cor, e.categoria = :categoria
             where e.id = :id
            """)
    int atualizar(
            @Param("id") UUID id, @Param("titulo") String titulo, @Param("data") LocalDate data,
            @Param("descricao") String descricao, @Param("cor") String cor,
            @Param("categoria") String categoria);
}
