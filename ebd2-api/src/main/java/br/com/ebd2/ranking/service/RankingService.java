package br.com.ebd2.ranking.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.badge.service.BadgeService;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.ranking.EscopoRanking;
import br.com.ebd2.ranking.TipoRanking;
import br.com.ebd2.ranking.dto.DesempenhoResponse;
import br.com.ebd2.ranking.dto.EncerrarPeriodoResponse;
import br.com.ebd2.ranking.dto.RankingResponse;
import br.com.ebd2.ranking.dto.ResultadoTrimestralResponse;
import br.com.ebd2.ranking.repository.RankingRepository;
import br.com.ebd2.ranking.repository.RankingRepository.AulaFrequencia;
import br.com.ebd2.ranking.repository.RankingRepository.FrequenciaTrimestre;
import br.com.ebd2.ranking.repository.RankingRepository.LinhaRanking;
import br.com.ebd2.ranking.repository.RankingRepository.Periodo;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.repository.MensagemSugestaoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RankingService {

    private static final ZoneId FUSO_RECIFE = ZoneId.of("America/Recife");

    private final RankingRepository repository;
    private final ParametroService parametros;
    private final MensagemSugestaoRepository mensagensSugestao;
    private final BadgeService badges;

    public RankingService(RankingRepository repository) {
        this(repository, null, null, null);
    }

    public RankingService(RankingRepository repository, ParametroService parametros) {
        this(repository, parametros, null, null);
    }

    @Autowired
    public RankingService(RankingRepository repository, ParametroService parametros,
            MensagemSugestaoRepository mensagensSugestao, BadgeService badges) {
        this.repository = repository;
        this.parametros = parametros;
        this.mensagensSugestao = mensagensSugestao;
        this.badges = badges;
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
        int frequenciaMinima = parametro("FREQUENCIA_MINIMA_PREMIO_PCT");
        LocalDate hoje = LocalDate.now(FUSO_RECIFE);
        Periodo periodoAtual = repository.buscarTrimestreAtual(hoje).orElse(null);
        if (escopoValido == EscopoRanking.TRIMESTRE_ATUAL && periodoAtual == null) {
            throw erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                    "Não existe período para a data atual");
        }
        if (!repository.alunoExiste(alunoId)) {
            throw erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aluno não encontrado");
        }

        UUID trimestreElegibilidade = periodoAtual == null ? null : periodoAtual.id();
        List<LinhaRanking> ranking = repository.listarRanking(
                TipoRanking.DESEMPENHO, escopoValido, trimestreElegibilidade, hoje);
        LinhaRanking linha = ranking.stream()
                .filter(item -> item.alunoId().equals(alunoId))
                .findFirst().orElse(null);
        FrequenciaTrimestre frequencia = trimestreElegibilidade == null
                ? null
                : repository.buscarFrequenciaTrimestre(alunoId, trimestreElegibilidade)
                .orElse(null);
        List<AulaFrequencia> aulas = trimestreElegibilidade == null
                ? List.of()
                : repository.listarUltimasAulas(alunoId, trimestreElegibilidade, hoje);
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

        UUID trimestreCriterios = escopoValido == EscopoRanking.TRIMESTRE_ATUAL
                ? trimestreElegibilidade : null;
        List<RankingRepository.PontosGrupo> pontos = repository.listarPontosPorGrupo(
                alunoId, trimestreCriterios);
        boolean temLancamentos = repository.existeLancamentoNaEscala(trimestreCriterios);

        List<DesempenhoResponse.CriterioDesempenho> criterios = new ArrayList<>();
        List<CriterioGrupo> pontosFortes = new ArrayList<>();
        List<CriterioGrupo> pontosAMelhorar = new ArrayList<>();
        CriterioGrupo maiorDistancia = null;
        BigDecimal maiorDistanciaValor = null;
        for (RankingRepository.PontosGrupo ponto : pontos) {
            CriterioGrupo grupo = CriterioGrupo.valueOf(ponto.grupo());
            DesempenhoResponse.Situacao situacao;
            BigDecimal distancia = null;
            if (ponto.mediaTurma() == null
                    || ponto.mediaTurma().compareTo(BigDecimal.ZERO) == 0) {
                situacao = DesempenhoResponse.Situacao.IGNORADO;
            } else if (BigDecimal.valueOf(ponto.pontosAluno())
                    .compareTo(ponto.mediaTurma()) > 0) {
                situacao = DesempenhoResponse.Situacao.ACIMA;
                pontosFortes.add(grupo);
            } else if (BigDecimal.valueOf(ponto.pontosAluno())
                    .compareTo(ponto.mediaTurma()) < 0) {
                situacao = DesempenhoResponse.Situacao.ABAIXO;
                pontosAMelhorar.add(grupo);
                distancia = ponto.mediaTurma().subtract(BigDecimal.valueOf(ponto.pontosAluno()))
                        .divide(ponto.mediaTurma(), 2, RoundingMode.HALF_UP)
                        .multiply(BigDecimal.valueOf(100))
                        .setScale(2, RoundingMode.HALF_UP);
                if (maiorDistanciaValor == null
                        || distancia.compareTo(maiorDistanciaValor) > 0
                        || (distancia.compareTo(maiorDistanciaValor) == 0
                                && prioridadeGrupo(grupo) < prioridadeGrupo(maiorDistancia))) {
                    maiorDistanciaValor = distancia;
                    maiorDistancia = grupo;
                }
            } else {
                situacao = DesempenhoResponse.Situacao.IGUAL;
            }
            criterios.add(new DesempenhoResponse.CriterioDesempenho(
                    grupo,
                    ponto.pontosAluno(),
                    ponto.mediaTurma(),
                    situacao,
                    distancia));
        }

        boolean temGrupoComMediaPositiva = criterios.stream()
                .anyMatch(item -> item.mediaTurma() != null
                        && item.mediaTurma().compareTo(BigDecimal.ZERO) > 0);
        boolean acimaDaMediaEmTodos = temLancamentos
                && temGrupoComMediaPositiva
                && criterios.size() == 7
                && criterios.stream()
                        .allMatch(item -> item.situacao() == DesempenhoResponse.Situacao.IGNORADO
                                || item.situacao() == DesempenhoResponse.Situacao.ACIMA);

        DesempenhoResponse.Sugestao sugestao = null;
        if (mensagensSugestao != null) {
            if (acimaDaMediaEmTodos) {
                String texto = mensagensSugestao.buscarTextoAtivoAleatorio(
                        CasoSugestao.ACIMA_MEDIA, null).orElse(null);
                if (texto != null) {
                    sugestao = new DesempenhoResponse.Sugestao(
                            CasoSugestao.ACIMA_MEDIA, null, texto);
                }
            } else if (maiorDistancia != null) {
                String texto = mensagensSugestao.buscarTextoAtivoAleatorio(
                        CasoSugestao.ABAIXO_MEDIA, maiorDistancia).orElse(null);
                if (texto != null) {
                    sugestao = new DesempenhoResponse.Sugestao(
                            CasoSugestao.ABAIXO_MEDIA, maiorDistancia, texto);
                }
            }
        }

        return new DesempenhoResponse(
                escopoValido,
                escopoValido == EscopoRanking.GERAL || periodoAtual == null
                        ? null
                        : new DesempenhoResponse.Periodo(periodoAtual.id(), periodoAtual.rotulo()),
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
                        motivo),
                criterios,
                pontosFortes,
                pontosAMelhorar,
                acimaDaMediaEmTodos,
                sugestao);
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
    public EncerrarPeriodoResponse encerrarPeriodo(UUID periodoId) {
        RankingRepository.PeriodoResultado periodo = repository.bloquearPeriodoResultado(periodoId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Período não encontrado"));
        if (periodo.encerradoEm() != null) {
            return new EncerrarPeriodoResponse(List.of());
        }
        repository.arquivarResultado(periodoId, calcularResultado(periodoId));
        return concederBadgesEncerramento(periodoId);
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
        int frequenciaMinima = parametro("FREQUENCIA_MINIMA_PREMIO_PCT");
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

    private EncerrarPeriodoResponse concederBadgesEncerramento(UUID periodoId) {
        Map<UUID, BadgeConcedidoBuilder> concedidos = new LinkedHashMap<>();
        for (var aluno : repository.listarAlunosParaBadgesEncerramento(periodoId)) {
            if (aluno.cemPorCento()) {
                badges.concederAutomaticoSeNovo(aluno.alunoId(), "CEM_POR_CENTO_PRESENCA")
                        .ifPresent(nome -> concedidos.computeIfAbsent(
                                aluno.alunoId(), id -> new BadgeConcedidoBuilder(aluno.nomeUsuario()))
                                .badges().add(nome));
            }
            if (aluno.alunoModelo()) {
                badges.concederAutomaticoSeNovo(aluno.alunoId(), "ALUNO_MODELO")
                        .ifPresent(nome -> concedidos.computeIfAbsent(
                                aluno.alunoId(), id -> new BadgeConcedidoBuilder(aluno.nomeUsuario()))
                                .badges().add(nome));
            }
        }
        return new EncerrarPeriodoResponse(concedidos.entrySet().stream()
                .map(entry -> new EncerrarPeriodoResponse.BadgeConcedido(
                        entry.getKey(), entry.getValue().nomeUsuario(), List.copyOf(entry.getValue().badges())))
                .toList());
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

    private static int prioridadeGrupo(CriterioGrupo grupo) {
        if (grupo == null) {
            return Integer.MAX_VALUE;
        }
        return switch (grupo) {
            case PRESENCA -> 0;
            case BIBLIA -> 1;
            case PERGUNTAS -> 2;
            case INTERACAO -> 3;
            case PONTUALIDADE -> 4;
            case AULA_MINISTRADA -> 5;
            case VISITANTES -> 6;
        };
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

    private int parametro(String chave) {
        return parametros == null ? ParametroService.padrao(chave) : parametros.obter(chave);
    }

    private static ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }

    public record PosicoesPerfil(Integer dracmas, Integer desempenho) {
    }

    private static final class BadgeConcedidoBuilder {
        private final String nomeUsuario;
        private final List<String> badges = new ArrayList<>();

        private BadgeConcedidoBuilder(String nomeUsuario) {
            this.nomeUsuario = nomeUsuario;
        }

        private String nomeUsuario() {
            return nomeUsuario;
        }

        private List<String> badges() {
            return badges;
        }
    }
}
