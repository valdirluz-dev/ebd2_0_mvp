package br.com.ebd2.frequencia.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.frequencia.domain.Frequencia;
import br.com.ebd2.usuario.domain.UsuarioEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FrequenciaJpaRepository extends JpaRepository<Frequencia, UUID> {

    @Query(value = """
            select a.id as id, a.tipo as tipo, a.data as data, a.status as status,
                   p.id as "trimestreId"
              from aula a
              left join periodo p
                on p.tipo = 'TRIMESTRE' and a.data between p.data_inicio and p.data_fim
             where a.id = :aulaId
            """, nativeQuery = true)
    Optional<AulaPeriodoProjection> buscarAula(@Param("aulaId") UUID aulaId);

    @Query(value = """
            select a.id as id, a.tipo as tipo, a.data as data, a.status as status,
                   p.id as "trimestreId"
              from aula a
              left join periodo p
                on p.tipo = 'TRIMESTRE' and a.data between p.data_inicio and p.data_fim
             where a.id = :aulaId
             for update of a
            """, nativeQuery = true)
    Optional<AulaPeriodoProjection> buscarAulaBloqueada(@Param("aulaId") UUID aulaId);

    @Query("""
            select u.id from UsuarioEntity u
             where u.perfil = 'ALUNO' and u.ativo = true and u.id in :alunoIds
            """)
    List<UUID> alunosAtivos(@Param("alunoIds") Collection<UUID> alunoIds);

    @Query("select u.id from UsuarioEntity u where u.perfil = 'ALUNO' and u.ativo = true")
    List<UUID> todosAlunosAtivos();

    @Query(value = """
            with ativos as (
                select id
                  from usuario
                 where perfil = 'ALUNO' and ativo = true
            ),
            frequencias_ativos as (
                select f.aluno_id, f.situacao
                  from frequencia f
                  join ativos a on a.id = f.aluno_id
                 where f.aula_id = :aulaId
            )
            select fa.aluno_id as "alunoId"
              from frequencias_ativos fa
             where fa.situacao = 'P'
               and (select count(*) from ativos)
                   = (select count(*) from frequencias_ativos)
               and (select count(*) from frequencias_ativos where situacao = 'P') = 1
            """, nativeQuery = true)
    Optional<AlunoPresencaUnicaProjection> alunoPresencaUnica(@Param("aulaId") UUID aulaId);

    @Query(value = """
            select u.id as "alunoId", u.nome_usuario as "nomeUsuario",
                   f.situacao as situacao, c.codigo as codigo
              from usuario u
              left join frequencia f on f.aluno_id = u.id and f.aula_id = :aulaId
              left join lancamento_dracma ld
                on ld.aluno_id = u.id and ld.aula_id = :aulaId and ld.origem = 'CRITERIO'
              left join criterio c on c.id = ld.criterio_id
             where u.perfil = 'ALUNO' and u.ativo = true
             order by lower(u.nome_usuario), u.id, c.codigo
            """, nativeQuery = true)
    List<FrequenciaAulaProjection> listarFrequenciasAula(@Param("aulaId") UUID aulaId);

    @Query(value = """
            select f.id as "frequenciaId", f.aula_id as "aulaId", a.data as data,
                   a.tipo as tipo, f.situacao as situacao,
                   jf.status as "justificativaStatus",
                   jf.rejeicoes as "justificativaRejeicoes"
              from frequencia f
              join aula a on a.id = f.aula_id
              left join lateral (
                  select j.status,
                         (select count(*)::integer
                            from justificativa_falta jr
                           where jr.frequencia_id = f.id and jr.status = 'REJEITADA') as rejeicoes
                    from justificativa_falta j
                   where j.frequencia_id = f.id
                   order by j.created_at desc, j.id desc
                   limit 1
              ) jf on true
             where f.aluno_id = :alunoId
               and (:periodoId is null or exists (
                   select 1 from periodo p
                    where p.id = :periodoId and p.tipo = 'TRIMESTRE'
                      and a.data between p.data_inicio and p.data_fim
               ))
               and (:situacao is null or f.situacao = :situacao)
             order by a.data desc, a.tipo
            """, nativeQuery = true)
    List<HistoricoProjection> listarHistorico(@Param("alunoId") UUID alunoId,
            @Param("periodoId") UUID periodoId, @Param("situacao") String situacao);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Frequencia f where f.aulaId = :aulaId and f.alunoId = :alunoId")
    Optional<Frequencia> bloquearFrequencia(
            @Param("aulaId") UUID aulaId, @Param("alunoId") UUID alunoId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update Frequencia f set f.situacao = :situacao
             where f.aulaId = :aulaId and f.alunoId = :alunoId
            """)
    int atualizarFrequencia(@Param("aulaId") UUID aulaId,
            @Param("alunoId") UUID alunoId, @Param("situacao") String situacao);

    interface AulaPeriodoProjection {
        UUID getId();

        String getTipo();

        java.time.LocalDate getData();

        String getStatus();

        UUID getTrimestreId();
    }

    interface AlunoPresencaUnicaProjection {
        UUID getAlunoId();
    }

    interface FrequenciaAulaProjection {
        UUID getAlunoId();

        String getNomeUsuario();

        String getSituacao();

        String getCodigo();
    }

    interface HistoricoProjection {
        UUID getFrequenciaId();

        UUID getAulaId();

        java.time.LocalDate getData();

        String getTipo();

        String getSituacao();

        String getJustificativaStatus();

        Integer getJustificativaRejeicoes();
    }
}
