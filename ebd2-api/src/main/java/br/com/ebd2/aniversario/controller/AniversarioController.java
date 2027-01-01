package br.com.ebd2.aniversario.controller;

import br.com.ebd2.aniversario.dto.AniversarioResponse;
import br.com.ebd2.aniversario.service.AniversarioService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/aniversario")
public class AniversarioController {

    private final AniversarioService service;

    public AniversarioController(AniversarioService service) {
        this.service = service;
    }

    @PostMapping("/resgatar")
    @PreAuthorize("hasRole('ALUNO')")
    @SecurityRequirement(name = "bearerAuth")
    public AniversarioResponse resgatar() {
        return service.resgatar();
    }
}
