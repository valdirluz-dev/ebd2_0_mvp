package br.com.ebd2.usuario.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.usuario.domain.UsuarioEntity;
import jakarta.persistence.QueryHint;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.QueryHints;

public interface UsuarioJpaRepository extends JpaRepository<UsuarioEntity, UUID> {

    @EntityGraph(attributePaths = "backgroundProduto")
    Optional<UsuarioEntity> findByNomeUsuarioIgnoreCase(String nomeUsuario);

    @EntityGraph(attributePaths = "backgroundProduto")
    @Query("select u from UsuarioEntity u where u.id = :id")
    Optional<UsuarioEntity> buscarComBackground(@Param("id") UUID id);

    Optional<UsuarioEntity> findByIdAndPerfil(UUID id, String perfil);

    @EntityGraph(attributePaths = "backgroundProduto")
    @Query("select u from UsuarioEntity u where u.id = :id and u.perfil = 'ALUNO'")
    Optional<UsuarioEntity> buscarAlunoComBackground(@Param("id") UUID id);

    boolean existsByIdAndPerfil(UUID id, String perfil);

    boolean existsByPerfil(String perfil);

    boolean existsByFotoCaminho(String fotoCaminho);

    @Query("select u.id from UsuarioEntity u where u.perfil = 'ALUNO' and u.ativo = true order by u.id")
    List<UUID> listarIdsAlunosAtivos();

    @Query("""
            select u from UsuarioEntity u
             where u.perfil = 'ALUNO'
               and (:busca is null or :busca = ''
                    or lower(u.nomeUsuario) like :termo or lower(u.nome) like :termo)
               and (:ativo is null or u.ativo = :ativo)
             order by lower(u.nomeUsuario), u.id
            """)
    @QueryHints(@QueryHint(name = org.hibernate.jpa.HibernateHints.HINT_READ_ONLY, value = "true"))
    List<UsuarioEntity> listarAlunos(
            @Param("busca") String busca,
            @Param("termo") String termo,
            @Param("ativo") Boolean ativo,
            Pageable pageable);

    @Query("""
            select count(u) from UsuarioEntity u
             where u.perfil = 'ALUNO'
               and (:busca is null or :busca = ''
                    or lower(u.nomeUsuario) like :termo or lower(u.nome) like :termo)
               and (:ativo is null or u.ativo = :ativo)
            """)
    long contarAlunos(
            @Param("busca") String busca,
            @Param("termo") String termo,
            @Param("ativo") Boolean ativo);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UsuarioEntity u set u.backgroundProdutoId = :produtoId
             where u.id = :alunoId and u.perfil = 'ALUNO'
            """)
    int atualizarBackground(@Param("alunoId") UUID alunoId, @Param("produtoId") UUID produtoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UsuarioEntity u set u.nomeUsuario = :nomeUsuario, u.bio = :bio, u.fotoCaminho = :foto
             where u.id = :id
            """)
    int atualizarPerfil(@Param("id") UUID id, @Param("nomeUsuario") String nomeUsuario,
            @Param("bio") String bio, @Param("foto") String foto);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update UsuarioEntity u set u.fotoCaminho = :foto where u.id = :id")
    int atualizarFoto(@Param("id") UUID id, @Param("foto") String foto);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UsuarioEntity u set u.nome = :nome, u.dataNascimento = :nascimento, u.bio = :bio
             where u.id = :id and u.perfil = 'ALUNO'
            """)
    int atualizarAluno(@Param("id") UUID id, @Param("nome") String nome,
            @Param("nascimento") java.time.LocalDate nascimento, @Param("bio") String bio);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update UsuarioEntity u set u.fotoCaminho = null where u.id = :id and u.perfil = 'ALUNO'")
    int removerFoto(@Param("id") UUID id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update UsuarioEntity u set u.fotoCaminho = null where u.id = :id")
    int removerMinhaFoto(@Param("id") UUID id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update UsuarioEntity u set u.ativo = :ativo where u.id = :id and u.perfil = 'ALUNO'")
    int atualizarAtivo(@Param("id") UUID id, @Param("ativo") boolean ativo);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UsuarioEntity u
               set u.senhaHash = :senha, u.deveTrocarSenha = true,
                   u.tentativasLoginFalhas = 0, u.bloqueadoAte = null
             where u.id = :id and u.perfil = 'ALUNO'
            """)
    int atualizarSenhaTemporaria(@Param("id") UUID id, @Param("senha") String senhaHash);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UsuarioEntity u
               set u.tentativasLoginFalhas = 0, u.bloqueadoAte = null
             where u.id = :id
            """)
    int zerarFalhasLogin(@Param("id") UUID id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UsuarioEntity u
               set u.senhaHash = :senha, u.deveTrocarSenha = false,
                   u.tentativasLoginFalhas = 0, u.bloqueadoAte = null
             where u.id = :id
            """)
    int atualizarSenha(@Param("id") UUID id, @Param("senha") String senhaHash);

    @Query(value = """
            update usuario
               set tentativas_login_falhas = case
                       when bloqueado_ate is not null and bloqueado_ate <= current_timestamp then 1
                       else tentativas_login_falhas + 1
                   end,
                   bloqueado_ate = case
                       when (case
                           when bloqueado_ate is not null and bloqueado_ate <= current_timestamp then 1
                           else tentativas_login_falhas + 1
                       end) >= :maxTentativas then current_timestamp + (:bloqueioMinutos * interval '1 minute')
                       else null
                   end
             where id = :id
            returning tentativas_login_falhas as tentativas, bloqueado_ate as bloqueadoAte
            """, nativeQuery = true)
    Optional<LoginFalhaProjection> registrarFalhaLogin(
            @Param("id") UUID id, @Param("maxTentativas") int maxTentativas,
            @Param("bloqueioMinutos") int bloqueioMinutos);

    interface LoginFalhaProjection {
        int getTentativas();

        java.time.Instant getBloqueadoAte();
    }
}
