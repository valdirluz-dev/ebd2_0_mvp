package br.com.ebd2.comum.controller;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Repository;

@Repository
public class DatabaseReadinessRepository {

    @PersistenceContext(unitName = "principal")
    private EntityManager entityManager;

    public void verificarConexao() {
        entityManager.createNativeQuery("SELECT 1").getSingleResult();
    }
}
