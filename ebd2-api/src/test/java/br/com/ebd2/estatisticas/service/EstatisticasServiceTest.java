package br.com.ebd2.estatisticas.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.parametro.ParametroService;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.estatisticas.repository.EstatisticasRepository;
import br.com.ebd2.estatisticas.repository.EstatisticasRepository.Periodo;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class EstatisticasServiceTest {

    @Mock
    private EstatisticasRepository repository;

    @Mock
    private ParametroService parametros;

    @InjectMocks
    private EstatisticasService service;

    private final UUID periodoId = UUID.randomUUID();

    @Test
    void turmaRetornaListasVaziasQuandoNaoHaDados() {
        Periodo periodo = new Periodo(periodoId, "1º trimestre",
                LocalDate.of(2027, 1, 1), LocalDate.of(2027, 3, 31));
        when(repository.buscarPeriodo(periodoId)).thenReturn(Optional.of(periodo));
        when(parametros.obter("PRESENCA_MINIMA_ATIVO_PCT")).thenReturn(40);
        when(repository.listarFrequenciaPorAula(periodoId)).thenReturn(List.of());
        when(repository.listarDracmasPorGrupo(periodoId)).thenReturn(List.of());
        when(repository.listarEvolucao(periodoId)).thenReturn(List.of());
        when(repository.listarAusentes(periodoId)).thenReturn(List.of());
        when(repository.listarInativos(periodoId, 40)).thenReturn(List.of());

        var resposta = service.turma(periodoId);

        assertEquals(List.of(), resposta.frequenciaPorAula());
        assertEquals(List.of(), resposta.dracmasPorCriterio());
        assertEquals(List.of(), resposta.evolucao());
        assertEquals(List.of(), resposta.ausentes());
        assertEquals(List.of(), resposta.inativos());
    }

    @Test
    void turmaRetorna404QuandoPeriodoNaoExiste() {
        when(repository.buscarPeriodo(periodoId)).thenReturn(Optional.empty());

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.turma(periodoId));

        assertEquals("NAO_ENCONTRADO", erro.codigo());
    }
}
