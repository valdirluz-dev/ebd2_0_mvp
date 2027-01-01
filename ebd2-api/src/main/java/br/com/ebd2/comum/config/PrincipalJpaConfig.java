package br.com.ebd2.comum.config;

import java.util.Map;

import jakarta.persistence.EntityManagerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.DependsOn;
import org.springframework.context.annotation.Primary;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.transaction.PlatformTransactionManager;

@Configuration
@EnableJpaRepositories(
        basePackages = {
                "br.com.ebd2.comum.parametro",
                "br.com.ebd2.acesso.repository",
                "br.com.ebd2.calendario.repository",
                "br.com.ebd2.usuario.repository",
                "br.com.ebd2.badge.repository",
                "br.com.ebd2.imagem.repository",
                "br.com.ebd2.material.repository",
                "br.com.ebd2.loja.repository",
                "br.com.ebd2.auditoria.repository",
                "br.com.ebd2.aniversario.repository",
                "br.com.ebd2.notificacao.repository",
                "br.com.ebd2.justificativa.repository",
                "br.com.ebd2.estatisticas.repository",
                "br.com.ebd2.visita.repository",
                "br.com.ebd2.ranking.repository",
                "br.com.ebd2.frequencia.repository",
                "br.com.ebd2.sugestao.repository",
                "br.com.ebd2.versiculo.repository",
                "br.com.ebd2.temas.repository"
        },
        entityManagerFactoryRef = "principalEntityManagerFactory",
        transactionManagerRef = "principalTransactionManager")
public class PrincipalJpaConfig {

    @Primary
    @Bean("principalEntityManagerFactory")
    @DependsOn({"principalFlyway", "materiaisFlyway"})
    public LocalContainerEntityManagerFactoryBean principalEntityManagerFactory(
            EntityManagerFactoryBuilder builder,
            @Qualifier("principalDataSource") javax.sql.DataSource dataSource) {
        return builder
                .dataSource(dataSource)
                .packages(
                        "br.com.ebd2.comum.parametro",
                        "br.com.ebd2.acesso.domain",
                        "br.com.ebd2.calendario.domain",
                        "br.com.ebd2.usuario.domain",
                        "br.com.ebd2.loja.domain",
                        "br.com.ebd2.material.domain",
                        "br.com.ebd2.badge.domain",
                        "br.com.ebd2.auditoria.domain",
                        "br.com.ebd2.aniversario.domain",
                        "br.com.ebd2.notificacao.domain",
                        "br.com.ebd2.frequencia.domain",
                        "br.com.ebd2.visita.domain",
                        "br.com.ebd2.ranking.domain",
                        "br.com.ebd2.justificativa.domain",
                        "br.com.ebd2.sugestao.domain",
                        "br.com.ebd2.versiculo.domain",
                        "br.com.ebd2.temas.domain")
                .persistenceUnit("principal")
                .properties(Map.of("hibernate.hbm2ddl.auto", "validate"))
                .build();
    }

    @Primary
    @Bean("principalTransactionManager")
    public PlatformTransactionManager principalTransactionManager(
            @Qualifier("principalEntityManagerFactory") EntityManagerFactory entityManagerFactory) {
        return new JpaTransactionManager(entityManagerFactory);
    }
}
