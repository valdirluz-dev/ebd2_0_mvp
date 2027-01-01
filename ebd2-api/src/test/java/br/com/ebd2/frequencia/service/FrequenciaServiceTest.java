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
import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.frequencia.dto.AtualizarFrequenciasRequest;
import br.com.ebd2.frequencia.dto.AtualizarCriterioRequest;
import br.com.ebd2.frequencia.dto.LancarCriteriosRequest;
import br.com.ebd2.frequencia.dto.CriterioResponse;
import br.com.ebd2.frequencia.repository.FrequenciaRepository;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Aula;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Criterio;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.CriterioEdicao;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.Frequencia;
import br.com.ebd2.frequencia.repository.FrequenciaRepository.SaldoCriterio;
import br.com.ebd2.notificacao.service.NotificacaoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.mockito.Mockito;

class FrequenciaServiceTest {

    private final FrequenciaRepository repository = Mockito.mock(FrequenciaRepository.class);
    private final NotificacaoService notificacoes = Mockito.mock(NotificacaoService.class);
    private final FrequenciaService service = new FrequenciaService(repository, notificacoes);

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

    @Test
    void criterioJaLancadoNaoDuplicaCredito() {
        UUID criterioId = UUID.randomUUID();
        when(repository.buscarCriterioAtivo("BIBLIA"))
                .thenReturn(Optional.of(new Criterio(criterioId, "BIBLIA", 4)));
        when(repository.existeCriterioLancado(aulaId, alunoId, criterioId)).thenReturn(true);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.lancarCriterios(aulaId,
                        new LancarCriteriosRequest(List.of(
                                new LancarCriteriosRequest.Lancamento(alunoId, "BIBLIA")))));

        assertEquals("CRITERIO_DUPLICADO", erro.codigo());
        verify(repository, never()).buscarFrequencia(aulaId, alunoId);
        verify(repository, never()).inserirLancamento(
                any(), any(), Mockito.anyInt(), any(), any(), any(), any());
    }

    @Test
    void salvarMesmaFrequenciaNaoGeraNotificacao() {
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "P")));

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "P", false))));

        verifyNoInteractions(notificacoes);
    }

    @Test
    void frequenciaPParaFNotificaLiquidoNegativoUmaVez() {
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

        verify(notificacoes).notificar(alunoId, "DRACMAS", "Dracmas atualizadas",
                "-5: dracmas atualizadas nesta aula", "DRACMAS", aulaId);
        verify(notificacoes, Mockito.times(1)).notificar(
                any(), any(), any(), any(), any(), any());
    }

    @Test
    void tresCriteriosParaDoisAlunosGeramDuasNotificacoesPorAluno() {
        UUID aluno2 = UUID.randomUUID();
        UUID bibliaId = UUID.randomUUID();
        UUID interacaoId = UUID.randomUUID();
        UUID perguntasId = UUID.randomUUID();

        when(repository.alunosAtivos(Set.of(alunoId, aluno2))).thenReturn(List.of(alunoId, aluno2));
        when(repository.buscarCriterioAtivo("BIBLIA"))
                .thenReturn(Optional.of(new Criterio(bibliaId, "BIBLIA", 4)));
        when(repository.buscarCriterioAtivo("INTERACAO"))
                .thenReturn(Optional.of(new Criterio(interacaoId, "INTERACAO", 3)));
        when(repository.buscarCriterioAtivo("PERGUNTAS"))
                .thenReturn(Optional.of(new Criterio(perguntasId, "PERGUNTAS", 2)));
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "P")));
        when(repository.buscarFrequencia(aulaId, aluno2))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "P")));

        service.lancarCriterios(aulaId,
                new LancarCriteriosRequest(List.of(
                        new LancarCriteriosRequest.Lancamento(alunoId, "BIBLIA"),
                        new LancarCriteriosRequest.Lancamento(alunoId, "INTERACAO"),
                        new LancarCriteriosRequest.Lancamento(aluno2, "PERGUNTAS"))));

        verify(notificacoes).notificar(alunoId, "DRACMAS", "Dracmas atualizadas",
                "+7: dracmas atualizadas nesta aula", "DRACMAS", aulaId);
        verify(notificacoes).notificar(aluno2, "DRACMAS", "Dracmas atualizadas",
                "+2: dracmas atualizadas nesta aula", "DRACMAS", aulaId);
        verify(notificacoes, Mockito.times(2)).notificar(
                any(), any(), any(), any(), any(), any());
    }

    @Test
    void naoPermiteDesativarPresenca() {
        UUID presencaId = UUID.randomUUID();
        when(repository.buscarCriterioParaEdicao(presencaId))
                .thenReturn(Optional.of(new CriterioEdicao(presencaId, "PRESENCA", 1, true)));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.atualizarCriterio(presencaId,
                        new AtualizarCriterioRequest(2, false)));

        assertEquals("CRITERIO_OBRIGATORIO", erro.codigo());
        verify(repository, never()).atualizarCriterio(any(), Mockito.anyInt(), Mockito.anyBoolean());
    }

    @Test
    void atualizaCriterioERetornaValorAtualizado() {
        UUID criterioId = UUID.randomUUID();
        when(repository.buscarCriterioParaEdicao(criterioId))
                .thenReturn(Optional.of(new CriterioEdicao(criterioId, "BIBLIA", 4, true)));
        when(repository.buscarCriterio(criterioId))
                .thenReturn(Optional.of(new CriterioResponse(
                        criterioId, "BIBLIA", "Bíblia", "BIBLIA", 7, false)));

        CriterioResponse resposta = service.atualizarCriterio(criterioId,
                new AtualizarCriterioRequest(7, false));

        assertEquals(7, resposta.dracmas());
        verify(repository).atualizarCriterio(criterioId, 7, false);
    }

    @Test
    void alunoNaoPodeListarCriteriosInativos() {
        UsuarioPrincipal aluno = new UsuarioPrincipal(UUID.randomUUID(), "aluno", "ALUNO",
                UUID.randomUUID(), false);

        ErroApiException erro = UsuarioLogado.executarComo(aluno,
                () -> assertThrows(ErroApiException.class,
                        () -> service.listarCriterios(true)));

        assertEquals("SEM_PERMISSAO", erro.codigo());
        verify(repository, never()).listarCriterios(true);
    }

    @Test
    void professorPodeListarCriteriosInativos() {
        UsuarioPrincipal professor = new UsuarioPrincipal(UUID.randomUUID(), "professor", "PROFESSOR",
                UUID.randomUUID(), false);
        when(repository.listarCriterios(true)).thenReturn(List.of());

        UsuarioLogado.executarComo(professor, () -> service.listarCriterios(true));

        verify(repository).listarCriterios(true);
    }

    @Test
    void restabelecerPresencaDevolveValorOriginalDoLancamento() {
        UUID presencaId = UUID.randomUUID();
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "F")));
        when(repository.buscarCriterioAtivo("PRESENCA"))
                .thenReturn(Optional.of(new Criterio(presencaId, "PRESENCA", 5)));
        when(repository.existePresencaLancada(aulaId, alunoId)).thenReturn(true);
        when(repository.saldoCriterio(aulaId, alunoId, presencaId)).thenReturn(0L);
        when(repository.buscarValorLancamentoOriginal(aulaId, alunoId, presencaId))
                .thenReturn(Optional.of(1));

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "P", false))));

        verify(repository).inserirLancamento(alunoId, "AJUSTE", 1,
                "Presença restabelecida", presencaId, aulaId, trimestreId);
    }

    @Test
    void restabelecerCriterioDevolveValorOriginalDoLancamento() {
        UUID presencaId = UUID.randomUUID();
        UUID bibliaId = UUID.randomUUID();
        when(repository.buscarFrequencia(aulaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(UUID.randomUUID(), "F")));
        when(repository.buscarCriterioAtivo("PRESENCA"))
                .thenReturn(Optional.of(new Criterio(presencaId, "PRESENCA", 5)));
        when(repository.existePresencaLancada(aulaId, alunoId)).thenReturn(true);
        when(repository.saldoCriterio(aulaId, alunoId, presencaId)).thenReturn(1L);
        when(repository.buscarValorLancamentoOriginal(aulaId, alunoId, presencaId))
                .thenReturn(Optional.of(1));
        when(repository.listarCriteriosRevertidos(aulaId, alunoId))
                .thenReturn(List.of(new SaldoCriterio(bibliaId, 4)));

        service.atualizarFrequencias(aulaId,
                new AtualizarFrequenciasRequest(List.of(
                        new AtualizarFrequenciasRequest.Item(alunoId, "P", false))));

        verify(repository).inserirLancamento(alunoId, "AJUSTE", 4,
                "Critério restabelecido", bibliaId, aulaId, trimestreId);
    }
}
