package br.com.ebd2.ranking.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Method;
import java.util.Arrays;

import jakarta.persistence.LockModeType;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Lock;

class RankingJpaLockingContractTest {

    @Test
    void encerramentoEReaberturaMantemLockPessimistaExclusivoNoTrimestre() throws Exception {
        Method method = Arrays.stream(PeriodoRankingJpaRepository.class.getDeclaredMethods())
                .filter(candidate -> candidate.getName().equals("bloquearTrimestre"))
                .findFirst()
                .orElseThrow();

        assertEquals(LockModeType.PESSIMISTIC_WRITE, method.getAnnotation(Lock.class).value());
    }
}
