package br.com.ebd2.auditoria.repository;

import java.time.LocalDate;
import java.util.UUID;

import br.com.ebd2.auditoria.domain.LogAuditoria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditoriaRepository extends JpaRepository<LogAuditoria, Long> {

    @Query(value = """
            select l.id, u.nome_usuario as nomeUsuario, l.acao, l.entidade, l.entidade_id as entidadeId,
                   cast(l.dados_antes as text) as dadosAntes,
                   cast(l.dados_depois as text) as dadosDepois,
                   l.created_at as createdAt
              from log_auditoria l
              left join usuario u on u.id = l.ator_id
             where (:de is null or l.created_at >= cast(:de as date))
               and (:ate is null or l.created_at < cast(:ate as date) + interval '1 day')
               and (:entidade is null or l.entidade = :entidade)
             order by l.created_at desc, l.id desc
            """,
            countQuery = """
                    select count(*)
                      from log_auditoria l
                     where (:de is null or l.created_at >= cast(:de as date))
                       and (:ate is null or l.created_at < cast(:ate as date) + interval '1 day')
                       and (:entidade is null or l.entidade = :entidade)
                    """,
            nativeQuery = true)
    Page<AuditoriaLinha> listar(@Param("de") LocalDate de,
            @Param("ate") LocalDate ate, @Param("entidade") String entidade, Pageable pageable);

    interface AuditoriaLinha {
        long getId();

        String getNomeUsuario();

        String getAcao();

        String getEntidade();

        UUID getEntidadeId();

        String getDadosAntes();

        String getDadosDepois();

        java.time.Instant getCreatedAt();
    }
}
