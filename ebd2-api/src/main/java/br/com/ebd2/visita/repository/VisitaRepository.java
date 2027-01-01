package br.com.ebd2.visita.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.domain.PeriodoCalendarioEntity;
import br.com.ebd2.calendario.repository.AulaJpaRepository;
import br.com.ebd2.calendario.repository.PeriodoCalendarioJpaRepository;
import br.com.ebd2.visita.domain.LancamentoDracmaVisitaEntity;
import br.com.ebd2.visita.domain.VisitanteEntity;
import br.com.ebd2.visita.domain.VisitanteTrimestreEntity;
import br.com.ebd2.visita.domain.VisitaEntity;
import br.com.ebd2.visita.dto.ExtratoDracmaResponse;
import br.com.ebd2.visita.dto.SaldoResponse;
import br.com.ebd2.visita.dto.VisitanteDecisaoResponse;
import br.com.ebd2.visita.dto.VisitanteResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;

@Repository
public class VisitaRepository {

    private static final String TRIMESTRE = "TRIMESTRE";

    private final AulaJpaRepository aulas;
    private final PeriodoCalendarioJpaRepository periodos;
    private final VisitaUsuarioJpaRepository usuarios;
    private final VisitanteJpaRepository visitantes;
    private final VisitanteTrimestreJpaRepository visitantesTrimestre;
    private final VisitaJpaRepository visitas;
    private final LancamentoDracmaVisitaJpaRepository lancamentos;

    public VisitaRepository(AulaJpaRepository aulas, PeriodoCalendarioJpaRepository periodos,
            VisitaUsuarioJpaRepository usuarios, VisitanteJpaRepository visitantes,
            VisitanteTrimestreJpaRepository visitantesTrimestre, VisitaJpaRepository visitas,
            LancamentoDracmaVisitaJpaRepository lancamentos) {
        this.aulas = aulas;
        this.periodos = periodos;
        this.usuarios = usuarios;
        this.visitantes = visitantes;
        this.visitantesTrimestre = visitantesTrimestre;
        this.visitas = visitas;
        this.lancamentos = lancamentos;
    }

    public Optional<Aula> buscarAula(UUID aulaId) {
        return aulas.findById(aulaId).map(aula -> new Aula(aula.getId(), aula.getStatus(),
                aula.getData(), buscarTrimestre(aula.getData()).map(Periodo::id).orElse(null)));
    }

    public Optional<Periodo> buscarTrimestre(LocalDate data) {
        return periodos.findFirstByTipoAndDataInicioLessThanEqualAndDataFimGreaterThanEqual(
                TRIMESTRE, data, data).map(VisitaRepository::periodo);
    }

    public Optional<Periodo> buscarTrimestre(UUID trimestreId) {
        return periodos.findByIdAndTipo(trimestreId, TRIMESTRE).map(VisitaRepository::periodo);
    }

    public boolean alunoAtivo(UUID alunoId) {
        return usuarios.existsByIdAndPerfilAndAtivoTrue(alunoId, "ALUNO");
    }

    public Optional<UUID> buscarProfessorId() {
        return usuarios.buscarProfessorId();
    }

    public UUID criarVisitante(String nome, boolean convertido) {
        UUID id = UUID.randomUUID();
        visitantes.save(new VisitanteEntity(id, nome, convertido));
        return id;
    }

    public Optional<Visitante> bloquearVisitante(UUID visitanteId) {
        return visitantes.bloquearPorId(visitanteId).map(v ->
                new Visitante(v.getId(), v.getNome(), v.isConvertido()));
    }

    public void atualizarConvertido(UUID visitanteId, boolean convertido) {
        visitantes.bloquearPorId(visitanteId).ifPresent(v -> v.setConvertido(convertido));
    }

    public boolean existeVisita(UUID visitanteId, UUID aulaId) {
        return visitas.existsByVisitanteIdAndAulaId(visitanteId, aulaId);
    }

    public Optional<VisitanteTrimestre> bloquearVisitanteTrimestre(
            UUID visitanteId, UUID trimestreId) {
        return visitantesTrimestre.bloquearPorVisitanteETrimestre(visitanteId, trimestreId)
                .map(vt -> new VisitanteTrimestre(vt.getId(), vt.getDecisao()));
    }

    public UUID criarVisitanteTrimestre(UUID visitanteId, UUID trimestreId, UUID alunoId,
            boolean convertido) {
        UUID id = UUID.randomUUID();
        visitantesTrimestre.save(new VisitanteTrimestreEntity(
                id, visitanteId, trimestreId, alunoId, convertido));
        return id;
    }

    public UUID criarVisita(UUID visitanteId, UUID trimestreId, UUID aulaId) {
        UUID id = UUID.randomUUID();
        visitas.save(new VisitaEntity(id, visitanteId, trimestreId, aulaId));
        return id;
    }

    public int contarVisitas(UUID visitanteId, Periodo periodo) {
        return Math.toIntExact(
                visitas.contarPorVisitanteEDatas(visitanteId, periodo.inicio(), periodo.fim()));
    }

    public void marcarDecisaoPendente(UUID decisaoId) {
        visitantesTrimestre.findById(decisaoId)
                .ifPresent(vt -> vt.setDecisao("PENDENTE"));
    }

    public Optional<VisitanteDecisao> bloquearDecisao(UUID decisaoId) {
        return visitantesTrimestre.bloquearPorId(decisaoId).map(vt ->
                new VisitanteDecisao(vt.getId(), vt.getVisitanteId(),
                        vt.getTrimestreId(), vt.getDecisao()));
    }

    public List<VisitanteDecisaoResponse> listarDecisoesPendentes() {
        return visitantesTrimestre.listarPendentes().stream()
                .map(vt -> new VisitanteDecisaoResponse(vt.getDecisaoId(),
                        new VisitanteDecisaoResponse.Visitante(vt.getVisitanteId(), vt.getNome()),
                        new VisitanteDecisaoResponse.TrazidoPor(vt.getNomeUsuario()),
                        Math.toIntExact(vt.getVisitas()), vt.getRotulo()))
                .toList();
    }

    public void aprovarVisitante(UUID visitanteId, UUID alunoId) {
        visitantes.aprovar(visitanteId, alunoId);
    }

    public void finalizarDecisao(UUID decisaoId, String decisao) {
        visitantesTrimestre.bloquearPorId(decisaoId).ifPresent(vt -> vt.setDecisao(decisao));
    }

    public long contarVisitantes() {
        return visitantes.contarVisitantes();
    }

    public List<VisitanteResponse> listarVisitantes(Periodo periodo, int limite, long deslocamento) {
        int pagina = Math.toIntExact(deslocamento / limite);
        return visitantes.listar(periodo == null ? null : periodo.inicio(),
                periodo == null ? null : periodo.fim(), PageRequest.of(pagina, limite))
                .map(v -> new VisitanteResponse(v.getId(), v.getNome(), v.getConvertido(),
                        Math.toIntExact(v.getVisitas())))
                .getContent();
    }

    public Optional<SaldoResponse> buscarSaldo(UUID alunoId) {
        return lancamentos.buscarSaldo(alunoId).map(s ->
                new SaldoResponse(s.getAlunoId(), s.getSaldo(), s.getAtualizadoEm()));
    }

    public long contarExtrato(UUID alunoId, UUID periodoId) {
        return lancamentos.contarExtrato(alunoId, periodoId);
    }

    public List<ExtratoDracmaResponse> listarExtrato(UUID alunoId, UUID periodoId,
            int limite, long deslocamento) {
        int pagina = Math.toIntExact(deslocamento / limite);
        return lancamentos.listarExtrato(alunoId, periodoId, PageRequest.of(pagina, limite))
                .map(ld -> new ExtratoDracmaResponse(ld.getId(), ld.getOrigem(), ld.getValor(),
                        ld.getDataCompetencia(), ld.getDescricao(), ld.getMotivo(),
                        ld.getAulaId(), ld.getCreatedAt()))
                .getContent();
    }

    public Optional<AlunoSaldo> bloquearAluno(UUID alunoId) {
        return usuarios.bloquearAluno(alunoId)
                .map(u -> new AlunoSaldo(u.getId(), u.getSaldoDracmas()));
    }

    public boolean estaNoTop3(UUID alunoId) {
        return lancamentos.estaNoTop3(alunoId);
    }

    public int extrasConcedidos(UUID alunoId, UUID trimestreId) {
        return Math.toIntExact(lancamentos.extrasConcedidos(alunoId, trimestreId));
    }

    public boolean possuiSaldoInicial(UUID alunoId) {
        return lancamentos.existsByAlunoIdAndOrigem(alunoId, "SALDO_INICIAL");
    }

    public UUID inserirLancamento(UUID alunoId, String origem, int valor, String motivo,
            boolean contaPontos, UUID trimestreId, UUID visitanteTrimestreId) {
        UUID id = UUID.randomUUID();
        lancamentos.save(new LancamentoDracmaVisitaEntity(id, alunoId, origem, valor,
                motivo, contaPontos, trimestreId, visitanteTrimestreId));
        return id;
    }

    private static Periodo periodo(PeriodoCalendarioEntity periodo) {
        return new Periodo(periodo.getId(), periodo.getRotulo(),
                periodo.getDataInicio(), periodo.getDataFim());
    }

    public record Aula(UUID id, String status, LocalDate data, UUID trimestreId) {
    }

    public record Periodo(UUID id, String rotulo, LocalDate inicio, LocalDate fim) {
    }

    public record Visitante(UUID id, String nome, boolean convertido) {
    }

    public record VisitanteTrimestre(UUID id, String decisao) {
    }

    public record VisitanteDecisao(UUID id, UUID visitanteId, UUID trimestreId, String decisao) {
    }

    public record AlunoSaldo(UUID id, int saldo) {
    }
}
