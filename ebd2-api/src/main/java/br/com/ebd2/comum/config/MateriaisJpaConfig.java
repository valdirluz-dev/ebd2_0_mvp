package br.com.ebd2.comum.config;

import java.util.Map;

import jakarta.persistence.EntityManagerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.DependsOn;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
@EnableJpaRepositories(
        basePackages = {
                "br.com.ebd2.material.armazenamento.repository",
                "br.com.ebd2.imagem.armazenamento.repository"
        },
        entityManagerFactoryRef = "materiaisEntityManagerFactory",
        transactionManagerRef = "materiaisTransactionManager")
public class MateriaisJpaConfig {

    @Bean("materiaisEntityManagerFactory")
    @DependsOn({"principalFlyway", "materiaisFlyway"})
    public LocalContainerEntityManagerFactoryBean materiaisEntityManagerFactory(
            EntityManagerFactoryBuilder builder,
            @Qualifier("materiaisDataSource") javax.sql.DataSource dataSource) {
        return builder
                .dataSource(dataSource)
                .packages(
                        "br.com.ebd2.material.armazenamento.domain",
                        "br.com.ebd2.imagem.armazenamento.domain")
                .persistenceUnit("materiais")
                .properties(Map.of("hibernate.hbm2ddl.auto", "validate"))
                .build();
    }

    @Bean("materiaisTransactionManager")
    public PlatformTransactionManager materiaisTransactionManager(
            @Qualifier("materiaisEntityManagerFactory") EntityManagerFactory entityManagerFactory) {
        return new JpaTransactionManager(entityManagerFactory);
    }
}
