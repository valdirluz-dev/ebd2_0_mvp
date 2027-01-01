package br.com.ebd2.loja.controller;

import java.util.UUID;

import br.com.ebd2.loja.dto.PedidoResponse;
import br.com.ebd2.loja.service.PedidoService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/alunos")
public class PedidoAlunoController {

    private final PedidoService service;

    public PedidoAlunoController(PedidoService service) {
        this.service = service;
    }

    @GetMapping("/{alunoId}/pedidos")
    @PreAuthorize("hasRole('PROFESSOR') or principal.id() == #alunoId")
    @SecurityRequirement(name = "bearerAuth")
    public PaginaResponse<PedidoResponse> listar(
            @PathVariable UUID alunoId,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listarAluno(alunoId, status, page, size);
    }
}
