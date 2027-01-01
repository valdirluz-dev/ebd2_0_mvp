package br.com.ebd2.acesso.repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.acesso.domain.SessaoEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SessaoJpaRepository extends JpaRepository<SessaoEntity, UUID> {

    @Query("""
            select s.id from SessaoEntity s
             where s.usuario.id = :usuarioId and s.revogadaEm is null
               and s.expiraEm > current_timestamp
             order by s.createdAt asc
            """)
    List<UUID> buscarAtivas(@Param("usuarioId") UUID usuarioId);

    @Query("""
            select s.id from SessaoEntity s
             where s.usuario.id = :usuarioId and s.revogadaEm is null
            """)
    List<UUID> buscarNaoRevogadas(@Param("usuarioId") UUID usuarioId);

    @Query("""
            select s.id from SessaoEntity s
             where s.usuario.id = :usuarioId and s.id <> :sessaoAtual
               and s.revogadaEm is null
            """)
    List<UUID> buscarOutrasNaoRevogadas(
            @Param("usuarioId") UUID usuarioId, @Param("sessaoAtual") UUID sessaoAtual);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update SessaoEntity s
               set s.revogadaEm = current_timestamp, s.motivoRevogacao = :motivo
             where s.id = :id and s.revogadaEm is null
            """)
    int revogar(@Param("id") UUID id, @Param("motivo") String motivo);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update SessaoEntity s
               set s.revogadaEm = current_timestamp, s.motivoRevogacao = :motivo
             where s.usuario.id = :usuarioId and s.revogadaEm is null
            """)
    int revogarTodas(@Param("usuarioId") UUID usuarioId, @Param("motivo") String motivo);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update SessaoEntity s
               set s.revogadaEm = current_timestamp, s.motivoRevogacao = :motivo
             where s.usuario.id = :usuarioId and s.id <> :sessaoAtual and s.revogadaEm is null
            """)
    int revogarOutras(
            @Param("usuarioId") UUID usuarioId, @Param("sessaoAtual") UUID sessaoAtual,
            @Param("motivo") String motivo);

    @Query(value = """
            select id from sessao
             where revogada_em >= current_timestamp - interval '15 minutes'
            """, nativeQuery = true)
    List<UUID> buscarRevogadasRecentes();

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update SessaoEntity s set s.expiraEm = :expiraEm where s.id = :id")
    int atualizarExpiracao(@Param("id") UUID id, @Param("expiraEm") Instant expiraEm);
}
