package br.com.ebd2.acesso.repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.acesso.domain.RefreshTokenEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenJpaRepository extends JpaRepository<RefreshTokenEntity, UUID> {

    @EntityGraph(attributePaths = {
            "sessao", "sessao.usuario", "sessao.usuario.backgroundProduto"
    })
    @Query("select rt from RefreshTokenEntity rt where rt.tokenHash = :hash")
    Optional<RefreshTokenEntity> buscarPorHash(@Param("hash") String hash);

    @Query(value = """
            select rt.*
              from refresh_token rt
              join sessao s on s.id = rt.sessao_id
             where rt.token_hash = :hash
             for update of rt, s
            """, nativeQuery = true)
    Optional<RefreshTokenEntity> bloquearPorHash(@Param("hash") String hash);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update RefreshTokenEntity rt set rt.usadoEm = current_timestamp
             where rt.sessao.id = :sessaoId and rt.usadoEm is null
            """)
    int marcarUsadosDaSessao(@Param("sessaoId") UUID sessaoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update RefreshTokenEntity rt set rt.usadoEm = current_timestamp
             where rt.tokenHash = :hash
            """)
    int marcarUsado(@Param("hash") String hash);
}
