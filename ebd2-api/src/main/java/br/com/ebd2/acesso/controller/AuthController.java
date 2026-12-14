package br.com.ebd2.acesso.controller;

import br.com.ebd2.acesso.dto.LoginRequest;
import br.com.ebd2.acesso.dto.LoginResponse;
import br.com.ebd2.acesso.dto.RefreshRequest;
import br.com.ebd2.acesso.dto.TokensResponse;
import br.com.ebd2.acesso.dto.TrocarSenhaRequest;
import br.com.ebd2.acesso.service.AuthService;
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
@RequestMapping("/api/v1")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/auth/refresh")
    public TokensResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @PostMapping("/auth/logout")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> logout() {
        authService.logout();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/logout-todas")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public ResponseEntity<Void> logoutTodas() {
        authService.logoutTodas();
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/trocar-senha")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public TokensResponse trocarSenha(@Valid @RequestBody TrocarSenhaRequest request) {
        return authService.trocarSenha(request);
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    @SecurityRequirement(name = "bearerAuth")
    public br.com.ebd2.acesso.dto.MeResponse me() {
        return authService.me();
    }
}
