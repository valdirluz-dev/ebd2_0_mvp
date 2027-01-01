package br.com.ebd2.comum.config;

import javax.sql.DataSource;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.DependsOn;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class MateriaisDataSourceConfig {

    @Primary
    @DependsOn("materiaisDataSource")
    @Bean("principalDataSource")
    public DataSource principalDataSource(
            @Value("${spring.datasource.url}") String url,
            @Value("${spring.datasource.username}") String username,
            @Value("${spring.datasource.password}") String password) {
        HikariConfig config = hikari(url, username, password);
        config.setMaximumPoolSize(10);
        config.setPoolName("principal");
        return new HikariDataSource(config);
    }

    @Bean("materiaisDataSource")
    public DataSource materiaisDataSource(
            @Value("${app.materiais.datasource.url}") String url,
            @Value("${app.materiais.datasource.username}") String username,
            @Value("${app.materiais.datasource.password}") String password) {
        validarConfiguracaoMateriais(url, username, password);
        HikariConfig config = hikari(url, username, password);
        config.setMaximumPoolSize(2);
        config.setPoolName("materiais");
        return new HikariDataSource(config);
    }

    @Bean("materiaisJdbcTemplate")
    public JdbcTemplate materiaisJdbcTemplate(
            @Qualifier("materiaisDataSource") DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }

    @Primary
    @Bean("jdbcTemplate")
    public JdbcTemplate jdbcTemplate(
            @Qualifier("principalDataSource") DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }

    @Bean
    public Flyway principalFlyway(
            @Qualifier("principalDataSource") DataSource dataSource) {
        Flyway flyway = criarPrincipalFlyway(dataSource);
        flyway.migrate();
        return flyway;
    }

    @Bean
    @DependsOn("principalFlyway")
    public Flyway materiaisFlyway(
            @Qualifier("materiaisDataSource") DataSource dataSource) {
        Flyway flyway = criarMateriaisFlyway(dataSource);
        flyway.migrate();
        return flyway;
    }

    Flyway criarPrincipalFlyway(DataSource dataSource) {
        return Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration")
                .load();
    }

    Flyway criarMateriaisFlyway(DataSource dataSource) {
        return Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration-materiais")
                .load();
    }

    private HikariConfig hikari(String url, String username, String password) {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(url);
        config.setUsername(username);
        config.setPassword(password);
        config.setDriverClassName("org.postgresql.Driver");
        return config;
    }

    private void validarConfiguracaoMateriais(String url, String username, String password) {
        if (url == null || url.isBlank()
                || username == null || username.isBlank()
                || password == null || password.isBlank()) {
            throw new IllegalStateException(
                    "Configure MATERIAIS_DATABASE_URL, MATERIAIS_DATABASE_USER e "
                            + "MATERIAIS_DATABASE_PASSWORD para conectar ao banco de materiais.");
        }
    }
}
