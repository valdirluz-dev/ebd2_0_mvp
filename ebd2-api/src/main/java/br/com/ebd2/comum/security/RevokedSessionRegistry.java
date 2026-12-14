package br.com.ebd2.comum.security;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import br.com.ebd2.acesso.repository.SessaoRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class RevokedSessionRegistry {

    private final Map<UUID, Instant> revogadas = new ConcurrentHashMap<>();
    private final SessaoRepository repository;

    public RevokedSessionRegistry(SessaoRepository repository) {
        this.repository = repository;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void carregarRecentes() {
        repository.buscarSessoesRevogadasRecentes().forEach(this::revogar);
    }

    public void revogar(UUID sessaoId) {
        revogadas.put(sessaoId, Instant.now().plusSeconds(JwtService.ACCESS_TOKEN_SECONDS));
    }

    public boolean estaRevogada(UUID sessaoId) {
        Instant expiraEm = revogadas.get(sessaoId);
        if (expiraEm == null) {
            return false;
        }
        if (expiraEm.isBefore(Instant.now())) {
            revogadas.remove(sessaoId, expiraEm);
            return false;
        }
        return true;
    }
}
