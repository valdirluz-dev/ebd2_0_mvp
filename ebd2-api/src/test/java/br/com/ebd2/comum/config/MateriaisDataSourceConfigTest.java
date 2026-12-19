package br.com.ebd2.comum.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.DependsOn;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

class MateriaisDataSourceConfigTest {

    @Test
    void templatesAreBoundToTheirOwnDataSourcesAndPrimaryTemplateIsPrimary() throws Exception {
        DataSource principalDataSource = mock(DataSource.class);
        DataSource materiaisDataSource = mock(DataSource.class);
        MateriaisDataSourceConfig config = new MateriaisDataSourceConfig();

        JdbcTemplate principalJdbc = config.jdbcTemplate(principalDataSource);
        JdbcTemplate materiaisJdbc = config.materiaisJdbcTemplate(materiaisDataSource);

        assertSame(principalDataSource, principalJdbc.getDataSource());
        assertSame(materiaisDataSource, materiaisJdbc.getDataSource());
        assertTrue(MateriaisDataSourceConfig.class
                .getMethod("principalDataSource", String.class, String.class, String.class)
                .isAnnotationPresent(Primary.class));
        assertTrue(MateriaisDataSourceConfig.class
                .getMethod("jdbcTemplate", DataSource.class)
                .isAnnotationPresent(Primary.class));
        assertTrue(MateriaisDataSourceConfig.class
                .getMethod("materiaisJdbcTemplate", DataSource.class)
                .isAnnotationPresent(Bean.class));
        assertEquals("materiaisDataSource", MateriaisDataSourceConfig.class
                .getMethod("principalDataSource", String.class, String.class, String.class)
                .getAnnotation(DependsOn.class)
                .value()[0]);
        assertQualifier("jdbcTemplate", "principalDataSource");
        assertQualifier("materiaisJdbcTemplate", "materiaisDataSource");
        assertQualifier("principalFlyway", "principalDataSource");
        assertQualifier("materiaisFlyway", "materiaisDataSource");
    }

    @Test
    void materiaisDataSourceFailsClearlyWhenAnyDedicatedCredentialIsMissing() {
        assertMissingConfiguration("", "user", "password");
        assertMissingConfiguration("url", "", "password");
        assertMissingConfiguration("url", "user", "");
    }

    private void assertMissingConfiguration(String url, String username, String password) {
        IllegalStateException exception = assertThrows(IllegalStateException.class,
                () -> new MateriaisDataSourceConfig().materiaisDataSource(url, username, password));

        assertTrue(exception.getMessage().contains("MATERIAIS_DATABASE_URL"));
        assertTrue(exception.getMessage().contains("MATERIAIS_DATABASE_USER"));
        assertTrue(exception.getMessage().contains("MATERIAIS_DATABASE_PASSWORD"));
    }

    private void assertQualifier(String methodName, String expectedDataSource) throws Exception {
        Qualifier qualifier = MateriaisDataSourceConfig.class
                .getMethod(methodName, DataSource.class)
                .getParameters()[0]
                .getAnnotation(Qualifier.class);

        assertNotNull(qualifier);
        assertEquals(expectedDataSource, qualifier.value());
    }
}
