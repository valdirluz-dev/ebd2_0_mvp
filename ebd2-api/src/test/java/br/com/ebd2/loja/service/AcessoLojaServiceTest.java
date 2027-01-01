package br.com.ebd2.loja.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.loja.dto.AcessoLojaResponse;
import br.com.ebd2.loja.repository.LojaAcessoRepository;
import br.com.ebd2.loja.repository.LojaAcessoRepository.AulaDaSemana;
import br.com.ebd2.loja.repository.LojaAcessoRepository.FrequenciaDaSemana;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mockito;

class AcessoLojaServiceTest {

    private final LojaAcessoRepository repository = Mockito.mock(LojaAcessoRepository.class);
    private final AcessoLojaService service = new AcessoLojaService(repository);
    private final UUID alunoId = UUID.randomUUID();
    private final LocalDate hoje = LocalDate.of(2026, 12, 31);
    private final LocalDate semanaInicio = LocalDate.of(2026, 12, 27);

    @BeforeEach
    void prepararSemana() {
        when(repository.listarAulasDaSemana(semanaInicio)).thenReturn(List.of());
    }

    @ParameterizedTest
    @CsvSource({
            "ATIVA,ATIVA",
            "ATIVA,CANCELADA",
            "ATIVA,AUSENTE",
            "CANCELADA,ATIVA",
            "CANCELADA,CANCELADA",
            "CANCELADA,AUSENTE",
            "AUSENTE,ATIVA",
            "AUSENTE,CANCELADA",
            "AUSENTE,AUSENTE"
    })
    void noveCombinacoesAtivasCanceladasEAusentes(String situacaoEbd, String situacaoDoutrina) {
        UUID ebdId = UUID.randomUUID();
        UUID doutrinaId = UUID.randomUUID();
        java.util.ArrayList<AulaDaSemana> aulas = new java.util.ArrayList<>();
        if (!"AUSENTE".equals(situacaoEbd)) {
            aulas.add(new AulaDaSemana(ebdId, "EBD", situacaoEbd));
        }
        if (!"AUSENTE".equals(situacaoDoutrina)) {
            aulas.add(new AulaDaSemana(doutrinaId, "DOUTRINA", situacaoDoutrina));
        }
        when(repository.listarAulasDaSemana(semanaInicio)).thenReturn(aulas);

        if ("ATIVA".equals(situacaoEbd) && "ATIVA".equals(situacaoDoutrina)) {
            when(repository.listarSituacoesFrequencia(alunoId, List.of(ebdId, doutrinaId)))
                    .thenReturn(List.of(
                            new FrequenciaDaSemana(ebdId, "P"),
                            new FrequenciaDaSemana(doutrinaId, "FJ")));
        }

        AcessoLojaResponse resposta = service.calcularAcesso(alunoId, hoje);

        if ("ATIVA".equals(situacaoEbd) && "ATIVA".equals(situacaoDoutrina)) {
            assertEquals(true, resposta.podeComprar());
            assertEquals(null, resposta.motivo());
        } else {
            assertEquals(false, resposta.podeComprar());
            assertEquals("SEM_EBD_NA_SEMANA", resposta.motivo());
        }
    }

    @Test
    void frequenciaFImpedeCompra() {
        UUID ebdId = UUID.randomUUID();
        UUID doutrinaId = UUID.randomUUID();
        when(repository.listarAulasDaSemana(semanaInicio)).thenReturn(List.of(
                new AulaDaSemana(ebdId, "EBD", "ATIVA"),
                new AulaDaSemana(doutrinaId, "DOUTRINA", "ATIVA")));
        when(repository.listarSituacoesFrequencia(alunoId, List.of(ebdId, doutrinaId)))
                .thenReturn(List.of(
                        new FrequenciaDaSemana(ebdId, "F"),
                        new FrequenciaDaSemana(doutrinaId, "P")));

        AcessoLojaResponse resposta = service.calcularAcesso(alunoId, hoje);

        assertEquals(false, resposta.podeComprar());
        assertEquals("FALTA_EBD", resposta.motivo());
    }

    @Test
    void frequenciaNaoRegistradaImpedeCompra() {
        UUID ebdId = UUID.randomUUID();
        UUID doutrinaId = UUID.randomUUID();
        when(repository.listarAulasDaSemana(semanaInicio)).thenReturn(List.of(
                new AulaDaSemana(ebdId, "EBD", "ATIVA"),
                new AulaDaSemana(doutrinaId, "DOUTRINA", "ATIVA")));
        when(repository.listarSituacoesFrequencia(alunoId, List.of(ebdId, doutrinaId)))
                .thenReturn(List.of(new FrequenciaDaSemana(doutrinaId, "P")));

        AcessoLojaResponse resposta = service.calcularAcesso(alunoId, hoje);

        assertEquals(false, resposta.podeComprar());
        assertEquals("FALTA_EBD", resposta.motivo());
    }

    @Test
    void aulaCanceladaSemRealocacaoImpedeCompra() {
        UUID ebdId = UUID.randomUUID();
        UUID doutrinaId = UUID.randomUUID();
        when(repository.listarAulasDaSemana(semanaInicio)).thenReturn(List.of(
                new AulaDaSemana(ebdId, "EBD", "CANCELADA"),
                new AulaDaSemana(doutrinaId, "DOUTRINA", "ATIVA")));

        AcessoLojaResponse resposta = service.calcularAcesso(alunoId, hoje);

        assertEquals(false, resposta.podeComprar());
        assertEquals("SEM_EBD_NA_SEMANA", resposta.motivo());
    }
}
