package br.com.ebd2.comum.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.com.ebd2.material.armazenamento.ArmazenamentoIndisponivelException;
import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.postgresql.util.PSQLException;
import org.postgresql.util.PSQLState;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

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
    void sqlstate42703RegistraStackTraceSemExporDetalhesNaResposta() {
        MockHttpServletRequest request = requestMateriais();

        var response = handler.tratarDemais(new RuntimeException(erroColunaIndefinida()), request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals("ERRO_INTERNO", response.getBody().codigo());
        assertFalse(response.getBody().toString().contains(MENSAGEM_POSTGRES));
        String log = mensagemLog();
        assertTrue(log.contains("SQLSTATE=42703"));
        assertTrue(log.contains("operacao=materiais.listar"));
        assertTrue(log.contains("metodo=GET"));
        assertTrue(log.contains("rota=/api/v1/materiais"));
        assertTrue(log.contains("requestId=" + REQUEST_ID));
        assertTrue(appender.list.getFirst().getThrowableProxy().getStackTraceElementProxyArray().length > 0);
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
        assertTrue(log.contains("metodo=GET"));
        assertTrue(log.contains("rota=/api/v1/materiais"));
        assertTrue(log.contains("requestId=" + REQUEST_ID));
        assertTrue(appender.list.getFirst().getThrowableProxy().getStackTraceElementProxyArray().length > 0);
    }

    @Test
    void erroInternoRegistraStackTraceSemQueryStringOuParametros() {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/exemplo");
        request.setQueryString("token=segredo&senha=secreta");
        request.addParameter("filtro", "valor-sensivel");

        var response = handler.tratarDemais(new IllegalStateException("Falha interna"), request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        String log = mensagemLog();
        assertTrue(log.contains("metodo=POST"));
        assertTrue(log.contains("rota=/api/v1/exemplo"));
        assertTrue(log.contains("requestId=" + REQUEST_ID));
        assertFalse(log.contains("segredo"));
        assertFalse(log.contains("secreta"));
        assertFalse(log.contains("valor-sensivel"));
        assertTrue(appender.list.getFirst().getThrowableProxy().getStackTraceElementProxyArray().length > 0);
    }

    @Test
    void recursoNaoEncontradoRetorna404() {
        var exception = new NoResourceFoundException(
                HttpMethod.GET, "/api/v1/inexistente", "/api/v1/inexistente");

        var response = handler.tratarRecursoNaoEncontrado(exception, requestMateriais());

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals("NAO_ENCONTRADO", response.getBody().codigo());
    }

    @Test
    void tipoDeArgumentoInvalidoRetorna400() {
        var exception = new MethodArgumentTypeMismatchException(
                "invalido", Long.class, "id", null, null);

        var response = handler.tratarTipoArgumentoInvalido(exception, requestMateriais());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("VALIDACAO", response.getBody().codigo());
    }

    @Test
    void parametroObrigatorioAusenteRetorna400() {
        var exception = new MissingServletRequestParameterException("pagina", "int");

        var response = handler.tratarParametroAusente(exception, requestMateriais());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("VALIDACAO", response.getBody().codigo());
    }

    private MockHttpServletRequest requestMateriais() {
        return new MockHttpServletRequest("GET", "/api/v1/materiais");
    }

    private PSQLException erroColunaIndefinida() {
        return new PSQLException(MENSAGEM_POSTGRES, PSQLState.UNDEFINED_COLUMN);
    }

    private String mensagemLog() {
        return appender.list.stream()
                .map(ILoggingEvent::getFormattedMessage)
                .reduce("", (anterior, atual) -> anterior + "\n" + atual);
    }
}
