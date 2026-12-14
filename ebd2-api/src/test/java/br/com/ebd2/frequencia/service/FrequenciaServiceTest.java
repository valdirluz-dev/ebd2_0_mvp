package br.com.ebd2.frequencia.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.frequencia.dto.AtualizarFrequenciasRequest;
import br.com.ebd2.frequencia.dto.LancarCriteriosRequest;
import br.com.ebd2.frequencia.repository.FrequenciaRepository;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Aula;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Criterio;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Frequencia;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.SaldoCriterio;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.mockito.Mockito;

class FrequenciaServiceTest {

    private final FrequenciaRepository repository = Mockito.mock(FrequenciaRepository.class);
    private final FrequenciaService service = new FrequenciaService(repository);

    private final UUID aulaId = UUID.randomUUID();
    private final UUID alunoId = UUID.randomUUID();
    private final UUID trimestreId = UUID.randomUUID();

    @BeforeEach
    void prepararAulaEAluno() {
        when(repository.bloquearAula(aulaId)).thenReturn(Optional.of(
                new Aula(aulaId, "EBD", LocalDate.of(2026, 10, 4), "ATIVA", trimestreId)));
        when(repository.alunosAtivos(Set.of(alunoId))).thenReturn(List.of(alunoId));
    }

    @Test
    void frequenciaPParaFReverteLiquidoPorCriterio() {
        UUID presencaId = UUID.randomUUID();
        UUID bibliaId = UUID.randomUUID();
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "P")));
        when(repository.listarSaldosCriterios(aulaId, alunoId)).thenReturn(List.of(
                new SaldoCriterio(presencaId, 1),
                new SaldoCriterio(bibliaId, 4)));

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "F", false))));

        verify(repository).atualizarFrequencia(aulaId, alunoId, "F");
        verify(repository).inserirAjusteReversaoPresenca(alunoId, -1, presencaId, aulaId, trimestreId);
        verify(repository).inserirAjusteReversaoPresenca(alunoId, -4, bibliaId, aulaId, trimestreId);
    }

    @Test
    void frequenciaPParaFComSemAjusteNaoCriaLancamentos() {
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "P")));

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "FJ", true))));

        verify(repository).atualizarFrequencia(aulaId, alunoId, "FJ");
        verify(repository, never()).listarSaldosCriterios(aulaId, alunoId);
        verify(repository, never()).inserirLancamento(
                any(), any(), Mockito.anyInt(), any(), any(), any(), any());
    }

    @Test
    void primeiraPresencaGravaFrequenciaAntesDoLancamentoDeCriterio() {
        UUID presencaId = UUID.randomUUID();
        when(repository.buscarFrequencia(aulaId, alunoId)).thenReturn(Optional.empty());
        when(repository.buscarCriterioAtivo("PRESENCA"))
                .thenReturn(Optional.of(new Criterio(presencaId, "PRESENCA", 1)));
        when(repository.existePresencaLancada(aulaId, alunoId)).thenReturn(false);

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "P", false))));

        InOrder ordem = inOrder(repository);
        ordem.verify(repository).inserirFrequencia(any(UUID.class), org.mockito.ArgumentMatchers.eq(aulaId),
                org.mockito.ArgumentMatchers.eq(alunoId), org.mockito.ArgumentMatchers.eq("P"));
        ordem.verify(repository).inserirLancamento(alunoId, "CRITERIO", 1, null,
                presencaId, aulaId, trimestreId);
    }

    @Test
    void naoDuplicaCreditoDePresencaSeORecuoAnteriorFoiSuprimido() {
        UUID presencaId = UUID.randomUUID();
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "F")));
        when(repository.buscarCriterioAtivo("PRESENCA"))
                .thenReturn(Optional.of(new Criterio(presencaId, "PRESENCA", 1)));
        when(repository.existePresencaLancada(aulaId, alunoId)).thenReturn(true);
        when(repository.saldoCriterio(aulaId, alunoId, presencaId)).thenReturn(1L);

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "P", false))));

        verify(repository).atualizarFrequencia(aulaId, alunoId, "P");
        verify(repository, never()).inserirLancamento(
                any(), any(), Mockito.anyInt(), any(), any(), any(), any());
    }

    @Test
    void loteNaoAceitaAlunoRepetido() {
        var item = new AtualizarFrequenciasRequest.Item(alunoId, "P", false);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.atualizarFrequencias(aulaId,
                        new AtualizarFrequenciasRequest(List.of(item, item))));

        assertEquals("VALIDACAO", erro.codigo());
        verifyNoInteractions(repository);
    }

    @Test
    void loteRejeitaSituacaoNulaComErroDeValidacao() {
        var item = new AtualizarFrequenciasRequest.Item(alunoId, null, false);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.atualizarFrequencias(aulaId,
                        new AtualizarFrequenciasRequest(List.of(item))));

        assertEquals("VALIDACAO", erro.codigo());
        verifyNoInteractions(repository);
    }

    @Test
    void criterioSoPodeSerLancadoParaPresente() {
        UUID criterioId = UUID.randomUUID();
        when(repository.buscarCriterioAtivo("BIBLIA"))
                .thenReturn(Optional.of(new Criterio(criterioId, "BIBLIA", 4)));
        when(repository.existeCriterioLancado(aulaId, alunoId, criterioId)).thenReturn(false);
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "F")));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.lancarCriterios(aulaId,
                        new LancarCriteriosRequest(List.of(
                                new LancarCriteriosRequest.Lancamento(alunoId, "BIBLIA")))));

        assertEquals("ALUNO_NAO_PRESENTE", erro.codigo());
        verify(repository, never()).inserirLancamento(
                any(), any(), Mockito.anyInt(), any(), any(), any(), any());
    }
}
