package br.com.ebd2.auditoria.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;

import java.time.LocalDate;

import br.com.ebd2.auditoria.repository.AuditoriaRepository;
import br.com.ebd2.comum.web.ErroApiException;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.json.JsonMapper;

class AuditoriaServiceTest {

    private final AuditoriaRepository repository = Mockito.mock(AuditoriaRepository.class);
    private final AuditoriaService service = new AuditoriaService(repository, JsonMapper.builder().build());

    @Test
    void rejeitaIntervaloDeDatasInvertidoAntesDeConsultarRepositorio() {
        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.listar(LocalDate.of(2026, 12, 2), LocalDate.of(2026, 12, 1),
                        null, 0, 20));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        assertEquals("VALIDACAO", erro.codigo());
        verifyNoInteractions(repository);
    }

    @Test
    void rejeitaTamanhoDePaginaAcimaDoLimite() {
        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.listar(null, null, null, 0, 101));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        verifyNoInteractions(repository);
    }
}
