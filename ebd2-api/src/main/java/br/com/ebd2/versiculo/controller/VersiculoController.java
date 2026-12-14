package br.com.ebd2.versiculo.controller;

import java.util.List;

import br.com.ebd2.versiculo.dto.VersiculoRequest;
import br.com.ebd2.versiculo.dto.VersiculosLoteRequest;
import br.com.ebd2.versiculo.dto.VersiculoResponse;
import br.com.ebd2.versiculo.dto.VersiculosLoteResponse;
import br.com.ebd2.versiculo.service.VersiculoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/versiculos")
public class VersiculoController {

    private final VersiculoService service;

    public VersiculoController(VersiculoService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Lista os versículos cadastrados")
    public List<VersiculoResponse> listar() {
        return service.listar();
    }

    @PostMapping("/lote")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Cadastra versículos em lote")
    public ResponseEntity<VersiculosLoteResponse> cadastrarLote(
            @Valid @RequestBody VersiculosLoteRequest request) {
        return ResponseEntity.ok(new VersiculosLoteResponse(service.cadastrarLote(request.versiculos())));
    }
}
