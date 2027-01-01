package br.com.ebd2.comum.security;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Aspect
@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class AtorTransacaoAspect {

    @PersistenceContext(unitName = "principal")
    private EntityManager entityManager;

    @Before("@annotation(org.springframework.transaction.annotation.Transactional) && within(br.com.ebd2..service..*)")
    public void definirAtor() {
        if (TransactionSynchronizationManager.isCurrentTransactionReadOnly()) {
            return;
        }
        var ator = UsuarioLogado.idOuNulo();
        entityManager.createNativeQuery("select set_config('ebd.ator_id', :atorId, true)")
                .setParameter("atorId", ator == null ? "" : ator.toString())
                .getSingleResult();
    }
}
