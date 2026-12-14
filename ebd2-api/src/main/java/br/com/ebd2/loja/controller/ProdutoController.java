package br.com.ebd2.loja.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.loja.dto.AtualizarProdutoRequest;
import br.com.ebd2.loja.dto.CriarProdutoRequest;
import br.com.ebd2.loja.dto.ProdutoResponse;
import br.com.ebd2.loja.service.ProdutoService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/produtos")
public class ProdutoController {

    private final ProdutoService service;

    public ProdutoController(ProdutoService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("!#root.args[1] or hasRole('PROFESSOR')")
    public List<ProdutoResponse> listar(
            @RequestParam(required = false) String tipo,
            @RequestParam(defaultValue = "false") boolean incluirInativos) {
        return service.listar(tipo, incluirInativos);
    }

    @GetMapping("/{produtoId}")
    public ProdutoResponse buscar(@PathVariable UUID produtoId) {
        return service.buscar(produtoId);
    }

    @PostMapping
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<ProdutoResponse> criar(@Valid @RequestBody CriarProdutoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.criar(request));
    }

    @PutMapping("/{produtoId}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ProdutoResponse atualizar(@PathVariable UUID produtoId,
            @Valid @RequestBody AtualizarProdutoRequest request) {
        return service.atualizar(produtoId, request);
    }
}
