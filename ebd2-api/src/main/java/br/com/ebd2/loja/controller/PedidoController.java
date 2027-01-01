package br.com.ebd2.loja.controller;

import br.com.ebd2.loja.dto.CompraResponse;
import br.com.ebd2.loja.dto.ConsolidadoPedidosResponse;
import br.com.ebd2.loja.dto.CriarPedidoRequest;
import br.com.ebd2.loja.dto.PedidoResponse;
import br.com.ebd2.loja.service.PedidoService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@Validated
@RestController
@RequestMapping("/api/v1/pedidos")
public class PedidoController {

    private final PedidoService service;

    public PedidoController(PedidoService service) {
        this.service = service;
    }

    @PostMapping
    @PreAuthorize("hasRole('ALUNO')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<CompraResponse> comprar(@Valid @RequestBody CriarPedidoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.comprar(request));
    }

    @GetMapping
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PaginaResponse<PedidoResponse> listar(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String tipo,
            @RequestParam(required = false) UUID alunoId,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return service.listarProfessor(status, tipo, alunoId, page, size);
    }

    @GetMapping("/consolidado")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ConsolidadoPedidosResponse consolidado(
            @RequestParam(required = false) String status) {
        return service.consolidado(status);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public PedidoResponse buscar(@PathVariable UUID id) {
        return service.buscar(id);
    }

    @PostMapping("/{id}/cancelar")
    @PreAuthorize("hasAnyRole('ALUNO', 'PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PedidoResponse cancelar(@PathVariable UUID id) {
        return service.cancelar(id);
    }

    @PostMapping("/{id}/comprado")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PedidoResponse marcarComprado(@PathVariable UUID id) {
        return service.marcarComprado(id);
    }

    @PostMapping("/{id}/entregue")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public PedidoResponse marcarEntregue(@PathVariable UUID id) {
        return service.marcarEntregue(id);
    }
}
