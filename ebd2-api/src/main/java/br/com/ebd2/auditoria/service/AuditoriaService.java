package br.com.ebd2.auditoria.service;

import java.time.LocalDate;
import java.util.List;

import br.com.ebd2.auditoria.dto.AuditoriaPaginaResponse;
import br.com.ebd2.auditoria.dto.AuditoriaResponse;
import br.com.ebd2.auditoria.repository.AuditoriaRepository;
import br.com.ebd2.comum.web.ErroApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.PageRequest;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
public class AuditoriaService {

    private final AuditoriaRepository repository;
    private final JsonMapper jsonMapper;

    public AuditoriaService(AuditoriaRepository repository, JsonMapper jsonMapper) {
        this.repository = repository;
        this.jsonMapper = jsonMapper;
    }

    @Transactional(readOnly = true)
    public AuditoriaPaginaResponse listar(LocalDate de, LocalDate ate, String entidade, int page, int size) {
        if ((de != null && ate != null && de.isAfter(ate)) || page < 0 || size < 1 || size > 100) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Os filtros ou a paginação solicitados são inválidos");
        }
        var resultado = repository.listar(
                de, ate, entidade == null || entidade.isBlank() ? null : entidade.strip(),
                PageRequest.of(page, size));
        long total = resultado.getTotalElements();
        List<AuditoriaResponse> itens = resultado.getContent().stream()
                .map(this::resposta)
                .toList();
        int totalPages = total == 0 ? 0 : (int) ((total + size - 1) / size);
        return new AuditoriaPaginaResponse(
                itens, page, size, total, totalPages, page >= totalPages - 1);
    }

    private AuditoriaResponse resposta(AuditoriaRepository.AuditoriaLinha linha) {
        return new AuditoriaResponse(
                linha.getId(),
                linha.getNomeUsuario() == null ? null : new AuditoriaResponse.Ator(linha.getNomeUsuario()),
                linha.getAcao(),
                linha.getEntidade(),
                linha.getEntidadeId(),
                json(linha.getDadosAntes()),
                json(linha.getDadosDepois()),
                linha.getCreatedAt());
    }

    private JsonNode json(String valor) {
        if (valor == null) {
            return null;
        }
        try {
            return jsonMapper.readTree(valor);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Dados JSON inválidos no log de auditoria", exception);
        }
    }
}
