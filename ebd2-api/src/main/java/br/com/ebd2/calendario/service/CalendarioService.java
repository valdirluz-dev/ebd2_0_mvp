package br.com.ebd2.calendario.service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import br.com.ebd2.calendario.dto.AulaResponse;
import br.com.ebd2.calendario.dto.AtualizarUltimaRequest;
import br.com.ebd2.calendario.dto.AtualizarPeriodoRequest;
import br.com.ebd2.calendario.dto.CalendarioResponse;
import br.com.ebd2.calendario.dto.CriarAulaRequest;
import br.com.ebd2.calendario.dto.EventoRequest;
import br.com.ebd2.calendario.dto.EventoResponse;
import br.com.ebd2.calendario.dto.GerarAulasRequest;
import br.com.ebd2.calendario.dto.PeriodoRequest;
import br.com.ebd2.calendario.dto.PeriodoResponse;
import br.com.ebd2.calendario.dto.RealocarAulaRequest;
import br.com.ebd2.calendario.dto.SemestreResponse;
import br.com.ebd2.calendario.repository.CalendarioRepository;
import br.com.ebd2.comum.web.ErroApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CalendarioService {

    private static final Pattern MES = Pattern.compile("\\d{4}-\\d{2}");
    private static final Pattern COR = Pattern.compile("#[0-9A-Fa-f]{6}");

    private final CalendarioRepository repository;

    public CalendarioService(CalendarioRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public CalendarioResponse calendario(String mes) {
        if (mes == null || !MES.matcher(mes).matches()) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O mês deve estar no formato AAAA-MM");
        }
        YearMonth periodo;
        try {
            periodo = YearMonth.parse(mes);
        } catch (Exception exception) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O mês informado é inválido");
        }
        LocalDate inicio = periodo.atDay(1);
        LocalDate fim = periodo.atEndOfMonth();
        var aulas = repository.listarAulasNoMes(inicio, fim).stream()
                .map(aula -> new CalendarioResponse.AulaCalendarioResponse(
                        aula.id(), aula.tipo(), aula.data(), aula.status(), aula.ultimaDoTrimestre()))
                .toList();
        var eventos = repository.listarEventos(inicio, fim);
        return new CalendarioResponse(mes, aulas, eventos);
    }

    @Transactional
    public AulaResponse criarAula(CriarAulaRequest request) {
        validarTipoAula(request.tipo());
        repository.buscarPeriodoPorData(request.data())
                .orElseThrow(() -> erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                        "Não existe período para a data informada"));
        UUID id = repository.criarAula(request.tipo().toUpperCase(), request.data());
        return repository.buscarAula(id).orElseThrow();
    }

    @Transactional
    public int gerarAulas(GerarAulasRequest request) {
        if (request.fim().isBefore(request.inicio())) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A data final deve ser posterior à inicial");
        }
        return repository.gerarAulas(request.inicio(), request.fim());
    }

    @Transactional(readOnly = true)
    public List<AulaResponse> listarAulas(LocalDate de, LocalDate ate, String tipo) {
        if (de != null && ate != null && ate.isBefore(de)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A data final deve ser posterior à inicial");
        }
        if (tipo != null) {
            validarTipoAula(tipo);
        }
        return repository.listarAulas(de, ate, tipo == null ? null : tipo.toUpperCase());
    }

    @Transactional(readOnly = true)
    public AulaResponse buscarAula(UUID id) {
        return repository.buscarAula(id)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aula não encontrada"));
    }

    @Transactional
    public void cancelarAula(UUID id) {
        var aula = buscarAula(id);
        if ("CANCELADA".equals(aula.status())) {
            throw erro(HttpStatus.CONFLICT, "AULA_CANCELADA", "A aula está cancelada");
        }
        repository.cancelarAula(id);
    }

    @Transactional
    public AulaResponse realocarAula(UUID id, RealocarAulaRequest request) {
        var aula = buscarAula(id);
        var periodoAtual = repository.buscarPeriodoPorData(aula.data())
                .orElseThrow(() -> erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                        "Não existe período para a data informada"));
        var periodoNovo = repository.buscarPeriodoPorData(request.novaData())
                .orElseThrow(() -> erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                        "Não existe período para a data informada"));
        if (!periodoAtual.id().equals(periodoNovo.id())) {
            throw erro(HttpStatus.CONFLICT, "REALOCACAO_ENTRE_TRIMESTRES",
                    "A aula não pode ser realocada para outro trimestre");
        }
        repository.realocarAula(id, request.novaData());
        return repository.buscarAula(id).orElseThrow();
    }

    @Transactional
    public AulaResponse atualizarUltima(UUID id, AtualizarUltimaRequest request) {
        var aula = buscarAula(id);
        if (!"EBD".equals(aula.tipo())) {
            throw erro(HttpStatus.CONFLICT, "AULA_NAO_EBD", "A última do trimestre só pode ser marcada em aula EBD");
        }
        repository.atualizarUltima(id, request.valor());
        return repository.buscarAula(id).orElseThrow();
    }

    @Transactional
    public void removerAula(UUID id) {
        buscarAula(id);
        if (repository.temRegistros(id)) {
            throw erro(HttpStatus.CONFLICT, "AULA_COM_REGISTROS",
                    "A aula possui frequência, visita ou lançamento");
        }
        repository.removerAula(id);
    }

    @Transactional
    public EventoResponse criarEvento(EventoRequest request) {
        validarEvento(request);
        UUID id = repository.criarEvento(request.titulo(), request.data(),
                request.descricao(), request.cor(), request.categoria());
        return repository.buscarEvento(id).orElseThrow();
    }

    @Transactional(readOnly = true)
    public EventoResponse buscarEvento(UUID id) {
        return repository.buscarEvento(id)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Evento não encontrado"));
    }

    @Transactional
    public EventoResponse atualizarEvento(UUID id, EventoRequest request) {
        buscarEvento(id);
        validarEvento(request);
        repository.atualizarEvento(id, request.titulo(), request.data(),
                request.descricao(), request.cor(), request.categoria());
        return repository.buscarEvento(id).orElseThrow();
    }

    @Transactional
    public void removerEvento(UUID id) {
        buscarEvento(id);
        repository.removerEvento(id);
    }

    @Transactional(readOnly = true)
    public List<PeriodoResponse> listarPeriodos() {
        return repository.listarPeriodos();
    }

    @Transactional
    public PeriodoResponse criarPeriodo(PeriodoRequest request) {
        validarPeriodo(request.dataInicio(), request.dataFim());
        UUID id = repository.criarPeriodo(request.rotulo().strip(), request.dataInicio(), request.dataFim());
        repository.gerarAulas(request.dataInicio(), request.dataFim());
        return repository.buscarPeriodoPorId(id).orElseThrow();
    }

    @Transactional
    public PeriodoResponse atualizarPeriodo(UUID id, AtualizarPeriodoRequest request) {
        buscarPeriodo(id);
        validarPeriodo(request.dataInicio(), request.dataFim());
        repository.atualizarPeriodo(id, request.dataInicio(), request.dataFim());
        repository.gerarAulas(request.dataInicio(), request.dataFim());
        return repository.buscarPeriodoPorId(id).orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<SemestreResponse> listarSemestres() {
        return repository.listarSemestres();
    }

    private PeriodoResponse buscarPeriodo(UUID id) {
        return repository.buscarPeriodoPorId(id)
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Período não encontrado"));
    }

    private void validarTipoAula(String tipo) {
        if (!"EBD".equalsIgnoreCase(tipo) && !"DOUTRINA".equalsIgnoreCase(tipo)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "O tipo da aula deve ser EBD ou DOUTRINA");
        }
    }

    private void validarPeriodo(LocalDate inicio, LocalDate fim) {
        if (fim == null || inicio == null || !fim.isAfter(inicio)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "A data final deve ser posterior à data inicial");
        }
    }

    private void validarEvento(EventoRequest request) {
        if (request.cor() != null && !COR.matcher(request.cor()).matches()) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "A cor deve estar no formato #RRGGBB");
        }
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }
}
