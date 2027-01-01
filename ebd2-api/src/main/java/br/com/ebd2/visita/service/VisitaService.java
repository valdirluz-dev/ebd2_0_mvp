package br.com.ebd2.visita.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.service.NotificacaoService;
import br.com.ebd2.usuario.dto.CriarAlunoRequest;
import br.com.ebd2.usuario.dto.PaginaResponse;
import br.com.ebd2.usuario.service.UsuarioService;
import br.com.ebd2.visita.dto.AjusteDracmasRequest;
import br.com.ebd2.visita.dto.DracmaResponse;
import br.com.ebd2.visita.dto.ExtratoDracmaResponse;
import br.com.ebd2.visita.dto.LancarDracmasRequest;
import br.com.ebd2.visita.dto.NovoVisitanteRequest;
import br.com.ebd2.visita.dto.RegistrarVisitaRequest;
import br.com.ebd2.visita.dto.SaldoInicialRequest;
import br.com.ebd2.visita.dto.SaldoResponse;
import br.com.ebd2.visita.dto.VisitaResponse;
import br.com.ebd2.visita.dto.VisitanteDecisaoResponse;
import br.com.ebd2.visita.dto.VisitanteResponse;
import br.com.ebd2.visita.repository.VisitaRepository;
import br.com.ebd2.visita.repository.VisitaRepository.Aula;
import br.com.ebd2.visita.repository.VisitaRepository.Periodo;
import br.com.ebd2.visita.repository.VisitaRepository.Visitante;
import br.com.ebd2.visita.repository.VisitaRepository.VisitanteDecisao;
import br.com.ebd2.visita.repository.VisitaRepository.VisitanteTrimestre;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.badge.service.BadgeAutomaticoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VisitaService {
    private static final ZoneId ZONA_RECIFE = ZoneId.of("America/Recife");

    private final VisitaRepository repository;
    private final UsuarioService usuarios;
    private final NotificacaoService notificacoes;
    private final ParametroService parametros;
    private final BadgeAutomaticoService badges;

    public VisitaService(VisitaRepository repository, UsuarioService usuarios,
            NotificacaoService notificacoes) {
        this(repository, usuarios, notificacoes, null, null);
    }

    @Autowired
    public VisitaService(VisitaRepository repository, UsuarioService usuarios,
            NotificacaoService notificacoes, ParametroService parametros,
            BadgeAutomaticoService badges) {
        this.repository = repository;
        this.usuarios = usuarios;
        this.notificacoes = notificacoes;
        this.parametros = parametros;
        this.badges = badges;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<VisitanteResponse> listarVisitantes(int pagina, int tamanho) {
        validarPaginacao(pagina, tamanho);
        Periodo trimestre = trimestreAtual();
        long total = repository.contarVisitantes();
        List<VisitanteResponse> visitantes = repository.listarVisitantes(
                trimestre, tamanho, (long) pagina * tamanho);
        return pagina(visitantes, pagina, tamanho, total);
    }

    @Transactional
    public VisitaResponse registrarVisita(RegistrarVisitaRequest request) {
        if (request == null || request.aulaId() == null || request.alunoId() == null
                || (request.visitanteId() == null) == (request.novoVisitante() == null)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Informe aulaId, alunoId e exatamente um visitanteId ou novoVisitante");
        }
        if (!repository.alunoAtivo(request.alunoId())) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "Informe um aluno ativo");
        }
        Aula aula = repository.buscarAula(request.aulaId())
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aula não encontrada"));
        if (!"ATIVA".equals(aula.status())) {
            throw erro(HttpStatus.CONFLICT, "AULA_CANCELADA", "A aula está cancelada");
        }
        if (aula.trimestreId() == null) {
            throw erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                    "Não existe período para a data da aula");
        }

        Visitante visitante = buscarOuCriarVisitante(request);
        if (repository.existeVisita(visitante.id(), aula.id())) {
            throw erro(HttpStatus.CONFLICT, "VISITA_DUPLICADA", "A visita já foi registrada nesta aula");
        }

        VisitanteTrimestre trimestreVisitante = repository
                .bloquearVisitanteTrimestre(visitante.id(), aula.trimestreId()).orElse(null);
        boolean creditouDracmas = trimestreVisitante == null;
        UUID decisaoId = trimestreVisitante == null
                ? repository.criarVisitanteTrimestre(visitante.id(), aula.trimestreId(),
                        request.alunoId(), visitante.convertido())
                : trimestreVisitante.id();
        int dracmas = 0;
        if (creditouDracmas) {
            dracmas = visitante.convertido()
                    ? parametro("DRACMAS_VISITANTE_CONVERTIDO", 8)
                    : parametro("DRACMAS_VISITANTE_NAO_CONVERTIDO", 10);
            repository.inserirLancamento(request.alunoId(), "VISITANTE", dracmas, null,
                    true, aula.trimestreId(), decisaoId);
            String descricao = visitante.convertido()
                    ? "visitante convertido" : "visitante não convertido";
            notificacoes.notificar(request.alunoId(), "VISITANTE", "Dracmas por visitante",
                    valorComSinal(dracmas) + ": " + descricao, "VISITANTE", decisaoId);
        }

        UUID visitaId = repository.criarVisita(visitante.id(), aula.trimestreId(), aula.id());
        int visitas = repository.contarVisitas(visitante.id(),
                repository.buscarTrimestre(aula.trimestreId()).orElseThrow());
        String decisao = trimestreVisitante == null ? null : trimestreVisitante.decisao();
        if (visitas >= parametro("VISITAS_PARA_DECISAO", 3) && decisao == null) {
            repository.marcarDecisaoPendente(decisaoId);
            decisao = "PENDENTE";
            UUID professorId = repository.buscarProfessorId()
                    .orElseThrow(() -> new IllegalStateException("Professor não encontrado"));
            notificacoes.notificar(professorId, "VISITANTE", "Decisão de visitante pendente",
                    "O visitante atingiu " + visitas + " visitas e aguarda sua decisão.",
                    "VISITANTE", decisaoId);
        }
        if (badges != null) {
            badges.avaliarAcimaDaMedia(request.alunoId());
        }
        return new VisitaResponse(visitaId, creditouDracmas, dracmas, visitas,
                "PENDENTE".equals(decisao) ? decisaoId : null);
    }

    @Transactional
    public void atualizarVisitante(UUID visitanteId, boolean convertido) {
        if (repository.bloquearVisitante(visitanteId).isEmpty()) {
            throw naoEncontrado("Visitante");
        }
        repository.atualizarConvertido(visitanteId, convertido);
    }

    @Transactional(readOnly = true)
    public List<VisitanteDecisaoResponse> listarDecisoesPendentes() {
        return repository.listarDecisoesPendentes();
    }

    @Transactional
    public void aprovarVisitante(UUID decisaoId, CriarAlunoRequest request) {
        VisitanteDecisao decisao = exigirDecisaoPendente(decisaoId);
        var aluno = usuarios.criarAluno(request);
        repository.aprovarVisitante(decisao.visitanteId(), aluno.id());
        repository.finalizarDecisao(decisaoId, "APROVADO");
    }

    @Transactional
    public void manterVisitante(UUID decisaoId) {
        exigirDecisaoPendente(decisaoId);
        repository.finalizarDecisao(decisaoId, "MANTIDO");
    }

    @Transactional(readOnly = true)
    public SaldoResponse buscarSaldo(UUID alunoId) {
        return repository.buscarSaldo(alunoId).orElseThrow(() -> naoEncontrado("Aluno"));
    }

    @Transactional(readOnly = true)
    public PaginaResponse<ExtratoDracmaResponse> listarExtrato(
            UUID alunoId, UUID periodoId, int pagina, int tamanho) {
        validarPaginacao(pagina, tamanho);
        if (repository.buscarSaldo(alunoId).isEmpty()) {
            throw naoEncontrado("Aluno");
        }
        if (periodoId != null && repository.buscarTrimestre(periodoId).isEmpty()) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O período informado não é um trimestre válido");
        }
        long total = repository.contarExtrato(alunoId, periodoId);
        List<ExtratoDracmaResponse> itens = repository.listarExtrato(
                alunoId, periodoId, tamanho, (long) pagina * tamanho);
        return pagina(itens, pagina, tamanho, total);
    }

    @Transactional
    public void lancarDracmas(UUID alunoId, LancarDracmasRequest request) {
        validarTipoDracmas(request.tipo());
        Periodo trimestre = trimestreAtualObrigatorio();
        repository.bloquearAluno(alunoId).orElseThrow(() -> naoEncontrado("Aluno"));
        if ("EXTRA".equals(request.tipo())) {
            validarLimiteExtra(alunoId, request.valor(), trimestre);
        }
        UUID lancamentoId = repository.inserirLancamento(alunoId, request.tipo(), request.valor(),
                request.motivo().strip(), false, trimestre.id(), null);
        notificacoes.notificar(alunoId, "DRACMAS", "Dracmas recebidas",
                valorComSinal(request.valor()) + ": " + request.motivo().strip(),
                "DRACMAS", lancamentoId);
    }

    @Transactional(readOnly = true)
    public DracmaResponse extrasRestantes(UUID alunoId) {
        if (repository.buscarSaldo(alunoId).isEmpty()) {
            throw naoEncontrado("Aluno");
        }
        int limiteExtras = parametro("LIMITE_EXTRAS_TOP3_TRIMESTRE", 20);
        Periodo trimestre = trimestreAtual();
        if (trimestre == null) {
            boolean noTop3 = repository.estaNoTop3(alunoId);
            return new DracmaResponse(noTop3, limiteExtras,
                    0, noTop3 ? limiteExtras : null);
        }
        int concedidos = repository.extrasConcedidos(alunoId, trimestre.id());
        boolean noTop3 = repository.estaNoTop3(alunoId);
        return new DracmaResponse(noTop3, limiteExtras,
                concedidos, noTop3 ? Math.max(0, limiteExtras - concedidos) : null);
    }

    @Transactional
    public void lancarSaldoInicial(UUID alunoId, SaldoInicialRequest request) {
        var aluno = repository.bloquearAluno(alunoId).orElseThrow(() -> naoEncontrado("Aluno"));
        if (repository.possuiSaldoInicial(alunoId) && !Boolean.TRUE.equals(request.confirmar())) {
            throw erro(HttpStatus.CONFLICT, "SALDO_INICIAL_JA_LANCADO",
                    "O saldo inicial já foi lançado; confirme para lançar outro");
        }
        Periodo trimestre = trimestreAtualObrigatorio();
        UUID lancamentoId = repository.inserirLancamento(aluno.id(), "SALDO_INICIAL", request.valor(),
                null, false, trimestre.id(), null);
        notificacoes.notificar(aluno.id(), "DRACMAS", "Saldo inicial",
                valorComSinal(request.valor()) + ": saldo inicial", "DRACMAS", lancamentoId);
    }

    @Transactional
    public void ajustarSaldo(UUID alunoId, AjusteDracmasRequest request) {
        Periodo trimestre = trimestreAtualObrigatorio();
        var aluno = repository.bloquearAluno(alunoId).orElseThrow(() -> naoEncontrado("Aluno"));
        UUID lancamentoId = repository.inserirLancamento(aluno.id(), "AJUSTE", request.valor(),
                request.motivo().strip(), false, trimestre.id(), null);
        notificacoes.notificar(aluno.id(), "DRACMAS", "Dracmas adicionadas",
                valorComSinal(request.valor()) + ": " + request.motivo().strip(),
                "DRACMAS", lancamentoId);
    }

    @Transactional
    public void removerDracmas(UUID alunoId, AjusteDracmasRequest request) {
        Periodo trimestre = trimestreAtualObrigatorio();
        var aluno = repository.bloquearAluno(alunoId).orElseThrow(() -> naoEncontrado("Aluno"));
        if (request.valor() > aluno.saldo()) {
            throw new ErroApiException(HttpStatus.CONFLICT, "SALDO_INSUFICIENTE",
                    "Saldo insuficiente: o aluno possui " + aluno.saldo() + " dracmas");
        }
        UUID lancamentoId = repository.inserirLancamento(aluno.id(), "AJUSTE", -request.valor(),
                request.motivo().strip(), false, trimestre.id(), null);
        notificacoes.notificar(aluno.id(), "DRACMAS", "Dracmas removidas",
                valorComSinal(-request.valor()) + ": " + request.motivo().strip(),
                "DRACMAS", lancamentoId);
    }

    private Visitante buscarOuCriarVisitante(RegistrarVisitaRequest request) {
        if (request.visitanteId() != null) {
            return repository.bloquearVisitante(request.visitanteId())
                    .orElseThrow(() -> naoEncontrado("Visitante"));
        }
        NovoVisitanteRequest novo = request.novoVisitante();
        UUID id = repository.criarVisitante(novo.nome().strip(), novo.convertido());
        return repository.bloquearVisitante(id)
                .orElseThrow(() -> erro(HttpStatus.INTERNAL_SERVER_ERROR,
                        "ERRO_INTERNO", "Não foi possível carregar o visitante criado"));
    }

    private VisitanteDecisao exigirDecisaoPendente(UUID decisaoId) {
        VisitanteDecisao decisao = repository.bloquearDecisao(decisaoId)
                .orElseThrow(() -> naoEncontrado("Decisão de visitante"));
        if (!"PENDENTE".equals(decisao.decisao())) {
            throw erro(HttpStatus.CONFLICT, "DECISAO_JA_REALIZADA",
                    "A decisão do visitante já foi encerrada");
        }
        return decisao;
    }

    private void validarLimiteExtra(UUID alunoId, int valor, Periodo trimestre) {
        if (!repository.estaNoTop3(alunoId)) {
            return;
        }
        int limiteExtras = parametro("LIMITE_EXTRAS_TOP3_TRIMESTRE", 20);
        int concedidos = repository.extrasConcedidos(alunoId, trimestre.id());
        int restantes = Math.max(0, limiteExtras - concedidos);
        if (valor > restantes) {
            throw new ErroApiException(HttpStatus.CONFLICT, "LIMITE_EXTRAS_EXCEDIDO",
                    "O valor excede o limite de extras restante no trimestre",
                    Map.of("limite", limiteExtras,
                            "concedidos", concedidos, "extrasRestantes", restantes));
        }
    }

    private int parametro(String chave, int padrao) {
        return parametros == null ? padrao : parametros.obter(chave);
    }

    private Periodo trimestreAtualObrigatorio() {
        Periodo trimestre = trimestreAtual();
        if (trimestre == null) {
            throw erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                    "Não existe período para a data de hoje");
        }
        return trimestre;
    }

    private Periodo trimestreAtual() {
        return repository.buscarTrimestre(LocalDate.now(ZONA_RECIFE)).orElse(null);
    }

    private void validarTipoDracmas(String tipo) {
        if (!"EXTRA".equals(tipo) && !"DESAFIO".equals(tipo)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O tipo deve ser EXTRA ou DESAFIO");
        }
    }

    private String valorComSinal(int valor) {
        return valor > 0 ? "+" + valor : Integer.toString(valor);
    }

    private void validarPaginacao(int pagina, int tamanho) {
        if (pagina < 0 || tamanho < 1 || tamanho > 100) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A paginação solicitada é inválida");
        }
    }

    private <T> PaginaResponse<T> pagina(List<T> itens, int pagina, int tamanho, long total) {
        int paginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaResponse<>(itens, pagina, tamanho, total, paginas);
    }

    private ErroApiException naoEncontrado(String tipo) {
        return erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", tipo + " não encontrado");
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem, Map.of());
    }
}
