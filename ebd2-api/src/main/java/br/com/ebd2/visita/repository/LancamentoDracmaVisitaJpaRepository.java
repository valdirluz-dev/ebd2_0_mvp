package br.com.ebd2.visita.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.visita.domain.LancamentoDracmaVisitaEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LancamentoDracmaVisitaJpaRepository
        extends JpaRepository<LancamentoDracmaVisitaEntity, UUID> {

    @Query("""
            select u.id as alunoId, u.saldoDracmas as saldo, max(ld.createdAt) as atualizadoEm
              from UsuarioEntity u
              left join LancamentoDracmaVisitaEntity ld on ld.alunoId = u.id
             where u.id = :alunoId and u.perfil = 'ALUNO'
             group by u.id, u.saldoDracmas
            """)
    Optional<SaldoProjection> buscarSaldo(@Param("alunoId") UUID alunoId);

    @Query("""
            select count(ld) from LancamentoDracmaVisitaEntity ld
             where ld.alunoId = :alunoId
               and (:periodoId is null or ld.trimestreId = :periodoId)
            """)
    long contarExtrato(@Param("alunoId") UUID alunoId, @Param("periodoId") UUID periodoId);

    @Query(value = """
            select ld.id as id, ld.origem as origem, ld.valor as valor, ld.motivo as motivo,
                   ld.aula_id as "aulaId", ld.created_at as "createdAt",
                   coalesce(a.data, (ld.created_at at time zone 'America/Recife')::date)
                       as "dataCompetencia",
                   case when ld.origem = 'VISITANTE' then 'Visitante'
                        when c.nome is not null then c.nome
                        when ld.origem = 'SALDO_INICIAL' then 'Saldo inicial'
                        when ld.origem = 'EXTRA' then 'Extra'
                        when ld.origem = 'DESAFIO' then 'Desafio'
                        else ld.motivo end as descricao
              from lancamento_dracma ld
              left join aula a on a.id = ld.aula_id
              left join criterio c on c.id = ld.criterio_id
             where ld.aluno_id = :alunoId
               and (:periodoId is null or ld.trimestre_id = :periodoId)
             order by ld.created_at desc, ld.id desc
            """, countQuery = """
            select count(*) from lancamento_dracma ld
             where ld.aluno_id = :alunoId
               and (:periodoId is null or ld.trimestre_id = :periodoId)
            """, nativeQuery = true)
    Page<ExtratoProjection> listarExtrato(
            @Param("alunoId") UUID alunoId, @Param("periodoId") UUID periodoId,
            Pageable pageable);

    @Query("""
            select coalesce(sum(ld.valor), 0) from LancamentoDracmaVisitaEntity ld
             where ld.alunoId = :alunoId and ld.trimestreId = :trimestreId
               and ld.origem = 'EXTRA'
            """)
    long extrasConcedidos(@Param("alunoId") UUID alunoId, @Param("trimestreId") UUID trimestreId);

    boolean existsByAlunoIdAndOrigem(UUID alunoId, String origem);

    @Query(value = """
            with ranking as (
                select id, rank() over (order by saldo_dracmas desc) as posicao
                  from usuario
                 where perfil = 'ALUNO' and ativo = true
            )
            select exists(select 1 from ranking where id = :alunoId and posicao <= 3)
            """, nativeQuery = true)
    boolean estaNoTop3(@Param("alunoId") UUID alunoId);

    interface SaldoProjection {
        UUID getAlunoId();

        int getSaldo();

        java.time.Instant getAtualizadoEm();
    }

    interface ExtratoProjection {
        UUID getId();

        String getOrigem();

        int getValor();

        String getMotivo();

        UUID getAulaId();

        java.time.Instant getCreatedAt();

        java.time.LocalDate getDataCompetencia();

        String getDescricao();
    }
}
