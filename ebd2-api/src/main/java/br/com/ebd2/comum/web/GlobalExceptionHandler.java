package br.com.ebd2.comum.web;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.postgresql.util.PSQLException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ErroApiException.class)
    ResponseEntity<ErroApi> tratarRegra(ErroApiException exception, HttpServletRequest request) {
        PSQLException postgresException = encontrarPSQLException(exception);
        if (postgresException != null && "42703".equals(postgresException.getSQLState())) {
            return tratarErroBanco(exception, request);
        }
        return resposta(exception.status(), exception.codigo(), exception.getMessage(), request,
                List.of(), exception.detalhes());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErroApi> tratarValidacao(MethodArgumentNotValidException exception, HttpServletRequest request) {
        List<ErroApi.ErroCampo> erros = exception.getBindingResult().getFieldErrors().stream()
                .map(this::erroCampo)
                .toList();
        return resposta(HttpStatus.BAD_REQUEST, "VALIDACAO", "Um ou mais campos são inválidos",
                request, erros, Map.of());
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ErroApi> tratarConstraint(ConstraintViolationException exception, HttpServletRequest request) {
        List<ErroApi.ErroCampo> erros = exception.getConstraintViolations().stream()
                .map(erro -> new ErroApi.ErroCampo(erro.getPropertyPath().toString(), erro.getMessage()))
                .toList();
        return resposta(HttpStatus.BAD_REQUEST, "VALIDACAO", "Um ou mais campos são inválidos",
                request, erros, Map.of());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErroApi> tratarJsonInvalido(HttpMessageNotReadableException exception, HttpServletRequest request) {
        return resposta(HttpStatus.BAD_REQUEST, "VALIDACAO", "O corpo da requisição é inválido",
                request, List.of(), Map.of());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<ErroApi> tratarRecursoNaoEncontrado(NoResourceFoundException exception,
            HttpServletRequest request) {
        return resposta(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Recurso não encontrado",
                request, List.of(), Map.of());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ResponseEntity<ErroApi> tratarTipoArgumentoInvalido(MethodArgumentTypeMismatchException exception,
            HttpServletRequest request) {
        return resposta(HttpStatus.BAD_REQUEST, "VALIDACAO", "Um ou mais campos são inválidos",
                request, List.of(), Map.of());
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    ResponseEntity<ErroApi> tratarParametroAusente(MissingServletRequestParameterException exception,
            HttpServletRequest request) {
        return resposta(HttpStatus.BAD_REQUEST, "VALIDACAO", "Um ou mais campos são inválidos",
                request, List.of(), Map.of());
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ErroApi> tratarArquivoGrande(MaxUploadSizeExceededException exception,
            HttpServletRequest request) {
        if ("POST".equals(request.getMethod())
                && "/api/v1/imagens".equals(request.getRequestURI())) {
            return resposta(HttpStatus.PAYLOAD_TOO_LARGE, "IMAGEM_GRANDE_DEMAIS",
                    "A imagem excede o limite de 5 MB", request, List.of(), Map.of());
        }
        return resposta(HttpStatus.PAYLOAD_TOO_LARGE, "ARQUIVO_GRANDE_DEMAIS",
                "O arquivo excede o limite permitido", request, List.of(), Map.of());
    }

    @ExceptionHandler(AuthenticationException.class)
    ResponseEntity<ErroApi> tratarAutenticacao(AuthenticationException exception, HttpServletRequest request) {
        return resposta(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                "Autenticação necessária", request, List.of(), Map.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ErroApi> tratarPermissao(AccessDeniedException exception, HttpServletRequest request) {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication instanceof AnonymousAuthenticationToken) {
            return resposta(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Autenticação necessária", request, List.of(), Map.of());
        }
        return resposta(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Acesso não permitido",
                request, List.of(), Map.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErroApi> tratarIntegridade(DataIntegrityViolationException exception, HttpServletRequest request) {
        return tratarErroBanco(exception, request);
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ErroApi> tratarDemais(Exception exception, HttpServletRequest request) {
        if (encontrarSqlException(exception) != null) {
            return tratarErroBanco(exception, request);
        }
        LOGGER.error("Erro interno metodo={} rota={} requestId={}",
                request.getMethod(), request.getRequestURI(), MDC.get("requestId"), exception);
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "ERRO_INTERNO", "Ocorreu um erro interno",
                request, List.of(), Map.of());
    }

    private ErroApi.ErroCampo erroCampo(FieldError erro) {
        return new ErroApi.ErroCampo(erro.getField(), erro.getDefaultMessage());
    }

    private ResponseEntity<ErroApi> resposta(HttpStatus status, String codigo, String mensagem,
            HttpServletRequest request, List<ErroApi.ErroCampo> erros, Map<String, Object> detalhes) {
        return ResponseEntity.status(status)
                .body(ErroApi.criar(status, codigo, mensagem, request.getRequestURI(), erros, detalhes));
    }

    private ResponseEntity<ErroApi> tratarErroBanco(Throwable throwable, HttpServletRequest request) {
        SQLException sqlException = encontrarSqlException(throwable);
        String mensagemSql = mensagemSql(throwable);
        String constraint = encontrarConstraint(throwable);
        SqlMapping mapping = mappingConstraint(constraint);
        if (mapping == null && sqlException != null) {
            mapping = mappingSqlState(sqlException.getSQLState(), mensagemSql, request.getRequestURI());
        }
        String sqlState = sqlException == null ? null : sqlException.getSQLState();
        LOGGER.error("Erro de banco SQLSTATE={} metodo={} rota={} operacao={} requestId={}",
                sqlState, request.getMethod(), request.getRequestURI(), operacaoBanco(throwable, request),
                MDC.get("requestId"), throwable);
        if (mapping == null) {
            return resposta(HttpStatus.INTERNAL_SERVER_ERROR, "ERRO_INTERNO", "Ocorreu um erro interno",
                    request, List.of(), Map.of());
        }
        return resposta(mapping.status(), mapping.codigo(), mapping.mensagem(), request, List.of(), Map.of());
    }

    private SQLException encontrarSqlException(Throwable throwable) {
        for (Throwable atual = throwable; atual != null; atual = atual.getCause()) {
            if (atual instanceof SQLException sqlException) {
                return sqlException;
            }
        }
        return null;
    }

    private PSQLException encontrarPSQLException(Throwable throwable) {
        for (Throwable atual = throwable; atual != null; atual = atual.getCause()) {
            if (atual instanceof PSQLException postgresException) {
                return postgresException;
            }
        }
        return null;
    }

    private String operacaoBanco(Throwable throwable, HttpServletRequest request) {
        boolean armazenamentoIndisponivel = false;
        for (Throwable atual = throwable; atual != null; atual = atual.getCause()) {
            if (atual instanceof ErroApiException erro
                    && "ARMAZENAMENTO_INDISPONIVEL".equals(erro.codigo())) {
                armazenamentoIndisponivel = true;
                break;
            }
        }
        if (armazenamentoIndisponivel && "GET".equals(request.getMethod())
                && "/api/v1/materiais".equals(request.getRequestURI())) {
            return "materiais.armazenamento.tamanhos";
        }
        if (armazenamentoIndisponivel) {
            return "materiais.armazenamento";
        }
        if ("GET".equals(request.getMethod()) && "/api/v1/materiais".equals(request.getRequestURI())) {
            return "materiais.listar";
        }
        return "api";
    }

    private String mensagemSql(Throwable throwable) {
        StringBuilder mensagem = new StringBuilder();
        for (Throwable atual = throwable; atual != null; atual = atual.getCause()) {
            if (atual instanceof SQLException sqlException && sqlException.getMessage() != null) {
                mensagem.append(' ').append(sqlException.getMessage());
            }
        }
        return mensagem.toString();
    }

    private String encontrarConstraint(Throwable throwable) {
        String mensagem = mensagemSql(throwable);
        for (String nome : List.of(
                "ck_usuario_saldo", "uq_usuario_nome_usuario_ci", "uq_aula_tipo_data",
                "uq_lancamento_criterio_aula", "uq_visita_visitante_aula",
                "uq_lancamento_aniversario", "ex_periodo_sem_sobreposicao",
                "uq_periodo_tipo_rotulo", "uq_tema_ui_kit_manifesto_slug")) {
            if (mensagem.contains(nome)) {
                return nome;
            }
        }
        return null;
    }

    private SqlMapping mappingConstraint(String constraint) {
        if (constraint == null) {
            return null;
        }
        return switch (constraint) {
            case "ck_usuario_saldo" -> conflito("SALDO_INSUFICIENTE", "Saldo insuficiente");
            case "uq_usuario_nome_usuario_ci" -> conflito("NOME_USUARIO_EM_USO",
                    "Nome de usuário já está em uso");
            case "uq_aula_tipo_data" -> conflito("AULA_DUPLICADA", "Já existe uma aula com esses dados");
            case "uq_lancamento_criterio_aula" -> conflito("CRITERIO_DUPLICADO",
                    "Critério já lançado para esta aula");
            case "uq_visita_visitante_aula" -> conflito("VISITA_DUPLICADA",
                    "Visita já registrada para esta aula");
            case "ex_periodo_sem_sobreposicao" -> conflito("PERIODO_SOBREPOSTO",
                    "O período se sobrepõe a outro período");
            case "uq_periodo_tipo_rotulo" -> conflito("PERIODO_ROTULO_EM_USO",
                    "Já existe um período com esse rótulo");
            case "uq_tema_ui_kit_manifesto_slug" -> conflito("MANIFESTO_ID_EM_USO",
                    "O id do manifesto já está em uso");
            default -> null;
        };
    }

    private SqlMapping mappingSqlState(String sqlState, String mensagem, String path) {
        if ("23514".equals(sqlState)) {
            if (mensagem.contains("não contíguos")) {
                return conflito("PERIODO_NAO_CONTIGUO", "Os períodos devem ser contíguos");
            }
            if (mensagem.contains("registros de outro trimestre")) {
                return path.contains("/periodos")
                        ? conflito("PERIODO_VIZINHO_COM_LANCAMENTOS",
                                "O período vizinho possui registros")
                        : conflito("REALOCACAO_ENTRE_TRIMESTRES",
                                "A aula não pode ser realocada entre trimestres com registros");
            }
        }
        if ("P0001".equals(sqlState)) {
            if (mensagem.contains("encerrado")) {
                return conflito("PERIODO_ENCERRADO", "O período está encerrado");
            }
            if (mensagem.contains("Sem período") || mensagem.contains("sem período")) {
                return conflito("SEM_PERIODO_PARA_DATA", "Não existe período para a data informada");
            }
            if (mensagem.contains("AULA_COM_REGISTROS") || mensagem.contains("possui registros")) {
                return conflito("AULA_COM_REGISTROS", "A aula possui frequência, visita ou lançamento");
            }
            if (mensagem.contains("já passou")) {
                return conflito("AULA_PASSADA", "A data da aula já passou");
            }
            if (mensagem.contains("Aula cancelada")) {
                return conflito("AULA_CANCELADA", "A aula está cancelada");
            }
            if (mensagem.contains("Critério só para aluno presente")) {
                return conflito("ALUNO_NAO_PRESENTE", "O critério só pode ser lançado para aluno presente");
            }
            if (mensagem.contains("Limite de rejeições")) {
                return conflito("JUSTIFICATIVA_LIMITE_REJEICOES", "Limite de rejeições atingido");
            }
            if (mensagem.contains("já decidida")) {
                return conflito("JUSTIFICATIVA_JA_DECIDIDA", "A justificativa já foi decidida");
            }
        }
        return null;
    }

    private SqlMapping conflito(String codigo, String mensagem) {
        return new SqlMapping(HttpStatus.CONFLICT, codigo, mensagem);
    }

    private record SqlMapping(HttpStatus status, String codigo, String mensagem) {
    }
}
