package br.com.ebd2.frequencia.repository;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.frequencia.domain.CriterioEntity;
import br.com.ebd2.frequencia.domain.LancamentoDracma;
import br.com.ebd2.frequencia.dto.CriterioResponse;
import br.com.ebd2.frequencia.dto.CriteriosAnterioresResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAulaResponse;
import br.com.ebd2.frequencia.dto.FrequenciaAlunoResponse;
import org.springframework.stereotype.Repository;

@Repository
public class FrequenciaRepository {

    private final FrequenciaJpaRepository frequencias;
    private final CriterioJpaRepository criterios;
    private final LancamentoDracmaJpaRepository lancamentos;

    public FrequenciaRepository(FrequenciaJpaRepository frequencias,
            CriterioJpaRepository criterios, LancamentoDracmaJpaRepository lancamentos) {
        this.frequencias = frequencias;
        this.criterios = criterios;
        this.lancamentos = lancamentos;
    }

    public Optional<Aula> buscarAula(UUID aulaId) {
        return frequencias.buscarAula(aulaId).map(FrequenciaRepository::mapearAula);
    }

    public Optional<Aula> bloquearAula(UUID aulaId) {
        return frequencias.buscarAulaBloqueada(aulaId).map(FrequenciaRepository::mapearAula);
    }

    public List<UUID> alunosAtivos(Set<UUID> alunoIds) {
        if (alunoIds.isEmpty()) {
            return List.of();
        }
        return frequencias.alunosAtivos(alunoIds);
    }

    public List<UUID> todosAlunosAtivos() {
        return frequencias.todosAlunosAtivos();
    }

    public Optional<UUID> alunoPresencaUnica(UUID aulaId) {
        return frequencias.alunoPresencaUnica(aulaId).map(
                FrequenciaJpaRepository.AlunoPresencaUnicaProjection::getAlunoId);
    }

    public List<FrequenciaAulaResponse> listarFrequenciasAula(UUID aulaId) {
        Map<UUID, FrequenciaAulaMutable> agrupadas = new LinkedHashMap<>();
        for (var linha : frequencias.listarFrequenciasAula(aulaId)) {
            FrequenciaAulaMutable frequencia = agrupadas.computeIfAbsent(linha.getAlunoId(),
                    id -> new FrequenciaAulaMutable(id, linha.getNomeUsuario(), linha.getSituacao()));
            if (linha.getCodigo() != null) {
                frequencia.criterios().add(linha.getCodigo());
            }
        }
        return agrupadas.values().stream()
                .map(item -> new FrequenciaAulaResponse(item.alunoId(), item.nomeUsuario(),
                        item.situacao(), List.copyOf(item.criterios())))
                .toList();
    }

    public List<FrequenciaAlunoResponse> listarHistorico(UUID alunoId, UUID periodoId, String situacao) {
        return frequencias.listarHistorico(alunoId, periodoId, situacao).stream()
                .map(linha -> new FrequenciaAlunoResponse(
                        linha.getFrequenciaId(),
                        linha.getAulaId(),
                        linha.getData(),
                        linha.getTipo(),
                        linha.getSituacao(),
                        linha.getJustificativaStatus() == null ? null
                                : new FrequenciaAlunoResponse.Justificativa(
                                        linha.getJustificativaStatus(), linha.getJustificativaRejeicoes())))
                .toList();
    }

    public List<CriterioResponse> listarCriterios() {
        return listarCriterios(false);
    }

    public List<CriterioResponse> listarCriterios(boolean incluirInativos) {
        List<CriterioEntity> resultados = incluirInativos
                ? criterios.findAllByOrderByCodigoAsc()
                : criterios.findAllByAtivoTrueOrderByCodigoAsc();
        return resultados.stream().map(FrequenciaRepository::mapearCriterio).toList();
    }

    public Optional<CriterioEdicao> buscarCriterioParaEdicao(UUID id) {
        return criterios.bloquearPorId(id).map(criterio -> new CriterioEdicao(
                criterio.getId(), criterio.getCodigo(), criterio.getDracmas(), criterio.isAtivo()));
    }

    public Optional<CriterioResponse> buscarCriterio(UUID id) {
        return criterios.findById(id).map(FrequenciaRepository::mapearCriterio);
    }

    public void atualizarCriterio(UUID id, int dracmas, boolean ativo) {
        criterios.atualizar(id, dracmas, ativo);
    }

    public Optional<Criterio> buscarCriterioAtivo(String codigo) {
        return criterios.findByCodigoAndAtivoTrue(codigo)
                .map(criterio -> new Criterio(criterio.getId(), criterio.getCodigo(), criterio.getDracmas()));
    }

    public Optional<Frequencia> buscarFrequencia(UUID aulaId, UUID alunoId) {
        return frequencias.bloquearFrequencia(aulaId, alunoId)
                .map(frequencia -> new Frequencia(frequencia.getId(), frequencia.getSituacao()));
    }

    public void inserirFrequencia(UUID id, UUID aulaId, UUID alunoId, String situacao) {
        frequencias.saveAndFlush(new br.com.ebd2.frequencia.domain.Frequencia(id, aulaId, alunoId, situacao));
    }

    public void atualizarFrequencia(UUID aulaId, UUID alunoId, String situacao) {
        frequencias.atualizarFrequencia(aulaId, alunoId, situacao);
    }

    public boolean existePresencaLancada(UUID aulaId, UUID alunoId) {
        return lancamentos.existsByAulaIdAndAlunoIdAndOrigemAndCriterioCodigo(
                aulaId, alunoId, "CRITERIO", "PRESENCA");
    }

    public long saldoCriterio(UUID aulaId, UUID alunoId, UUID criterioId) {
        Long saldo = lancamentos.saldoCriterio(aulaId, alunoId, criterioId);
        return saldo == null ? 0 : saldo;
    }

    public List<SaldoCriterio> listarSaldosCriterios(UUID aulaId, UUID alunoId) {
        return lancamentos.listarSaldosCriterios(aulaId, alunoId).stream()
                .map(row -> new SaldoCriterio(row.getCriterioId(), row.getLiquido()))
                .toList();
    }

    public List<SaldoCriterio> listarCriteriosRevertidos(UUID aulaId, UUID alunoId) {
        return lancamentos.listarCriteriosRevertidos(aulaId, alunoId).stream()
                .map(row -> new SaldoCriterio(row.getCriterioId(), row.getLiquido()))
                .toList();
    }

    public Optional<Integer> buscarValorLancamentoOriginal(UUID aulaId, UUID alunoId, UUID criterioId) {
        return lancamentos.buscarValorLancamentoOriginal(aulaId, alunoId, criterioId);
    }

    public boolean existeCriterioLancado(UUID aulaId, UUID alunoId, UUID criterioId) {
        return lancamentos.existsByAulaIdAndAlunoIdAndCriterioIdAndOrigem(
                aulaId, alunoId, criterioId, "CRITERIO");
    }

    public boolean existePontualidadeLancada(UUID aulaId, UUID alunoId) {
        return lancamentos.existsByAulaIdAndAlunoIdAndOrigemAndCriterioCodigoIn(
                aulaId, alunoId, "CRITERIO", List.of("PONTUALIDADE_CULTO", "PONTUALIDADE_AULA"));
    }

    public void inserirLancamento(UUID alunoId, String origem, int valor, String motivo,
            UUID criterioId, UUID aulaId, UUID trimestreId) {
        lancamentos.saveAndFlush(new LancamentoDracma(UUID.randomUUID(), alunoId, origem, valor,
                motivo, criterioId, aulaId, trimestreId));
    }

    public void inserirAjusteReversaoPresenca(UUID alunoId, int valor, UUID criterioId,
            UUID aulaId, UUID trimestreId) {
        inserirLancamento(alunoId, "AJUSTE", valor, "Presença alterada para F",
                criterioId, aulaId, trimestreId);
    }

    public List<CriteriosAnterioresResponse> listarCriteriosAulaAnterior(UUID aulaId) {
        Map<UUID, Set<String>> porAluno = new LinkedHashMap<>();
        for (var linha : lancamentos.listarCriteriosAulaAnterior(aulaId)) {
            porAluno.computeIfAbsent(linha.getAlunoId(), ignored -> new LinkedHashSet<>())
                    .add(linha.getCodigo());
        }
        return porAluno.entrySet().stream()
                .map(entry -> new CriteriosAnterioresResponse(entry.getKey(), List.copyOf(entry.getValue())))
                .toList();
    }

    private static Aula mapearAula(FrequenciaJpaRepository.AulaPeriodoProjection aula) {
        return new Aula(aula.getId(), aula.getTipo(), aula.getData(), aula.getStatus(), aula.getTrimestreId());
    }

    private static CriterioResponse mapearCriterio(CriterioEntity criterio) {
        return new CriterioResponse(criterio.getId(), criterio.getCodigo(), criterio.getNome(),
                criterio.getGrupo(), criterio.getDracmas(), criterio.isAtivo());
    }

    public record Aula(UUID id, String tipo, LocalDate data, String status, UUID trimestreId) {
    }

    public record Frequencia(UUID id, String situacao) {
    }

    public record Criterio(UUID id, String codigo, int dracmas) {
    }

    public record CriterioEdicao(UUID id, String codigo, int dracmas, boolean ativo) {
    }

    public record SaldoCriterio(UUID criterioId, long liquido) {
    }

    private record FrequenciaAulaMutable(UUID alunoId, String nomeUsuario, String situacao,
            Set<String> criterios) {
        private FrequenciaAulaMutable(UUID alunoId, String nomeUsuario, String situacao) {
            this(alunoId, nomeUsuario, situacao, new LinkedHashSet<>());
        }
    }
}
