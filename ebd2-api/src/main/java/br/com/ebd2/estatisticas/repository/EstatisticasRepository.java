package br.com.ebd2.estatisticas.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public class EstatisticasRepository {

    private static final String TRIMESTRE = "TRIMESTRE";

    private final EstatisticasJpaRepository jpa;

    public EstatisticasRepository(EstatisticasJpaRepository jpa) {
        this.jpa = jpa;
    }

    public Optional<Periodo> buscarPeriodo(UUID periodoId) {
        return jpa.findByIdAndTipo(periodoId, TRIMESTRE).map(EstatisticasRepository::periodo);
    }

    public Optional<Periodo> buscarTrimestreAtual(LocalDate hoje) {
        return jpa.findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
                        TRIMESTRE, hoje, hoje)
                .map(EstatisticasRepository::periodo);
    }

    public List<FrequenciaAula> listarFrequenciaPorAula(UUID periodoId) {
        return jpa.listarFrequenciaPorAula(periodoId).stream()
                .map(row -> new FrequenciaAula(
                        row.getAulaId(), row.getData(), row.getPresentes(), row.getTotal()))
                .toList();
    }

    public List<DracmasGrupo> listarDracmasPorGrupo(UUID periodoId) {
        return jpa.listarDracmasPorGrupo(periodoId).stream()
                .map(row -> new DracmasGrupo(row.getGrupo(), row.getDracmas()))
                .toList();
    }

    public List<EvolucaoSemana> listarEvolucao(UUID periodoId) {
        return jpa.listarEvolucao(periodoId).stream()
                .map(row -> new EvolucaoSemana(row.getSemana(), row.getDracmas()))
                .toList();
    }

    public List<AlunoResumo> listarAusentes(UUID periodoId) {
        return jpa.listarAusentes(periodoId).stream()
                .map(EstatisticasRepository::aluno)
                .toList();
    }

    public List<AlunoResumo> listarInativos(UUID periodoId, int percentualMinimo) {
        return jpa.listarInativos(periodoId, percentualMinimo).stream()
                .map(EstatisticasRepository::aluno)
                .toList();
    }

    private static Periodo periodo(PeriodoCalendarioEntity p) {
        return new Periodo(p.getId(), p.getRotulo(), p.getDataInicio(), p.getDataFim());
    }

    private static AlunoResumo aluno(EstatisticasJpaRepository.AlunoResumoProjection row) {
        return new AlunoResumo(row.getAlunoId(), row.getNomeUsuario());
    }

    public record Periodo(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
    }

    public record FrequenciaAula(UUID aulaId, LocalDate data, int presentes, int total) {
    }

    public record DracmasGrupo(String grupo, long dracmas) {
    }

    public record EvolucaoSemana(LocalDate semana, long dracmas) {
    }

    public record AlunoResumo(UUID alunoId, String nomeUsuario) {
    }
}
