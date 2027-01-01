package br.com.ebd2.frequencia.service;

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import br.com.ebd2.frequencia.dto.AtualizarFrequenciasRequest;
import br.com.ebd2.frequencia.dto.AtualizarCriterioRequest;
import br.com.ebd2.frequencia.dto.CriterioResponse;
import br.com.ebd2.frequencia.dto.CriteriosAnterioresResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAulaResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAlunoResponse;
import br.com.ebd2.frequencia.dto.LancarCriteriosRequest;
import br.com.ebd2.frequencia.repository.FrequenciaRepository;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Aula;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Criterio;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Frequencia;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.badge.service.BadgeAutomaticoService;
import br.com.ebd2.notificacao.service.NotificacaoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FrequenciaService {

    private static final Set<String> SITUACOES = Set.of("P", "F", "FJ");
    private static final Set<String> PONTUALIDADES = Set.of("PONTUALIDADE_CULTO", "PONTUALIDADE_AULA");

    private final FrequenciaRepository repository;
    private final NotificacaoService notificacoes;
    private final BadgeAutomaticoService badges;

    public FrequenciaService(FrequenciaRepository repository, NotificacaoService notificacoes) {
        this(repository, notificacoes, null);
    }

    @Autowired
    public FrequenciaService(FrequenciaRepository repository, NotificacaoService notificacoes,
            BadgeAutomaticoService badges) {
        this.repository = repository;
        this.notificacoes = notificacoes;
        this.badges = badges;
    }

    @Transactional(readOnly = true)
    public List<FrequenciaAulaResponse> listarFrequencias(UUID aulaId) {
        validarAulaAtiva(buscarAula(aulaId));
        return repository.listarFrequenciasAula(aulaId);
    }

    @Transactional
    public void atualizarFrequencias(UUID aulaId, AtualizarFrequenciasRequest request) {
        validarLoteFrequencias(request);
        Aula aula = validarAulaAtiva(repository.bloquearAula(aulaId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aula não encontrada")));
        if (aula.trimestreId() == null) {
            throw erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                    "Não existe período para a data da aula");
        }

        Set<UUID> alunosSolicitados = request.itens().stream()
                .map(AtualizarFrequenciasRequest.Item::alunoId)
                .collect(Collectors.toSet());
        validarAlunosAtivos(alunosSolicitados);

        Map<UUID, Long> liquidoPorAluno = new LinkedHashMap<>();
        for (var item : request.itens()) {
            Frequencia anterior = repository.buscarFrequencia(aulaId, item.alunoId()).orElse(null);
            String situacaoAnterior = anterior == null ? null : anterior.situacao();
            if (item.situacao().equals(situacaoAnterior)) {
                continue;
            }
            if (anterior == null) {
                repository.inserirFrequencia(UUID.randomUUID(), aulaId, item.alunoId(), item.situacao());
            } else {
                repository.atualizarFrequencia(aulaId, item.alunoId(), item.situacao());
            }
            if ("P".equals(situacaoAnterior) && !"P".equals(item.situacao())
                    && !Boolean.TRUE.equals(item.semAjusteDeDracmas())) {
                for (var saldo : repository.listarSaldosCriterios(aulaId, item.alunoId())) {
                    repository.inserirAjusteReversaoPresenca(item.alunoId(),
                            Math.toIntExact(-saldo.liquido()), saldo.criterioId(), aulaId, aula.trimestreId());
                    liquidoPorAluno.merge(item.alunoId(), -saldo.liquido(), Long::sum);
                }
            } else if ("P".equals(item.situacao()) && !"P".equals(situacaoAnterior)) {
                Criterio presenca = repository.buscarCriterioAtivo("PRESENCA")
                        .orElseThrow(() -> erro(HttpStatus.INTERNAL_SERVER_ERROR, "ERRO_INTERNO",
                                "O critério de presença não está configurado"));
                if (repository.existePresencaLancada(aulaId, item.alunoId())) {
                    if (repository.saldoCriterio(aulaId, item.alunoId(), presenca.id()) <= 0) {
                        int valorOriginal = repository.buscarValorLancamentoOriginal(
                                aulaId, item.alunoId(), presenca.id()).orElse(presenca.dracmas());
                        repository.inserirLancamento(item.alunoId(), "AJUSTE", valorOriginal,
                                "Presença restabelecida", presenca.id(), aulaId, aula.trimestreId());
                        liquidoPorAluno.merge(item.alunoId(), (long) valorOriginal, Long::sum);
                    }
                } else {
                    repository.inserirLancamento(item.alunoId(), "CRITERIO", presenca.dracmas(),
                            null, presenca.id(), aulaId, aula.trimestreId());
                    liquidoPorAluno.merge(item.alunoId(), (long) presenca.dracmas(), Long::sum);
                }
                if (situacaoAnterior != null) {
                    for (var criterio : repository.listarCriteriosRevertidos(aulaId, item.alunoId())) {
                        if (!criterio.criterioId().equals(presenca.id())) {
                            repository.inserirLancamento(item.alunoId(), "AJUSTE", Math.toIntExact(criterio.liquido()),
                                    "Critério restabelecido", criterio.criterioId(), aulaId, aula.trimestreId());
                            liquidoPorAluno.merge(item.alunoId(), criterio.liquido(), Long::sum);
                        }
                    }
                }
            }
        }
        notificarLiquidoPorAluno(liquidoPorAluno, aulaId);
        repository.alunoPresencaUnica(aulaId)
                .ifPresent(alunoIdUnico -> badgesConceder(alunoIdUnico, "PRESENCA_UNICA"));
        avaliarAcimaDaMediaTodos();
    }

    @Transactional(readOnly = true)
    public List<FrequenciaAlunoResponse> listarHistorico(UUID alunoId, UUID periodoId, String situacao) {
        if (situacao != null && !SITUACOES.contains(situacao)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A situação deve ser P, F ou FJ");
        }
        return repository.listarHistorico(alunoId, periodoId, situacao);
    }

    @Transactional(readOnly = true)
    public List<CriterioResponse> listarCriterios() {
        return repository.listarCriterios();
    }

    @Transactional(readOnly = true)
    public List<CriterioResponse> listarCriterios(boolean incluirInativos) {
        if (incluirInativos && !professorAtual()) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Acesso não permitido");
        }
        return repository.listarCriterios(incluirInativos);
    }

    @Transactional
    public CriterioResponse atualizarCriterio(UUID id, AtualizarCriterioRequest request) {
        if (request == null || request.dracmas() == null || request.dracmas() < 1) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Os dracmas devem ser maior ou igual a 1");
        }
        FrequenciaRepository.CriterioEdicao criterio = repository.buscarCriterioParaEdicao(id)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                        "Critério não encontrado"));
        boolean ativo = request.ativo() == null ? criterio.ativo() : request.ativo();
        if ("PRESENCA".equals(criterio.codigo()) && !ativo) {
            throw erro(HttpStatus.CONFLICT, "CRITERIO_OBRIGATORIO",
                    "O critério de presença não pode ser desativado");
        }
        repository.atualizarCriterio(id, request.dracmas(), ativo);
        return repository.buscarCriterio(id)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                        "Critério não encontrado"));
    }

    @Transactional
    public void lancarCriterios(UUID aulaId, LancarCriteriosRequest request) {
        validarLoteCriterios(request);
        Aula aula = validarAulaAtiva(repository.bloquearAula(aulaId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aula não encontrada")));
        if (aula.trimestreId() == null) {
            throw erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                    "Não existe período para a data da aula");
        }

        Set<UUID> alunosSolicitados = request.lancamentos().stream()
                .map(LancarCriteriosRequest.Lancamento::alunoId)
                .collect(Collectors.toSet());
        validarAlunosAtivos(alunosSolicitados);

        Map<String, Criterio> criterios = request.lancamentos().stream()
                .map(LancarCriteriosRequest.Lancamento::criterio)
                .distinct()
                .map(codigo -> repository.buscarCriterioAtivo(codigo)
                        .orElseThrow(() -> erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                                "O critério informado é inválido ou está inativo")))
                .collect(Collectors.toMap(Criterio::codigo, Function.identity()));

        Set<String> lancamentosLote = new HashSet<>();
        Set<UUID> alunosComPontualidade = new HashSet<>();
        for (var lancamento : request.lancamentos()) {
            Criterio criterio = criterios.get(lancamento.criterio());
            if ("PRESENCA".equals(criterio.codigo())) {
                throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                        "A presença deve ser registrada pela frequência");
            }
            String chave = lancamento.alunoId() + ":" + criterio.id();
            if (!lancamentosLote.add(chave)
                    || repository.existeCriterioLancado(aulaId, lancamento.alunoId(), criterio.id())) {
                throw erro(HttpStatus.CONFLICT, "CRITERIO_DUPLICADO", "Critério já lançado para esta aula");
            }
            if (PONTUALIDADES.contains(criterio.codigo())) {
                if (!alunosComPontualidade.add(lancamento.alunoId())
                        || repository.existePontualidadeLancada(aulaId, lancamento.alunoId())) {
                    throw erro(HttpStatus.CONFLICT, "CRITERIO_DUPLICADO",
                            "Só pode haver uma pontualidade por aluno e aula");
                }
            }
            Frequencia frequencia = repository.buscarFrequencia(aulaId, lancamento.alunoId()).orElse(null);
            if (frequencia == null || !"P".equals(frequencia.situacao())) {
                throw erro(HttpStatus.CONFLICT, "ALUNO_NAO_PRESENTE",
                        "O critério só pode ser lançado para aluno presente");
            }
        }

        for (var lancamento : request.lancamentos()) {
            Criterio criterio = criterios.get(lancamento.criterio());
            repository.inserirLancamento(lancamento.alunoId(), "CRITERIO", criterio.dracmas(),
                    null, criterio.id(), aulaId, aula.trimestreId());
            if ("AULA_MINISTRADA".equals(criterio.codigo())) {
                badgesConceder(lancamento.alunoId(), "PROFESSOR");
            }
        }

        Map<UUID, Long> liquidoPorAluno = new LinkedHashMap<>();
        for (var lancamento : request.lancamentos()) {
            Criterio criterio = criterios.get(lancamento.criterio());
            liquidoPorAluno.merge(lancamento.alunoId(), (long) criterio.dracmas(), Long::sum);
        }
        notificarLiquidoPorAluno(liquidoPorAluno, aulaId);
        avaliarAcimaDaMediaLancamentos(request);
    }

    @Transactional(readOnly = true)
    public List<CriteriosAnterioresResponse> listarCriteriosAulaAnterior(UUID aulaId) {
        validarAulaAtiva(buscarAula(aulaId));
        return repository.listarCriteriosAulaAnterior(aulaId);
    }

    private Aula buscarAula(UUID aulaId) {
        return repository.buscarAula(aulaId)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aula não encontrada"));
    }

    private Aula validarAulaAtiva(Aula aula) {
        if (!"ATIVA".equals(aula.status())) {
            throw erro(HttpStatus.CONFLICT, "AULA_CANCELADA", "A aula está cancelada");
        }
        return aula;
    }

    private void validarAlunosAtivos(Set<UUID> alunoIds) {
        Set<UUID> encontrados = Set.copyOf(repository.alunosAtivos(alunoIds));
        if (!encontrados.equals(alunoIds)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Informe somente alunos ativos");
        }
    }

    private void validarLoteFrequencias(AtualizarFrequenciasRequest request) {
        if (request == null || request.itens() == null || request.itens().isEmpty()
                || request.itens().size() > 100) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O lote deve conter de 1 a 100 frequências");
        }
        Set<UUID> alunos = new HashSet<>();
        for (var item : request.itens()) {
            if (item == null || item.alunoId() == null || item.situacao() == null
                    || !SITUACOES.contains(item.situacao())) {
                throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A frequência informada é inválida");
            }
            if (!alunos.add(item.alunoId())) {
                throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O lote não pode repetir alunoId");
            }
        }
    }

    private void validarLoteCriterios(LancarCriteriosRequest request) {
        if (request == null || request.lancamentos() == null || request.lancamentos().isEmpty()
                || request.lancamentos().size() > 200) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O lote deve conter de 1 a 200 critérios");
        }
        if (request.lancamentos().stream().anyMatch(item -> item == null
                || item.alunoId() == null || item.criterio() == null || item.criterio().isBlank())) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O lançamento de critério informado é inválido");
        }
    }

    private void notificarLiquidoPorAluno(Map<UUID, Long> liquidoPorAluno, UUID aulaId) {
        for (var entrada : liquidoPorAluno.entrySet()) {
            long liquido = entrada.getValue();
            if (liquido == 0) {
                continue;
            }
            String valorComSinal = liquido > 0 ? "+" + liquido : String.valueOf(liquido);
            notificacoes.notificar(
                    entrada.getKey(),
                    "DRACMAS",
                    "Dracmas atualizadas",
                    valorComSinal + ": dracmas atualizadas nesta aula",
                    "DRACMAS",
                    aulaId);
        }
    }

    private void badgesConceder(UUID alunoId, String codigo) {
        if (badges != null) {
            badges.concederPorCodigo(alunoId, codigo);
        }
    }

    private void avaliarAcimaDaMediaTodos() {
        if (badges == null) {
            return;
        }
        for (UUID alunoId : repository.todosAlunosAtivos()) {
            badges.avaliarAcimaDaMedia(alunoId);
        }
    }

    private void avaliarAcimaDaMediaLancamentos(LancarCriteriosRequest request) {
        if (badges == null) {
            return;
        }
        for (UUID alunoId : request.lancamentos().stream()
                .map(LancarCriteriosRequest.Lancamento::alunoId)
                .collect(Collectors.toSet())) {
            badges.avaliarAcimaDaMedia(alunoId);
        }
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }

    private boolean professorAtual() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        return usuario != null && "PROFESSOR".equals(usuario.perfil());
    }
}
