package br.com.ebd2.comum.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.when;

import br.com.ebd2.material.armazenamento.ArmazenamentoIndisponivelException;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.postgresql.util.PSQLException;
import org.postgresql.util.PSQLState;
import org.postgresql.util.ServerErrorMessage;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;

class GlobalExceptionHandlerTest {

    private static final String REQUEST_ID = "req-diagnostico-42703";
    private static final String MENSAGEM_POSTGRES = "column tamanho_bytes does not exist";

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();
    private final Logger logger = (Logger) LoggerFactory.getLogger(GlobalExceptionHandler.class);
    private final ListAppender<ILoggingEvent> appender = new ListAppender<>();

    @BeforeEach
    void setUp() {
        appender.start();
        logger.addAppender(appender);
        MDC.put("requestId", REQUEST_ID);
    }

    @AfterEach
    void tearDown() {
        MDC.remove("requestId");
        logger.detachAppender(appender);
        appender.stop();
    }

    @Test
    void sqlstate42703RegistraMensagemPostgresSemExporNaResposta() {
        MockHttpServletRequest request = requestMateriais();

        var response = handler.tratarDemais(new RuntimeException(erroColunaIndefinida()), request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("ERRO_INTERNO", response.getBody().codigo());
        assertFalse(response.getBody().toString().contains(MENSAGEM_POSTGRES));
        String log = mensagemLog();
        assertTrue(log.contains("SQLSTATE=42703"));
        assertTrue(log.contains("operacao=materiais.listar"));
        assertTrue(log.contains("mensagemPostgres=" + MENSAGEM_POSTGRES));
        assertTrue(log.contains("requestId=" + REQUEST_ID));
    }

    @Test
    void sqlstate42703NoArmazenamentoRegistraOperacaoSecundaria() {
        MockHttpServletRequest request = requestMateriais();
        ArmazenamentoIndisponivelException exception =
                new ArmazenamentoIndisponivelException(erroColunaIndefinida());

        var response = handler.tratarRegra(exception, request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("ERRO_INTERNO", response.getBody().codigo());
        assertFalse(response.getBody().toString().contains(MENSAGEM_POSTGRES));
        String log = mensagemLog();
        assertTrue(log.contains("operacao=materiais.armazenamento.tamanhos"));
        assertTrue(log.contains("mensagemPostgres=" + MENSAGEM_POSTGRES));
        assertTrue(log.contains("requestId=" + REQUEST_ID));
    }

    private MockHttpServletRequest requestMateriais() {
        return new MockHttpServletRequest("GET", "/api/v1/materiais");
    }

    private PSQLException erroColunaIndefinida() {
        PSQLException exception = spy(new PSQLException(
                MENSAGEM_POSTGRES, PSQLState.UNDEFINED_COLUMN));
        ServerErrorMessage serverErrorMessage = mock(ServerErrorMessage.class);
        when(serverErrorMessage.getMessage()).thenReturn(MENSAGEM_POSTGRES);
        when(exception.getServerErrorMessage()).thenReturn(serverErrorMessage);
        return exception;
    }

    private String mensagemLog() {
        return appender.list.stream()
                .map(ILoggingEvent::getFormattedMessage)
                .reduce("", (anterior, atual) -> anterior + "\n" + atual);
    }
}
