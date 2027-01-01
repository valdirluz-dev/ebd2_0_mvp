package br.com.ebd2.visita.repository;

import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.visita.domain.VisitanteTrimestreEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VisitanteTrimestreJpaRepository
        extends JpaRepository<VisitanteTrimestreEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select vt from VisitanteTrimestreEntity vt
             where vt.visitanteId = :visitanteId and vt.trimestreId = :trimestreId
            """)
    Optional<VisitanteTrimestreEntity> bloquearPorVisitanteETrimestre(
            @Param("visitanteId") UUID visitanteId, @Param("trimestreId") UUID trimestreId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select vt from VisitanteTrimestreEntity vt where vt.id = :id")
    Optional<VisitanteTrimestreEntity> bloquearPorId(@Param("id") UUID id);

    @Query(value = """
            select vt.id as decisaoId, v.id as visitanteId, v.nome as nome,
                   u.nome_usuario as nomeUsuario, p.rotulo as rotulo, count(a.id) as visitas
              from visitante_trimestre vt
              join visitante v on v.id = vt.visitante_id
              join usuario u on u.id = vt.trazido_por_aluno_id
              join periodo p on p.id = vt.trimestre_id
              left join visita vi on vi.visitante_id = v.id
              left join aula a on a.id = vi.aula_id
                               and a.data between p.data_inicio and p.data_fim
             where vt.decisao = 'PENDENTE'
             group by vt.id, v.id, v.nome, u.nome_usuario, p.rotulo, p.data_inicio
             order by p.data_inicio, lower(v.nome), vt.id
            """, nativeQuery = true)
    java.util.List<DecisaoPendenteProjection> listarPendentes();

    interface DecisaoPendenteProjection {
        UUID getDecisaoId();

        UUID getVisitanteId();

        String getNome();

        String getNomeUsuario();

        String getRotulo();

        long getVisitas();
    }
}
