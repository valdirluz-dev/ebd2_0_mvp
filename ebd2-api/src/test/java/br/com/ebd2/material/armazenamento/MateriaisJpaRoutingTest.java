package br.com.ebd2.material.armazenamento;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Arrays;

import br.com.ebd2.comum.config.MateriaisJpaConfig;
import br.com.ebd2.comum.config.PrincipalJpaConfig;
import br.com.ebd2.material.armazenamento.repository.ArquivoJpaRepository;
import br.com.ebd2.material.repository.MaterialJpaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

class MateriaisJpaRoutingTest {

    @Test
    void materialAndFileRepositoriesAreBoundToTheirOwnPersistenceUnits() {
        String[] principalPackages = PrincipalJpaConfig.class
                .getAnnotation(EnableJpaRepositories.class).basePackages();
        String[] materiaisPackages = MateriaisJpaConfig.class
                .getAnnotation(EnableJpaRepositories.class).basePackages();

        assertTrue(Arrays.stream(principalPackages)
                .anyMatch(MaterialJpaRepository.class.getPackageName()::equals));
        assertTrue(Arrays.stream(materiaisPackages)
                .anyMatch(ArquivoJpaRepository.class.getPackageName()::equals));
        assertTrue(!Arrays.stream(materiaisPackages)
                .anyMatch(MaterialJpaRepository.class.getPackageName()::equals));
    }
}
