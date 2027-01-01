package br.com.ebd2.notificacao.controller;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.notificacao.dto.EnviarMensagemRequest;
import br.com.ebd2.notificacao.dto.NotificacaoContagemResponse;
import br.com.ebd2.notificacao.dto.NotificacaoResponse;
import br.com.ebd2.notificacao.service.NotificacaoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notificacoes")
@PreAuthorize("isAuthenticated()")
@SecurityRequirement(name = "bearerAuth")
public class NotificacaoController {

    private final NotificacaoService service;

    public NotificacaoController(NotificacaoService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista as notificações do usuário autenticado")
    public List<NotificacaoResponse> listar(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        return service.listar(usuario.id());
    }

    @GetMapping("/contagem")
    @Operation(summary = "Conta notificações não lidas do usuário autenticado")
    public NotificacaoContagemResponse contar(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        return new NotificacaoContagemResponse(service.contarNaoLidas(usuario.id()));
    }

    @PostMapping("/{id}/ler")
    @Operation(summary = "Marca uma notificação como lida")
    public ResponseEntity<Void> marcarLida(
            @PathVariable UUID id, @AuthenticationPrincipal UsuarioPrincipal usuario) {
        service.marcarLida(id, usuario.id());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/ler-todas")
    @Operation(summary = "Marca todas as notificações como lidas")
    public ResponseEntity<Void> marcarTodasLidas(@AuthenticationPrincipal UsuarioPrincipal usuario) {
        service.marcarTodasLidas(usuario.id());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/mensagens")
    @PreAuthorize("hasRole('PROFESSOR')")
    @Operation(summary = "Envia uma mensagem avulsa a um aluno ou à turma")
    public ResponseEntity<Void> enviarMensagem(@RequestBody EnviarMensagemRequest request) {
        service.enviarMensagem(request);
        return ResponseEntity.noContent().build();
    }
}
