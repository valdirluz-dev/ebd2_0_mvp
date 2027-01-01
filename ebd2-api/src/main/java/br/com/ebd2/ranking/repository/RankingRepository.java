package br.com.ebd2.ranking.repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import br.com.ebd2.ranking.domain.ResultadoTrimestralEntity;
import br.com.ebd2.ranking.dto.ResultadoTrimestralResponse;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.usuario.repository.UsuarioJpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public class RankingRepository {

    private final RankingJpaRepository ranking;
    private final PeriodoRankingJpaRepository periodos;
    private final UsuarioJpaRepository usuarios;
    private final ParametroService parametros;

    public RankingRepository(
            RankingJpaRepository ranking,
            PeriodoRankingJpaRepository periodos,
            UsuarioJpaRepository usuarios,
            ParametroService parametros) {
        this.ranking = ranking;
        this.periodos = periodos;
        this.usuarios = usuarios;
        this.parametros = parametros;
    }

    public Optional<Periodo> buscarTrimestreAtual(LocalDate hoje) {
        return periodos.findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
                        "TRIMESTRE", hoje, hoje)
                .map(RankingRepository::periodo);
    }

    public Optional<PeriodoResultado> buscarPeriodoResultado(UUID periodoId) {
        return periodos.findByIdAndTipo(periodoId, "TRIMESTRE")
                .map(RankingRepository::periodoResultado);
    }

    public Optional<PeriodoResultado> bloquearPeriodoResultado(UUID periodoId) {
        return periodos.bloquearTrimestre(periodoId)
                .map(RankingRepository::periodoResultado);
    }

    public List<ResultadoBase> listarResultadoAtual(UUID periodoId) {
        return ranking.listarResultadoAtual(periodoId).stream()
                .map(row -> new ResultadoBase(
                        row.getAlunoId(),
                        row.getNomeUsuario(),
                        row.getPosicao(),
                        row.getPontos(),
                        row.getPresencas(),
                        row.getPercentualFrequencia()))
                .toList();
    }

    public Set<UUID> listarAlunosComFaltaNasUltimasTres(UUID periodoId, LocalDate hoje) {
        return ranking.listarAlunosComFaltaNasUltimasTres(periodoId, hoje);
    }

    public List<ResultadoTrimestralResponse> listarResultadoArquivado(UUID periodoId) {
        return ranking.listarResultadoArquivado(periodoId).stream()
                .map(row -> new ResultadoTrimestralResponse(
                        row.getAlunoId(),
                        row.getNomeUsuario(),
                        row.getPosicao(),
                        row.getPontos(),
                        row.getPresencas(),
                        row.getPercentualFrequencia(),
                        row.getElegivel(),
                        row.getMotivoInelegivel(),
                        row.getPremiado()))
                .toList();
    }

    public void arquivarResultado(UUID periodoId, List<ResultadoTrimestralResponse> resultados) {
        ranking.excluirResultadosDoTrimestre(periodoId);
        ranking.saveAll(resultados.stream()
                .map(resultado -> new ResultadoTrimestralEntity(
                        resultado.alunoId(),
                        periodoId,
                        Math.toIntExact(resultado.pontos()),
                        resultado.presencas(),
                        resultado.percentualFrequencia(),
                        resultado.posicao(),
                        resultado.elegivel(),
                        resultado.motivoInelegivel(),
                        resultado.premiado()))
                .toList());
        periodos.encerrarTrimestre(periodoId);
    }

    public void reabrirPeriodo(UUID periodoId) {
        ranking.excluirResultadosDoTrimestre(periodoId);
        periodos.reabrirTrimestre(periodoId);
    }

    public List<AlunoBadgeEncerramento> listarAlunosParaBadgesEncerramento(UUID periodoId) {
        return ranking.listarAlunosParaBadgesEncerramento(periodoId).stream()
                .map(row -> new AlunoBadgeEncerramento(
                        row.getAlunoId(),
                        row.getNomeUsuario(),
                        row.getCemPorCento(),
                        row.getAlunoModelo()))
                .toList();
    }

    public boolean alunoExiste(UUID alunoId) {
        return usuarios.existsByIdAndPerfil(alunoId, "ALUNO");
    }

    public List<LinhaRanking> listarRanking(
            TipoRanking tipo, EscopoRanking escopo, UUID trimestreId, LocalDate hoje) {
        int limiteInatividade = parametros == null
                ? ParametroService.padrao("PRESENCA_MINIMA_ATIVO_PCT")
                : parametros.obter("PRESENCA_MINIMA_ATIVO_PCT");
        return ranking.listarRanking(tipo.name(), escopo.name(), trimestreId, hoje, limiteInatividade)
                .stream()
                .map(row -> new LinhaRanking(
                        row.getAlunoId(),
                        row.getNomeUsuario(),
                        row.getFotoUrl(),
                        row.getBackgroundUrl(),
                        row.getValor(),
                        row.getPresencas(),
                        row.getInativo(),
                        row.getPosicao() == null ? null : Math.toIntExact(row.getPosicao())))
                .toList();
    }

    public Optional<FrequenciaTrimestre> buscarFrequenciaTrimestre(UUID alunoId, UUID trimestreId) {
        return Optional.ofNullable(ranking.buscarFrequenciaTrimestre(alunoId, trimestreId))
                .map(row -> new FrequenciaTrimestre(
                        row.getPresencas(), row.getAulasTotal(), row.getPercentual()));
    }

    public List<AulaFrequencia> listarUltimasAulas(UUID alunoId, UUID trimestreId, LocalDate hoje) {
        return ranking.listarUltimasAulas(alunoId, trimestreId, hoje).stream()
                .map(row -> new AulaFrequencia(row.getAulaId(), row.getData(), row.getSituacao()))
                .toList();
    }

    public List<PontosGrupo> listarPontosPorGrupo(UUID alunoId, UUID trimestreId) {
        return ranking.listarPontosPorGrupo(alunoId, trimestreId).stream()
                .map(row -> new PontosGrupo(row.getGrupo(), row.getPontosAluno(), row.getMediaTurma()))
                .toList();
    }

    public boolean existeLancamentoNaEscala(UUID trimestreId) {
        return ranking.existeLancamentoNaEscala(trimestreId);
    }

    private static Periodo periodo(PeriodoCalendarioEntity entity) {
        return new Periodo(
                entity.getId(), entity.getRotulo(), entity.getDataInicio(), entity.getDataFim());
    }

    private static PeriodoResultado periodoResultado(PeriodoCalendarioEntity entity) {
        return new PeriodoResultado(entity.getId(), entity.getRotulo(), entity.getEncerradoEm());
    }

    public record PontosGrupo(String grupo, int pontosAluno, BigDecimal mediaTurma) {
    }

    public record Periodo(UUID id, String rotulo, LocalDate dataInicio, LocalDate dataFim) {
    }

    public record PeriodoResultado(UUID id, String rotulo, java.time.Instant encerradoEm) {
    }

    public record AlunoBadgeEncerramento(
            UUID alunoId, String nomeUsuario, boolean cemPorCento, boolean alunoModelo) {
    }

    public record ResultadoBase(
            UUID alunoId,
            String nomeUsuario,
            int posicao,
            long pontos,
            int presencas,
            BigDecimal percentualFrequencia) {
    }

    public record FrequenciaTrimestre(int presencas, int aulasTotal, BigDecimal percentual) {
    }

    public record AulaFrequencia(UUID aulaId, LocalDate data, String situacao) {
    }

    public record LinhaRanking(
            UUID alunoId,
            String nomeUsuario,
            String fotoUrl,
            String backgroundUrl,
            long valor,
            long presencas,
            boolean inativo,
            Integer posicao) {
    }
}
