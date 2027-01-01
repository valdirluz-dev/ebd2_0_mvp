package br.com.ebd2.loja.repository;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.calendario.repository.AulaJpaRepository;
import br.com.ebd2.frequencia.domain.Frequencia;
import br.com.ebd2.usuario.repository.UsuarioJpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public class LojaAcessoRepository {

    private final UsuarioJpaRepository usuarios;
    private final AulaJpaRepository aulas;
    private final FrequenciaLojaJpaRepository frequencias;

    public LojaAcessoRepository(UsuarioJpaRepository usuarios, AulaJpaRepository aulas,
            FrequenciaLojaJpaRepository frequencias) {
        this.usuarios = usuarios;
        this.aulas = aulas;
        this.frequencias = frequencias;
    }

    public boolean existeAluno(UUID alunoId) {
        return usuarios.existsByIdAndPerfil(alunoId, "ALUNO");
    }

    public List<AulaDaSemana> listarAulasDaSemana(LocalDate semanaInicio) {
        LocalDate semanaFim = semanaInicio.plusDays(6);
        return aulas.findAllByDataBetweenOrderByDataAscTipoAsc(semanaInicio, semanaFim).stream()
                .sorted(Comparator.comparing(br.com.ebd2.calendario.domain.AulaEntity::getTipo)
                        .thenComparing(br.com.ebd2.calendario.domain.AulaEntity::getData)
                        .thenComparing(br.com.ebd2.calendario.domain.AulaEntity::getId))
                .map(aula -> new AulaDaSemana(aula.getId(), aula.getTipo(), aula.getStatus()))
                .toList();
    }

    public List<FrequenciaDaSemana> listarSituacoesFrequencia(UUID alunoId, List<UUID> aulaIds) {
        if (aulaIds.isEmpty()) {
            return List.of();
        }
        return frequencias.findAllByAlunoIdAndAulaIdIn(alunoId, aulaIds).stream()
                .map(frequencia -> new FrequenciaDaSemana(
                        frequencia.getAulaId(), frequencia.getSituacao()))
                .toList();
    }

    public record AulaDaSemana(UUID id, String tipo, String status) {
    }

    public record FrequenciaDaSemana(UUID aulaId, String situacao) {
    }
}
