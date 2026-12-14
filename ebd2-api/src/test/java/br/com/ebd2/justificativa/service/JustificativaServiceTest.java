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
import br.com.ebd2.justificativa.repository.JustificativaRepository;
import br.com.ebd2.justificativa.repository.JustificativaRepository.Frequencia;
import br.com.ebd2.justificativa.repository.JustificativaRepository.Justificativa;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class JustificativaServiceTest {

    private final JustificativaRepository repository = Mockito.mock(JustificativaRepository.class);
    private final JustificativaService service = new JustificativaService(repository);

    @Test
    void alunoPodeCriarJustificativaSomenteParaPropriaFaltaF() {
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        when(repository.bloquearFrequencia(frequenciaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(frequenciaId, "F")));
        when(repository.existePendente(frequenciaId)).thenReturn(false);

        service.criar(frequenciaId, alunoId, "  Motivo  ");

        verify(repository).criar(frequenciaId, "Motivo");
    }

    @Test
    void faltaDeOutroAlunoNaoPodeSerJustificada() {
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        when(repository.bloquearFrequencia(frequenciaId, alunoId)).thenReturn(Optional.empty());

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.criar(frequenciaId, alunoId, "Motivo"));

        assertEquals(HttpStatus.NOT_FOUND, erro.status());
        verify(repository, never()).criar(frequenciaId, "Motivo");
    }

    @Test
    void bloqueiaSegundaJustificativaPendenteDaMesmaFalta() {
        UUID frequenciaId = UUID.randomUUID();
        UUID alunoId = UUID.randomUUID();
        when(repository.bloquearFrequencia(frequenciaId, alunoId))
                .thenReturn(Optional.of(new Frequencia(frequenciaId, "F")));
        when(repository.existePendente(frequenciaId)).thenReturn(true);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.criar(frequenciaId, alunoId, "Motivo"));

        assertEquals("JUSTIFICATIVA_JA_PENDENTE", erro.codigo());
        verify(repository, never()).criar(frequenciaId, "Motivo");
    }

    @Test
    void aceitarAtualizaStatusAntesDeConverterFrequenciaParaFj() {
        UUID justificativaId = UUID.randomUUID();
        UUID frequenciaId = UUID.randomUUID();
        when(repository.bloquearJustificativa(justificativaId))
                .thenReturn(Optional.of(new Justificativa(justificativaId, frequenciaId, "PENDENTE")));

        service.aceitar(justificativaId);

        InOrder ordem = inOrder(repository);
        ordem.verify(repository).atualizarStatus(justificativaId, "ACEITA");
        ordem.verify(repository).atualizarFrequenciaParaFj(frequenciaId);
    }

    @Test
    void rejeitarMantemFrequenciaSemConversao() {
        UUID justificativaId = UUID.randomUUID();
        when(repository.bloquearJustificativa(justificativaId))
                .thenReturn(Optional.of(new Justificativa(
                        justificativaId, UUID.randomUUID(), "PENDENTE")));

        service.rejeitar(justificativaId);

        verify(repository).atualizarStatus(justificativaId, "REJEITADA");
        verify(repository, never()).atualizarFrequenciaParaFj(Mockito.any());
    }

    @Test
    void decisaoRepetidaRetornaConflitoComStatusRegistrado() {
        UUID justificativaId = UUID.randomUUID();
        when(repository.bloquearJustificativa(justificativaId))
                .thenReturn(Optional.of(new Justificativa(justificativaId, UUID.randomUUID(), "REJEITADA")));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.aceitar(justificativaId));

        assertEquals(HttpStatus.CONFLICT, erro.status());
        assertEquals("JUSTIFICATIVA_JA_DECIDIDA", erro.codigo());
        assertEquals(Map.of("status", "REJEITADA"), erro.detalhes());
        verify(repository, never()).atualizarStatus(justificativaId, "ACEITA");
    }
}
