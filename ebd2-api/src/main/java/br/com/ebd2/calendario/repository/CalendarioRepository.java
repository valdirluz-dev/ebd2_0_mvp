package br.com.ebd2.calendario.repository;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import br.com.ebd2.calendario.domain.AulaEntity;
import br.com.ebd2.calendario.domain.EventoCalendarioEntity;
import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import br.com.ebd2.calendario.domain.SemestreCalendarioView;
import br.com.ebd2.calendario.dto.AulaResponse;
import br.com.ebd2.calendario.dto.EventoResponse;
import br.com.ebd2.calendario.dto.PeriodoResponse;
import br.com.ebd2.calendario.dto.SemestreResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@Transactional(readOnly = true)
public class CalendarioRepository {

    private static final String TRIMESTRE = "TRIMESTRE";

    private final AulaJpaRepository aulas;
    private final PeriodoCalendarioJpaRepository periodos;
    private final EventoCalendarioJpaRepository eventos;
    private final SemestreCalendarioViewJpaRepository semestres;

    public CalendarioRepository(AulaJpaRepository aulas,
            PeriodoCalendarioJpaRepository periodos,
            EventoCalendarioJpaRepository eventos,
            SemestreCalendarioViewJpaRepository semestres) {
        this.aulas = aulas;
        this.periodos = periodos;
        this.eventos = eventos;
        this.semestres = semestres;
    }

    public List<AulaResponse> listarAulas(LocalDate de, LocalDate ate, String tipo) {
        List<AulaEntity> resultado = aulas.filtrar(de, ate, tipo, PageRequest.of(0, 200));
        Map<UUID, Boolean> comRegistros = registros(resultado.stream().map(AulaEntity::getId).toList());
        return resultado.stream()
                .map(aula -> resposta(aula, comRegistros.getOrDefault(aula.getId(), false)))
                .toList();
    }

    public Optional<AulaResponse> buscarAula(UUID id) {
        return aulas.findById(id)
                .map(aula -> resposta(aula, registros(List.of(id)).getOrDefault(id, false)));
    }

    @Transactional
    public UUID criarAula(String tipo, LocalDate data) {
        AulaEntity aula = new AulaEntity(UUID.randomUUID(), tipo, data);
        return aulas.saveAndFlush(aula).getId();
    }

    public int gerarAulas(LocalDate inicio, LocalDate fim) {
        return aulas.gerarPadrao(inicio, fim);
    }

    @Transactional
    public void cancelarAula(UUID id) {
        aulas.cancelar(id);
    }

    @Transactional
    public void realocarAula(UUID id, LocalDate novaData) {
        aulas.realocar(id, novaData);
    }

    @Transactional
    public void atualizarUltima(UUID id, boolean valor) {
        aulas.atualizarUltima(id, valor);
    }

    @Transactional
    public void removerAula(UUID id) {
        aulas.deleteById(id);
    }

    public boolean temRegistros(UUID id) {
        return registros(List.of(id)).getOrDefault(id, false);
    }

    public Optional<PeriodoResponse> buscarPeriodoPorId(UUID id) {
        return periodos.findByIdAndTipo(id, TRIMESTRE).map(CalendarioRepository::periodo);
    }

    public Optional<PeriodoResponse> buscarPeriodoPorData(LocalDate data) {
        return periodos.findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
                        TRIMESTRE, data, data)
                .map(CalendarioRepository::periodo);
    }

    public List<PeriodoResponse> listarPeriodos() {
        LocalDate hoje = LocalDate.now(ZoneId.of("America/Recife"));
        return periodos.findAllByTipoOrderByDataInicioAsc(TRIMESTRE).stream()
                .map(periodo -> periodo(periodo, hoje))
                .toList();
    }

    @Transactional
    public UUID criarPeriodo(String rotulo, LocalDate inicio, LocalDate fim) {
        return periodos.saveAndFlush(
                new PeriodoCalendarioEntity(UUID.randomUUID(), rotulo, inicio, fim)).getId();
    }

    @Transactional
    public void atualizarPeriodo(UUID id, LocalDate inicio, LocalDate fim) {
        periodos.atualizarDatas(id, inicio, fim);
    }

    public List<SemestreResponse> listarSemestres() {
        return semestres.findAllByOrderByAnoAscSemestreAsc().stream()
                .map(CalendarioRepository::semestre)
                .toList();
    }

    @Transactional
    public UUID criarEvento(String titulo, LocalDate data, String descricao, String cor, String categoria) {
        EventoCalendarioEntity evento = new EventoCalendarioEntity(
                UUID.randomUUID(), titulo, data, descricao, cor, categoria);
        return eventos.saveAndFlush(evento).getId();
    }

    public Optional<EventoResponse> buscarEvento(UUID id) {
        return eventos.findById(id).map(CalendarioRepository::evento);
    }

    @Transactional
    public void atualizarEvento(UUID id, String titulo, LocalDate data,
            String descricao, String cor, String categoria) {
        eventos.atualizar(id, titulo, data, descricao, cor, categoria);
    }

    @Transactional
    public void removerEvento(UUID id) {
        eventos.deleteById(id);
    }

    public List<EventoResponse> listarEventos(LocalDate inicio, LocalDate fim) {
        return eventos.findAllByDataBetweenOrderByDataAscTituloAsc(inicio, fim).stream()
                .map(CalendarioRepository::evento)
                .toList();
    }

    public List<AulaResponse> listarAulasNoMes(LocalDate inicio, LocalDate fim) {
        return aulas.findAllByDataBetweenOrderByDataAscTipoAsc(inicio, fim).stream()
                .map(aula -> resposta(aula, null))
                .toList();
    }

    private Map<UUID, Boolean> registros(List<UUID> aulaIds) {
        if (aulaIds.isEmpty()) {
            return Map.of();
        }
        return aulas.buscarRegistros(aulaIds).stream().collect(Collectors.toMap(
                AulaJpaRepository.AulaRegistrosProjection::getAulaId,
                AulaJpaRepository.AulaRegistrosProjection::getTemRegistros));
    }

    private static AulaResponse resposta(AulaEntity aula, Boolean temRegistros) {
        return new AulaResponse(
                aula.getId(), aula.getTipo(), aula.getData(), aula.getDataOriginal(),
                aula.getStatus(), aula.isUltimaDoTrimestre(), temRegistros);
    }

    private static PeriodoResponse periodo(PeriodoCalendarioEntity periodo) {
        return periodo(periodo, LocalDate.now(ZoneId.of("America/Recife")));
    }

    private static PeriodoResponse periodo(PeriodoCalendarioEntity periodo, LocalDate hoje) {
        LocalDate inicio = periodo.getDataInicio();
        LocalDate fim = periodo.getDataFim();
        return new PeriodoResponse(
                periodo.getId(), periodo.getRotulo(), inicio, fim, periodo.getEncerradoEm(),
                !hoje.isBefore(inicio) && !hoje.isAfter(fim));
    }

    private static SemestreResponse semestre(SemestreCalendarioView view) {
        UUID[] trimestreIds = view.getTrimestreIds();
        return new SemestreResponse(view.getAno(), view.getSemestre(), view.getDataInicio(),
                view.getDataFim(), List.of(trimestreIds));
    }

    private static EventoResponse evento(EventoCalendarioEntity evento) {
        return new EventoResponse(
                evento.getId(), evento.getTitulo(), evento.getData(),
                evento.getDescricao(), evento.getCor(), evento.getCategoria());
    }
}
