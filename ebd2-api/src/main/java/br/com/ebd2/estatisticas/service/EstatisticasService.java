package br.com.ebd2.estatisticas.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.estatisticas.dto.EstatisticasTurmaResponse;
import br.com.ebd2.estatisticas.repository.EstatisticasRepository;
import br.com.ebd2.sugestao.CriterioGrupo;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EstatisticasService {

    private static final ZoneId FUSO_RECIFE = ZoneId.of("America/Recife");
    private final EstatisticasRepository repository;
    private final ParametroService parametros;

    public EstatisticasService(EstatisticasRepository repository, ParametroService parametros) {
        this.repository = repository;
        this.parametros = parametros;
    }

    @Transactional(readOnly = true)
    public EstatisticasTurmaResponse turma(UUID periodoId) {
        EstatisticasRepository.Periodo periodo = periodoId == null
                ? repository.buscarTrimestreAtual(LocalDate.now(FUSO_RECIFE))
                        .orElseThrow(() -> erro(HttpStatus.CONFLICT, "SEM_PERIODO_PARA_DATA",
                                "Não existe período para a data atual"))
                : repository.buscarPeriodo(periodoId)
                        .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                                "Período não encontrado"));

        int percentualMinimo = parametros.obter("PRESENCA_MINIMA_ATIVO_PCT");
        List<EstatisticasRepository.DracmasGrupo> dracmas =
                repository.listarDracmasPorGrupo(periodo.id());
        List<EstatisticasRepository.DracmasGrupo> dracmasComDados =
                dracmas.stream().anyMatch(item -> item.dracmas() != 0)
                        ? dracmas : List.of();
        return new EstatisticasTurmaResponse(
                repository.listarFrequenciaPorAula(periodo.id()).stream()
                        .map(item -> new EstatisticasTurmaResponse.FrequenciaPorAula(
                                item.aulaId(), item.data(), item.presentes(), item.total()))
                        .toList(),
                dracmasComDados.stream()
                        .map(item -> new EstatisticasTurmaResponse.DracmasPorCriterio(
                                CriterioGrupo.valueOf(item.grupo()), item.dracmas()))
                        .toList(),
                repository.listarEvolucao(periodo.id()).stream()
                        .map(item -> new EstatisticasTurmaResponse.Evolucao(
                                item.semana(), item.dracmas()))
                        .toList(),
                repository.listarAusentes(periodo.id()).stream()
                        .map(item -> new EstatisticasTurmaResponse.AlunoResumo(
                                item.alunoId(), item.nomeUsuario()))
                        .toList(),
                repository.listarInativos(periodo.id(), percentualMinimo).stream()
                        .map(item -> new EstatisticasTurmaResponse.AlunoResumo(
                                item.alunoId(), item.nomeUsuario()))
                        .toList());
    }

    private static ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }
}
