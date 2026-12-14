package br.com.ebd2.calendario.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.calendario.dto.AulaResponse;
import br.com.ebd2.calendario.dto.AtualizarUltimaRequest;
import br.com.ebd2.calendario.repository.CalendarioRepository;
import br.com.ebd2.comum.web.ErroApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

class CalendarioServiceTest {

    private final CalendarioRepository repository = Mockito.mock(CalendarioRepository.class);
    private CalendarioService service;

    @BeforeEach
    void setUp() {
        service = new CalendarioService(repository);
    }

    @Test
    void aulaComRegistrosNaoPodeSerRemovida() {
        UUID id = UUID.randomUUID();
        when(repository.buscarAula(id)).thenReturn(Optional.of(aula(id, "EBD", "ATIVA")));
        when(repository.temRegistros(id)).thenReturn(true);

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.removerAula(id));

        assertEquals("AULA_COM_REGISTROS", erro.codigo());
        verify(repository, never()).removerAula(id);
    }

    @Test
    void ultimaDoTrimestreSoPodeSerMarcadaEmEbd() {
        UUID id = UUID.randomUUID();
        when(repository.buscarAula(id)).thenReturn(Optional.of(aula(id, "DOUTRINA", "ATIVA")));

        ErroApiException erro = assertThrows(ErroApiException.class,
                () -> service.atualizarUltima(id, new AtualizarUltimaRequest(true)));

        assertEquals("AULA_NAO_EBD", erro.codigo());
        verify(repository, never()).atualizarUltima(id, true);
    }

    private AulaResponse aula(UUID id, String tipo, String status) {
        LocalDate data = LocalDate.of(2026, 10, 4);
        return new AulaResponse(id, tipo, data, data, status, false, false);
    }
}
