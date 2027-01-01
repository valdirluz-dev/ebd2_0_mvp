package br.com.ebd2.comum.parametro;

import java.util.List;

import br.com.ebd2.comum.parametro.ParametroService.ParametroResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class ParametroController {

    private final ParametroService service;

    public ParametroController(ParametroService service) {
        this.service = service;
    }

    @GetMapping("/parametros")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public List<ParametroResponse> listar() {
        return service.listar();
    }

    @PutMapping("/parametros/{chave}")
    @PreAuthorize("hasRole('PROFESSOR')")
    @SecurityRequirement(name = "bearerAuth")
    public ParametroResponse atualizar(
            @PathVariable String chave,
            @Valid @RequestBody AtualizarParametroRequest request) {
        return service.atualizar(chave, request.valor());
    }
}
