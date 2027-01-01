package br.com.ebd2.justificativa.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.justificativa.domain.JustificativaFalta;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface JustificativaRepository extends JpaRepository<JustificativaFalta, UUID> {

    boolean existsByFrequenciaIdAndStatus(UUID frequenciaId, String status);

    long countByStatus(String status);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update JustificativaFalta j
               set j.status = :status
             where j.id = :id
            """)
    int atualizarStatus(@Param("id") UUID id, @Param("status") String status);

    @Query(value = """
            select j.id, j.frequencia_id as frequenciaId, j.status, f.aluno_id as alunoId
              from justificativa_falta j
              join frequencia f on f.id = j.frequencia_id
             where j.id = :id
             for update of j
            """, nativeQuery = true)
    Optional<JustificativaBloqueada> bloquear(@Param("id") UUID id);

    @Query(value = """
            select j.id, j.texto, j.status, u.nome_usuario as nomeUsuario, u.nome,
                   a.data, a.tipo,
                   (select count(*)
                      from justificativa_falta jr
                     where jr.frequencia_id = f.id and jr.status = 'REJEITADA') as rejeicoes,
                   j.created_at as createdAt
              from justificativa_falta j
              join frequencia f on f.id = j.frequencia_id
              join usuario u on u.id = f.aluno_id
              join aula a on a.id = f.aula_id
             where j.status = :status
             order by j.created_at desc, j.id
            """,
            countQuery = """
                    select count(*) from justificativa_falta where status = :status
                    """,
            nativeQuery = true)
    Page<JustificativaLinha> listar(@Param("status") String status, Pageable pageable);

    interface JustificativaBloqueada {
        UUID getId();

        UUID getFrequenciaId();

        String getStatus();

        UUID getAlunoId();
    }

    interface JustificativaLinha {
        UUID getId();

        String getTexto();

        String getStatus();

        String getNomeUsuario();

        String getNome();

        java.time.LocalDate getData();

        String getTipo();

        int getRejeicoes();

        java.time.Instant getCreatedAt();
    }
}
