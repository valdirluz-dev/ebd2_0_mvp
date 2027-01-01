package br.com.ebd2.visita.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.service.NotificacaoService;
import br.com.ebd2.usuario.service.UsuarioService;
import br.com.ebd2.visita.dto.AjusteDracmasRequest;
import br.com.ebd2.visita.dto.LancarDracmasRequest;
import br.com.ebd2.visita.dto.NovoVisitanteRequest;
import br.com.ebd2.visita.dto.RegistrarVisitaRequest;
import br.com.ebd2.visita.dto.SaldoInicialRequest;
import br.com.ebd2.visita.repository.VisitaRepository;
import br.com.ebd2.visita.repository.VisitaRepository.Aula;
import br.com.ebd2.visita.repository.VisitaRepository.AlunoSaldo;
import br.com.ebd2.visita.repository.VisitaRepository.Periodo;
import br.com.ebd2.visita.repository.VisitaRepository.Visitante;
import br.com.ebd2.visita.repository.VisitaRepository.VisitanteTrimestre;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;

class VisitaServiceTest {

    private final VisitaRepository repository = Mockito.mock(VisitaRepository.class);
    private final UsuarioService usuarios = Mockito.mock(UsuarioService.class);
    private final NotificacaoService notificacoes = Mockito.mock(NotificacaoService.class);
    private final VisitaService service = new VisitaService(repository, usuarios, notificacoes);

    @Test
    void extraAcimaDoLimiteTop3RecusaLancamentoIntegralmente() {
        UUID alunoId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        when(repository.buscarTrimestre(any(LocalDate.class)))
                .thenReturn(Optional.of(periodo(trimestreId)));
        when(repository.bloquearAluno(alunoId))
                .thenReturn(Optional.of(new AlunoSaldo(alunoId, 50)));
        when(repository.estaNoTop3(alunoId)).thenReturn(true);
        when(repository.extrasConcedidos(alunoId, trimestreId)).thenReturn(19);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.lancarDracmas(alunoId, new LancarDracmasRequest("EXTRA", 2, "Premiação")));

        assertEquals(HttpStatus.CONFLICT, erro.status());
        assertEquals("LIMITE_EXTRAS_EXCEDIDO", erro.codigo());
        assertEquals(Map.of("limite", 20, "concedidos", 19, "extrasRestantes", 1), erro.detalhes());
        verify(repository, never()).inserirLancamento(
                eq(alunoId), any(), Mockito.anyInt(), any(), Mockito.anyBoolean(), any(), any());
    }

    @Test
    void desafioNaoAplicaLimiteDeExtras() {
        UUID alunoId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        when(repository.buscarTrimestre(any(LocalDate.class)))
                .thenReturn(Optional.of(periodo(trimestreId)));
        when(repository.bloquearAluno(alunoId))
                .thenReturn(Optional.of(new AlunoSaldo(alunoId, 10)));
        UUID lancamentoId = UUID.randomUUID();
        when(repository.inserirLancamento(alunoId, "DESAFIO", 100, "Desafio concluído",
                false, trimestreId, null)).thenReturn(lancamentoId);

        service.lancarDracmas(alunoId, new LancarDracmasRequest("DESAFIO", 100, "Desafio concluído"));

        verify(repository, never()).estaNoTop3(alunoId);
        verify(repository).inserirLancamento(alunoId, "DESAFIO", 100, "Desafio concluído",
                false, trimestreId, null);
        verify(notificacoes).notificar(alunoId, "DRACMAS", "Dracmas recebidas",
                "+100: Desafio concluído", "DRACMAS", lancamentoId);
    }

    @Test
    void extraAjustesERemocoesNotificamComValorAssinadoEMotivo() {
        UUID alunoId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        UUID saldoInicialId = UUID.randomUUID();
        UUID ajusteId = UUID.randomUUID();
        UUID remocaoId = UUID.randomUUID();
        when(repository.buscarTrimestre(any(LocalDate.class)))
                .thenReturn(Optional.of(periodo(trimestreId)));
        when(repository.bloquearAluno(alunoId))
                .thenReturn(Optional.of(new AlunoSaldo(alunoId, 100)));
        when(repository.inserirLancamento(alunoId, "SALDO_INICIAL", 40, null,
                false, trimestreId, null)).thenReturn(saldoInicialId);
        when(repository.inserirLancamento(alunoId, "AJUSTE", 12, "Correção",
                false, trimestreId, null)).thenReturn(ajusteId);
        when(repository.inserirLancamento(alunoId, "AJUSTE", -7, "Erro",
                false, trimestreId, null)).thenReturn(remocaoId);

        service.lancarSaldoInicial(alunoId, new SaldoInicialRequest(40, false));
        service.ajustarSaldo(alunoId, new AjusteDracmasRequest(12, " Correção "));
        service.removerDracmas(alunoId, new AjusteDracmasRequest(7, " Erro "));

        verify(notificacoes).notificar(alunoId, "DRACMAS", "Saldo inicial",
                "+40: saldo inicial", "DRACMAS", saldoInicialId);
        verify(notificacoes).notificar(alunoId, "DRACMAS", "Dracmas adicionadas",
                "+12: Correção", "DRACMAS", ajusteId);
        verify(notificacoes).notificar(alunoId, "DRACMAS", "Dracmas removidas",
                "-7: Erro", "DRACMAS", remocaoId);
    }

    @Test
    void remocaoMaiorQueSaldoNaoGeraLancamento() {
        UUID alunoId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        when(repository.buscarTrimestre(any(LocalDate.class)))
                .thenReturn(Optional.of(periodo(trimestreId)));
        when(repository.bloquearAluno(alunoId))
                .thenReturn(Optional.of(new AlunoSaldo(alunoId, 3)));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.removerDracmas(alunoId, new AjusteDracmasRequest(4, "Correção")));

        assertEquals(HttpStatus.CONFLICT, erro.status());
        assertEquals("SALDO_INSUFICIENTE", erro.codigo());
        verify(repository, never()).inserirLancamento(
                eq(alunoId), any(), Mockito.anyInt(), any(), Mockito.anyBoolean(), any(), any());
    }

    @Test
    void terceiraVisitaMarcaDecisaoEConcedeCreditoUmaUnicaVez() {
        UUID alunoId = UUID.randomUUID();
        UUID aulaId = UUID.randomUUID();
        UUID visitanteId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        UUID decisaoId = UUID.randomUUID();
        UUID visitaId = UUID.randomUUID();
        Periodo trimestre = periodo(trimestreId);
        when(repository.alunoAtivo(alunoId)).thenReturn(true);
        when(repository.buscarAula(aulaId))
                .thenReturn(Optional.of(new Aula(aulaId, "ATIVA", trimestre.inicio(), trimestreId)));
        when(repository.criarVisitante("Visitante", true)).thenReturn(visitanteId);
        when(repository.bloquearVisitante(visitanteId))
                .thenReturn(Optional.of(new Visitante(visitanteId, "Visitante", true)));
        when(repository.existeVisita(visitanteId, aulaId)).thenReturn(false);
        when(repository.bloquearVisitanteTrimestre(visitanteId, trimestreId)).thenReturn(Optional.empty());
        when(repository.criarVisitanteTrimestre(visitanteId, trimestreId, alunoId, true))
                .thenReturn(decisaoId);
        when(repository.criarVisita(visitanteId, trimestreId, aulaId)).thenReturn(visitaId);
        when(repository.buscarTrimestre(trimestreId)).thenReturn(Optional.of(trimestre));
        when(repository.contarVisitas(visitanteId, trimestre)).thenReturn(3);
        UUID professorId = UUID.randomUUID();
        when(repository.buscarProfessorId()).thenReturn(Optional.of(professorId));

        var response = service.registrarVisita(new RegistrarVisitaRequest(
                aulaId, alunoId, null, new NovoVisitanteRequest("Visitante", true)));

        assertEquals(visitaId, response.visitaId());
        assertEquals(true, response.creditouDracmas());
        assertEquals(8, response.dracmas());
        assertEquals(3, response.visitasNoTrimestre());
        assertEquals(decisaoId, response.decisaoPendenteId());
        verify(repository).inserirLancamento(alunoId, "VISITANTE", 8, null,
                true, trimestreId, decisaoId);
        verify(repository).marcarDecisaoPendente(decisaoId);
        verify(notificacoes).notificar(alunoId, "VISITANTE", "Dracmas por visitante",
                "+8: visitante convertido", "VISITANTE", decisaoId);
        verify(notificacoes).notificar(professorId, "VISITANTE", "Decisão de visitante pendente",
                "O visitante atingiu 3 visitas e aguarda sua decisão.", "VISITANTE", decisaoId);
    }

    @Test
    void visitaPosteriorNoMesmoTrimestreNaoConcedeNovoCredito() {
        UUID alunoId = UUID.randomUUID();
        UUID aulaId = UUID.randomUUID();
        UUID visitanteId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        UUID decisaoId = UUID.randomUUID();
        UUID visitaId = UUID.randomUUID();
        Periodo trimestre = periodo(trimestreId);
        when(repository.alunoAtivo(alunoId)).thenReturn(true);
        when(repository.buscarAula(aulaId))
                .thenReturn(Optional.of(new Aula(aulaId, "ATIVA", trimestre.inicio(), trimestreId)));
        when(repository.bloquearVisitante(visitanteId))
                .thenReturn(Optional.of(new Visitante(visitanteId, "Visitante", false)));
        when(repository.existeVisita(visitanteId, aulaId)).thenReturn(false);
        when(repository.bloquearVisitanteTrimestre(visitanteId, trimestreId))
                .thenReturn(Optional.of(new VisitanteTrimestre(decisaoId, "PENDENTE")));
        when(repository.criarVisita(visitanteId, trimestreId, aulaId)).thenReturn(visitaId);
        when(repository.buscarTrimestre(trimestreId)).thenReturn(Optional.of(trimestre));
        when(repository.contarVisitas(visitanteId, trimestre)).thenReturn(4);

        var response = service.registrarVisita(
                new RegistrarVisitaRequest(aulaId, alunoId, visitanteId, null));

        assertEquals(false, response.creditouDracmas());
        assertEquals(0, response.dracmas());
        assertEquals(decisaoId, response.decisaoPendenteId());
        verify(repository, never()).inserirLancamento(
                eq(alunoId), any(), Mockito.anyInt(), any(), Mockito.anyBoolean(), any(), any());
        verify(repository, never()).marcarDecisaoPendente(decisaoId);
        verify(notificacoes, never()).notificar(
                Mockito.any(), any(), any(), any(), any(), any());
    }

    private Periodo periodo(UUID id) {
        LocalDate hoje = LocalDate.now(ZoneId.of("America/Recife"));
        return new Periodo(id, "Trimestre atual", hoje.withDayOfMonth(1),
                hoje.withDayOfMonth(hoje.lengthOfMonth()));
    }
}
