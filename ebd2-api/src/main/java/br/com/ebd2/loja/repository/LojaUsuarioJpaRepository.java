package br.com.ebd2.loja.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.usuario.domain.UsuarioEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LojaUsuarioJpaRepository extends JpaRepository<UsuarioEntity, UUID> {

    @Query(value = """
            select *
              from usuario
             where id = :alunoId and perfil = 'ALUNO' and ativo
             for update
            """, nativeQuery = true)
    Optional<UsuarioEntity> bloquearAluno(@Param("alunoId") UUID alunoId);

    Optional<UsuarioEntity> findFirstByPerfil(String perfil);

    @Query("select u.saldoDracmas from UsuarioEntity u where u.id = :alunoId")
    Optional<Integer> buscarSaldo(@Param("alunoId") UUID alunoId);
}
