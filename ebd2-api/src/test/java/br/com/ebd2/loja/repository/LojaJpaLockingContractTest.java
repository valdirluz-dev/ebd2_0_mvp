package br.com.ebd2.loja.repository;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.Arrays;

import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Query;

class LojaJpaLockingContractTest {

    @Test
    void compraAndPedidoTransitionsKeepExclusiveLocks() {
        assertUpdateSql(LojaUsuarioJpaRepository.class, "bloquearAluno");
        assertUpdateSql(ProdutoJpaRepository.class, "bloquearPorId");
        assertUpdateSql(PedidoJpaRepository.class, "bloquearPedido");
    }

    @Test
    void compraKeepsSharedLockOnTrimestre() {
        Method method = Arrays.stream(PeriodoLojaJpaRepository.class.getDeclaredMethods())
                .filter(candidate -> candidate.getName().equals("bloquearPeriodo"))
                .findFirst()
                .orElseThrow();

        assertTrue(method.getAnnotation(Query.class).value().toLowerCase().contains("for share"));
    }

    @Test
    void cancellationUpdateOnlyTransitionsFromFeito() throws Exception {
        Method method = PedidoJpaRepository.class.getDeclaredMethod(
                "cancelar", java.util.UUID.class, String.class);
        String query = method.getAnnotation(Query.class).value().toLowerCase();

        assertTrue(query.contains("p.status = 'feito'"));
        assertTrue(query.contains("p.status = 'cancelado'"));
    }

    private void assertUpdateSql(Class<?> repositoryType, String methodName) {
        Method method = Arrays.stream(repositoryType.getDeclaredMethods())
                .filter(candidate -> candidate.getName().equals(methodName))
                .findFirst()
                .orElseThrow();
        Query query = method.getAnnotation(Query.class);
        assertTrue(query.nativeQuery());
        assertTrue(query.value().toLowerCase().contains("for update"));
    }
}
