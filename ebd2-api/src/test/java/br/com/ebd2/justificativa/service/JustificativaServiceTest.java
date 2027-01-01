package br.com.ebd2.justificativa.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.frequencia.domain.Frequencia;
import br.com.ebd2.justificativa.repository.JustificativaRepository;
import br.com.ebd2.justificativa.repository.FrequenciaJustificativaRepository;
import br.com.ebd2.notificacao.service.NotificacaoService;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class JustificativaServiceTest {

    private final JustificativaRepository repository = Mockito.mock(JustificativaRepository.class);
    private final FrequenciaJustificativaRepository frequencias =
            Mockito.mock(FrequenciaJustificativaRepository.class);
    private final NotificacaoService notificacoes = Mockito.mock(NotificacaoService.class);
    private final JustificativaService service =
            new JustificativaService(repository, frequencias, notificacoes);

    @Test
    void alunoPodeCriarJustificativaSomenteParaPropriaFaltaF() {
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        Frequencia frequencia = Mockito.mock(Frequencia.class);
        when(frequencia.getSituacao()).thenReturn("F");
        when(frequencias.bloquearPorAluno(frequenciaId, alunoId)).thenReturn(Optional.of(frequencia));
        when(repository.existsByFrequenciaIdAndStatus(frequenciaId, "PENDENTE")).thenReturn(false);

        service.criar(frequenciaId, alunoId, "  Motivo  ");

        verify(repository).save(Mockito.argThat(justificativa ->
                justificativa.getFrequenciaId().equals(frequenciaId)
                        && justificativa.getStatus().equals("PENDENTE")));
    }

    @Test
    void faltaDeOutroAlunoNaoPodeSerJustificada() {
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        when(frequencias.bloquearPorAluno(frequenciaId, alunoId)).thenReturn(Optional.empty());

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.criar(frequenciaId, alunoId, "Motivo"));

        assertEquals(HttpStatus.NOT_FOUND, erro.status());
        verify(repository, never()).save(Mockito.any());
    }

    @Test
    void bloqueiaSegundaJustificativaPendenteDaMesmaFalta() {
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        Frequencia frequencia = Mockito.mock(Frequencia.class);
        when(frequencia.getSituacao()).thenReturn("F");
        when(frequencias.bloquearPorAluno(frequenciaId, alunoId)).thenReturn(Optional.of(frequencia));
        when(repository.existsByFrequenciaIdAndStatus(frequenciaId, "PENDENTE")).thenReturn(true);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.criar(frequenciaId, alunoId, "Motivo"));

        assertEquals("JUSTIFICATIVA_JA_PENDENTE", erro.codigo());
        verify(repository, never()).save(Mockito.any());
    }

    @Test
    void aceitarAtualizaStatusAntesDeConverterFrequenciaParaFj() {
        UUID justificativaId = UUID.randomUUID();
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        JustificativaRepository.JustificativaBloqueada bloqueada = bloqueada(
                justificativaId, frequenciaId, "PENDENTE", alunoId);
        when(repository.bloquear(justificativaId)).thenReturn(Optional.of(bloqueada));
        Frequencia frequencia = Mockito.mock(Frequencia.class);
        when(frequencias.findById(frequenciaId)).thenReturn(Optional.of(frequencia));

        service.aceitar(justificativaId);

        InOrder ordem = inOrder(repository, frequencias);
        ordem.verify(repository).atualizarStatus(justificativaId, "ACEITA");
        ordem.verify(frequencias).findById(frequenciaId);
        ordem.verify(frequencias).save(frequencia);
        verify(notificacoes).notificar(alunoId, "JUSTIFICATIVA", "Justificativa aceita",
                "Sua justificativa foi aceita.", "JUSTIFICATIVA", justificativaId);
    }

    @Test
    void rejeitarMantemFrequenciaSemConversao() {
        UUID justificativaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        var bloqueada = bloqueada(justificativaId, UUID.randomUUID(), "PENDENTE", alunoId);
        when(repository.bloquear(justificativaId)).thenReturn(Optional.of(bloqueada));

        service.rejeitar(justificativaId);

        verify(repository).atualizarStatus(justificativaId, "REJEITADA");
        verify(frequencias, never()).save(Mockito.any());
        verify(notificacoes).notificar(alunoId, "JUSTIFICATIVA", "Justificativa rejeitada",
                "Sua justificativa foi rejeitada.", "JUSTIFICATIVA", justificativaId);
    }

    @Test
    void decisaoRepetidaRetornaConflitoComStatusRegistrado() {
        UUID justificativaId = UUID.randomUUID();
        var bloqueada = bloqueada(
                justificativaId, UUID.randomUUID(), "REJEITADA", UUID.randomUUID());
        when(repository.bloquear(justificativaId)).thenReturn(Optional.of(bloqueada));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.aceitar(justificativaId));

        assertEquals(HttpStatus.CONFLICT, erro.status());
        assertEquals("JUSTIFICATIVA_JA_DECIDIDA", erro.codigo());
        assertEquals(Map.of("status", "REJEITADA"), erro.detalhes());
        verify(repository, never()).atualizarStatus(justificativaId, "ACEITA");
    }

    private JustificativaRepository.JustificativaBloqueada bloqueada(
            UUID id, UUID frequenciaId, String status, UUID alunoId) {
        var bloqueada = Mockito.mock(JustificativaRepository.JustificativaBloqueada.class);
        when(bloqueada.getId()).thenReturn(id);
        when(bloqueada.getFrequenciaId()).thenReturn(frequenciaId);
        when(bloqueada.getStatus()).thenReturn(status);
        when(bloqueada.getAlunoId()).thenReturn(alunoId);
        return bloqueada;
    }
}
