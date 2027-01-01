package br.com.ebd2.loja.controller;

import br.com.ebd2.loja.dto.AcessoLojaResponse;
import br.com.ebd2.loja.service.AcessoLojaService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AcessoLojaController {

    private final AcessoLojaService service;

    public AcessoLojaController(AcessoLojaService service) {
        this.service = service;
    }

    @GetMapping("/alunos/{alunoId}/acesso-loja")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public AcessoLojaResponse consultar(@PathVariable String alunoId) {
        return service.consultar(alunoId);
    }

    @GetMapping("/alunos/me/acesso-loja")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public AcessoLojaResponse consultarMeuAcesso() {
        return service.consultar("me");
    }
}
