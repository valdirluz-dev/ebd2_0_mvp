package br.com.ebd2.auditoria.dto;

import java.util.List;

public record AuditoriaPaginaResponse(
        List<AuditoriaResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean last) {
}
