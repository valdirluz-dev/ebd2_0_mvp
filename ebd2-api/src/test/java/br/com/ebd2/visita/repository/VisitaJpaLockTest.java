package br.com.ebd2.visita.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Lock;

class VisitaJpaLockTest {

    @Test
    void visitorAndQuarterLockQueriesUsePessimisticWrite() throws NoSuchMethodException {
        assertLock(VisitanteJpaRepository.class.getMethod("bloquearPorId", UUID.class));
        assertLock(VisitanteTrimestreJpaRepository.class.getMethod(
                "bloquearPorVisitanteETrimestre", UUID.class, UUID.class));
        assertLock(VisitanteTrimestreJpaRepository.class.getMethod("bloquearPorId", UUID.class));
        assertLock(VisitaUsuarioJpaRepository.class.getMethod("bloquearAluno", UUID.class));
    }

    private void assertLock(java.lang.reflect.Method method) {
        assertEquals(LockModeType.PESSIMISTIC_WRITE, method.getAnnotation(Lock.class).value());
    }
}
