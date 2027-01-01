package br.com.ebd2.notificacao.repository;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.notificacao.domain.Notificacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificacaoRepository extends JpaRepository<Notificacao, UUID> {

    List<Notificacao> findByDestinatarioIdOrderByCreatedAtDescIdDesc(UUID destinatarioId);

    long countByDestinatarioIdAndLidaEmIsNull(UUID destinatarioId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Notificacao n
               set n.lidaEm = coalesce(n.lidaEm, current_timestamp)
             where n.id = :id and n.destinatarioId = :destinatarioId
            """)
    int marcarLida(@Param("id") UUID id, @Param("destinatarioId") UUID destinatarioId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Notificacao n
               set n.lidaEm = current_timestamp
             where n.destinatarioId = :destinatarioId and n.lidaEm is null
            """)
    int marcarTodasLidas(@Param("destinatarioId") UUID destinatarioId);
}
