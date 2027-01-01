package br.com.ebd2.frequencia.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Method;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

class FrequenciaJpaRepositoryLockTest {

    @Test
    void bloqueiaAulaSemBloquearPeriodoJunto() throws Exception {
        Query query = query(FrequenciaJpaRepository.class, "buscarAulaBloqueada", UUID.class);

        assertTrue(query.nativeQuery());
        assertTrue(query.value().toLowerCase().contains("for update of a"));
    }

    @Test
    void bloqueiaFrequenciaEDaCritérioComPessimisticWrite() throws Exception {
        assertEquals(LockModeType.PESSIMISTIC_WRITE,
                lock(FrequenciaJpaRepository.class, "bloquearFrequencia", UUID.class, UUID.class).value());
        assertEquals(LockModeType.PESSIMISTIC_WRITE,
                lock(CriterioJpaRepository.class, "bloquearPorId", UUID.class).value());
    }

    private Query query(Class<?> repository, String method, Class<?>... parameters) throws Exception {
        return repository.getMethod(method, parameters).getAnnotation(Query.class);
    }

    private Lock lock(Class<?> repository, String method, Class<?>... parameters) throws Exception {
        Method repositoryMethod = repository.getMethod(method, parameters);
        return repositoryMethod.getAnnotation(Lock.class);
    }
}
