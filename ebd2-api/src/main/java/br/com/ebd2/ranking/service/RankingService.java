package br.com.ebd2.ranking.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import br.com.ebd2.ranking.dto.DesempenhoResponse;
import br.com.ebd2.ranking.dto.RankingResponse;
import br.com.ebd2.ranking.dto.ResultadoTrimestralResponse;
import br.com.ebd2.ranking.repository.RankingRepository;
import br.com.ebd2.ranking.repository.RankingRepository.AulaFrequencia;
import br.com.ebd2.ranking.repository.RankingRepository.FrequenciaTrimestre;
import br.com.ebd2.ranking.repository.RankingRepository.LinhaRanking;
import br.com.ebd2.ranking.repository.RankingRepository.Periodo;
import br.com.ebd2.comum.parametro.ParametroService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RankingService {

    private static final ZoneId FUSO_RECIFE = ZoneId.of("America/Recife");

    private final RankingRepository repository;
    private final ParametroService parametros;

    public RankingService(RankingRepository repository) {
        this(repository, null);
    }

    @Autowired
    public RankingService(RankingRepository repository, ParametroService parametros) {
        this.repository = repository;
        this.parametros = parametros;
    }

    @Transactional(readOnly = true)
    public RankingResponse rankingDracmas(String escopo) {
        return ranking(TipoRanking.DRACMAS, escopo, EscopoRanking.GERAL);
    }

    @Transactional(readOnly = true)
    public RankingResponse rankingDesempenho(String escopo) {
        return ranking(TipoRanking.DESEMPENHO, escopo, EscopoRanking.TRIMESTRE_ATUAL);
    }

    @Transactional(readOnly = true)
    public PosicoesPerfil posicoesPerfil(UUID alunoId) {
        LocalDate hoje = LocalDate.now(FUSO_RECIFE);
        UUID trimestreId = repository.buscarTrimestreAtual(hoje)
                .map(Periodo::id)
                .orElse(null);
        Integer posicaoDracmas = posicao(
                repository.listarRanking(TipoRanking.DRACMAS, EscopoRanking.GERAL, trimestreId, hoje),
                alunoId);
        Integer posicaoDesempenho = trimestreId == null ? null : posicao(
                repository.listarRanking(
                        TipoRanking.DESEMPENHO, EscopoRanking.TRIMESTRE_ATUAL, trimestreId, hoje),
                alunoId);
        return new PosicoesPerfil(posicaoDracmas, posicaoDesempenho);
    }

    @Transactional(readOnly = true)
    public DesempenhoResponse desempenho(UUID alunoId, String escopo) {
        EscopoRanking escopoValido = escopo(escopo, EscopoRanking.TRIMESTRE_ATUAL);
        int frequenciaMinima = parametro("FREQUENCIA_MINIMA_PREMIO_PCT", 80);
        LocalDate hoje = LocalDate.now(FUSO_RECIFE);
        Periodo periodo = trimestreAtual(hoje);
        if (!repository.alunoExiste(alunoId)) {
            throw erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aluno não encontrado");
        }

        List<LinhaRanking> ranking = repository.listarRanking(
                TipoRanking.DESEMPENHO, escopoValido, periodo.id(), hoje);
        LinhaRanking linha = ranking.stream()
                .filter(item -> item.alunoId().equals(alunoId))
                .findFirst().orElse(null);
        FrequenciaTrimestre frequencia = repository.buscarFrequenciaTrimestre(alunoId, periodo.id())
                .orElse(null);
        List<AulaFrequencia> aulas = repository.listarUltimasAulas(alunoId, periodo.id(), hoje);
        boolean semFrequencia = frequencia == null || frequencia.percentual() == null;
        BigDecimal percentual = semFrequencia ? null : frequencia.percentual();
        boolean faltaNasUltimasTres = aulas.stream().anyMatch(aula -> "F".equals(aula.situacao()));
        boolean elegivel = !semFrequencia
                && percentual.compareTo(BigDecimal.valueOf(frequenciaMinima)) >= 0
                && !faltaNasUltimasTres;

        String motivo = semFrequencia ? "SEM_FREQUENCIA"
                : percentual.compareTo(BigDecimal.valueOf(frequenciaMinima)) < 0
                        ? "FREQUENCIA_BAIXA"
                : faltaNasUltimasTres ? "FALTA_NAS_3_ULTIMAS" : null;

        return new DesempenhoResponse(
                escopoValido,
                new DesempenhoResponse.Periodo(periodo.id(), periodo.rotulo()),
                linha == null ? 0 : linha.valor(),
                linha == null ? null : linha.posicao(),
                new DesempenhoResponse.Frequencia(
                        frequencia == null ? 0 : frequencia.presencas(),
                        frequencia == null ? 0 : frequencia.aulasTotal(),
                        percentual),
                new DesempenhoResponse.Elegibilidade(
                        frequenciaMinima,
                        percentual,
                        aulas.stream()
                                .map(aula -> new DesempenhoResponse.UltimaAula(
                                        aula.aulaId(), aula.data(), aula.situacao()))
                                .toList(),
                        faltaNasUltimasTres,
                        elegivel,
                        motivo));
    }

    @Transactional(readOnly = true)
    public List<ResultadoTrimestralResponse> resultado(UUID periodoId) {
        RankingRepository.PeriodoResultado periodo = repository.buscarPeriodoResultado(periodoId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Período não encontrado"));
        if (periodo.encerradoEm() != null) {
            return repository.listarResultadoArquivado(periodoId);
        }
        return calcularResultado(periodoId);
    }

    @Transactional
    public void encerrarPeriodo(UUID periodoId) {
        RankingRepository.PeriodoResultado periodo = repository.bloquearPeriodoResultado(periodoId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Período não encontrado"));
        if (periodo.encerradoEm() != null) {
            return;
        }
        repository.arquivarResultado(periodoId, calcularResultado(periodoId));
    }

    @Transactional
    public void reabrirPeriodo(UUID periodoId) {
        RankingRepository.PeriodoResultado periodo = repository.bloquearPeriodoResultado(periodoId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Período não encontrado"));
        if (periodo.encerradoEm() == null) {
            throw erro(HttpStatus.CONFLICT, "PERIODO_NAO_ENCERRADO", "O período não está encerrado");
        }
        repository.reabrirPeriodo(periodoId);
    }

    private List<ResultadoTrimestralResponse> calcularResultado(UUID periodoId) {
        LocalDate hoje = LocalDate.now(FUSO_RECIFE);
        int frequenciaMinima = parametro("FREQUENCIA_MINIMA_PREMIO_PCT", 80);
        var faltasNasUltimasTres = repository.listarAlunosComFaltaNasUltimasTres(periodoId, hoje);
        int premiados = 0;
        var resultado = new ArrayList<ResultadoTrimestralResponse>();
        for (var linha : repository.listarResultadoAtual(periodoId)) {
            BigDecimal percentual = linha.percentualFrequencia();
            boolean faltaNasUltimasTres = faltasNasUltimasTres.contains(linha.alunoId());
            boolean semFrequencia = percentual == null;
            boolean elegivel = !semFrequencia
                    && percentual.compareTo(BigDecimal.valueOf(frequenciaMinima)) >= 0
                    && !faltaNasUltimasTres;
            String motivo = semFrequencia ? "SEM_FREQUENCIA"
                    : percentual.compareTo(BigDecimal.valueOf(frequenciaMinima)) < 0
                            ? "FREQUENCIA_BAIXA"
                    : faltaNasUltimasTres ? "FALTA_NAS_3_ULTIMAS" : null;
            boolean premiado = elegivel && premiados < 3;
            if (premiado) {
                premiados++;
            }
            resultado.add(new ResultadoTrimestralResponse(
                    linha.alunoId(),
                    linha.nomeUsuario(),
                    linha.posicao(),
                    linha.pontos(),
                    linha.presencas(),
                    percentual,
                    elegivel,
                    motivo,
                    premiado));
        }
        return List.copyOf(resultado);
    }

    private RankingResponse ranking(TipoRanking tipo, String escopo, EscopoRanking escopoPadrao) {
        EscopoRanking escopoValido = escopo(escopo, escopoPadrao);
        LocalDate hoje = LocalDate.now(FUSO_RECIFE);
        Periodo periodo = trimestreAtual(hoje);
        List<RankingResponse.Item> itens = repository.listarRanking(
                        tipo, escopoValido, periodo.id(), hoje).stream()
                .map(item -> new RankingResponse.Item(
                        item.posicao(),
                        item.alunoId(),
                        item.nomeUsuario(),
                        item.fotoUrl(),
                        item.backgroundUrl(),
                        tipo == TipoRanking.DRACMAS && item.inativo() ? null : item.valor(),
                        item.posicao() != null && item.posicao() <= 3,
                        item.inativo()))
                .toList();
        return new RankingResponse(
                tipo,
                escopoValido,
                new RankingResponse.Periodo(
                        periodo.id(), periodo.rotulo(), periodo.dataInicio(), periodo.dataFim()),
                OffsetDateTime.now(FUSO_RECIFE),
                itens);
    }

    private Integer posicao(List<LinhaRanking> ranking, UUID alunoId) {
        return ranking.stream()
                .filter(item -> item.alunoId().equals(alunoId) && !item.inativo() && item.posicao() != null)
                .map(LinhaRanking::posicao)
                .findFirst()
                .orElse(null);
    }

    private Periodo trimestreAtual(LocalDate hoje) {
        return repository.buscarTrimestreAtual(hoje)
                .orElseThrow(() -> erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                        "Não existe período para a data atual"));
    }

    private EscopoRanking escopo(String valor, EscopoRanking padrao) {
        if (valor == null || valor.isBlank()) {
            return padrao;
        }
        try {
            return EscopoRanking.valueOf(valor.toUpperCase(java.util.Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O escopo informado é inválido");
        }
    }

    private int parametro(String chave, int padrao) {
        return parametros == null ? padrao : parametros.obter(chave);
    }

    private static ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }

    public record PosicoesPerfil(Integer dracmas, Integer desempenho) {
    }
}
