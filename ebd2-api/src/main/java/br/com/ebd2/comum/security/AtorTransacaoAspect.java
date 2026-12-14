package br.com.ebd2.comum.security;

import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Aspect
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class AtorTransacaoAspect {

    private final JdbcTemplate jdbc;

    public AtorTransacaoAspect(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Before("@annotation(org.springframework.transaction.annotation.Transactional) && within(br.com.ebd2..service..*)")
    public void definirAtor() {
        if (TransactionSynchronizationManager.isCurrentTransactionReadOnly()) {
            return;
        }
        var ator = UsuarioLogado.idOuNulo();
        jdbc.queryForObject("select set_config('ebd.ator_id', ?, true)",
                String.class, ator == null ? "" : ator.toString());
    }
}
