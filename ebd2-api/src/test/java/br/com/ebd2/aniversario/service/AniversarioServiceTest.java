package br.com.ebd2.aniversario.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.aniversario.dto.AniversarioResponse;
import br.com.ebd2.aniversario.repository.AniversarioRepository;
import br.com.ebd2.aniversario.repository.AniversarioRepository.AlunoAniversario;
import br.com.ebd2.aniversario.repository.AniversarioRepository.PeriodoAniversario;
import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.notificacao.service.NotificacaoService;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AniversarioServiceTest {

    @Test
    void reconhece29DeFevereiroSomenteEmAnoNaoBissexto() {
        var nascimento = LocalDate.of(2012, 2, 29);
        assertTrue(AniversarioService.nascimentoHoje(nascimento, LocalDate.of(2027, 2, 28)));
        assertFalse(AniversarioService.nascimentoHoje(nascimento, LocalDate.of(2028, 2, 28)));
        assertTrue(AniversarioService.nascimentoHoje(nascimento, LocalDate.of(2028, 2, 29)));
    }

    @Test
    void creditaAniversarioUsandoClockInjetavel() {
        UUID alunoId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        UUID lancamentoId = UUID.randomUUID();
        var repository = mock(AniversarioRepository.class);
        var parametros = mock(ParametroService.class);
        var notificacoes = mock(NotificacaoService.class);
        Clock clock = Clock.fixed(
                Instant.parse("2027-03-01T00:30:00Z"),
                ZoneId.of("UTC"));
        var service = new AniversarioService(repository, parametros, notificacoes, clock);

        when(repository.bloquearAluno(alunoId)).thenReturn(Optional.of(
                new AlunoAniversario(alunoId, LocalDate.of(2012, 2, 29), true, 0)));
        when(repository.buscarTrimestre(LocalDate.of(2027, 2, 28))).thenReturn(Optional.of(
                new PeriodoAniversario(trimestreId, false)));
        when(repository.jaResgatou(alunoId, 2027)).thenReturn(false);
        when(repository.estaNoTop3(
                new AlunoAniversario(alunoId, LocalDate.of(2012, 2, 29), true, 0)))
                .thenReturn(false);
        when(parametros.obter("DRACMAS_ANIVERSARIO")).thenReturn(20);
        when(repository.inserirLancamento(eq(alunoId), eq(trimestreId), eq(2027), eq(20)))
                .thenReturn(lancamentoId);
        when(repository.versiculoAleatorio()).thenReturn(Optional.empty());

        AniversarioResponse resposta = service.resgatar(alunoId);

        assertTrue(resposta.resgatou());
        org.junit.jupiter.api.Assertions.assertEquals(20, resposta.dracmas());
        org.junit.jupiter.api.Assertions.assertNull(resposta.versiculo());
        verify(notificacoes).notificar(eq(alunoId), eq("DRACMAS"), eq("Presente de aniversário"),
                eq("+20: presente de aniversário"), eq("DRACMAS"), eq(lancamentoId));
    }
}
