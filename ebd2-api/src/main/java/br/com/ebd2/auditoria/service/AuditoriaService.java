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

@Service
public class AuditoriaService {

    private final AuditoriaRepository repository;

    public AuditoriaService(AuditoriaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public AuditoriaPaginaResponse listar(LocalDate de, LocalDate ate, String entidade, int page, int size) {
        if ((de != null && ate != null && de.isAfter(ate)) || page < 0 || size < 1 || size > 100) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "Os filtros ou a paginação solicitados são inválidos");
        }
        long total = repository.contar(de, ate, entidade);
        List<AuditoriaResponse> itens = repository.listar(de, ate, entidade, size, (long) page * size);
        int totalPages = total == 0 ? 0 : (int) ((total + size - 1) / size);
        return new AuditoriaPaginaResponse(
                itens, page, size, total, totalPages, page >= totalPages - 1);
    }
}
