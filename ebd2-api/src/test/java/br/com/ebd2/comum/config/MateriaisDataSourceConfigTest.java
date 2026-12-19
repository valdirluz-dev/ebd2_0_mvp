package br.com.ebd2.comum.config;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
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
    }
}
