package br.com.ebd2.comum.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import java.io.IOException;
import java.net.URISyntaxException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import javax.sql.DataSource;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.Location;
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
        assertEquals("principalFlyway", MateriaisDataSourceConfig.class
                .getMethod("materiaisFlyway", DataSource.class)
                .getAnnotation(DependsOn.class)
                .value()[0]);
    }

    @Test
    void flywaysUseExclusiveLocationsAndTheirOwnDataSources() {
        DataSource principalDataSource = mock(DataSource.class);
        DataSource materiaisDataSource = mock(DataSource.class);
        MateriaisDataSourceConfig config = new MateriaisDataSourceConfig();

        Flyway principalFlyway = config.criarPrincipalFlyway(principalDataSource);
        Flyway materiaisFlyway = config.criarMateriaisFlyway(materiaisDataSource);
        Set<String> principalLocations = locations(principalFlyway);
        Set<String> materiaisLocations = locations(materiaisFlyway);

        assertEquals(Set.of("classpath:db/migration"), principalLocations);
        assertEquals(Set.of("classpath:db/migration-materiais"), materiaisLocations);
        assertSame(principalDataSource, principalFlyway.getConfiguration().getDataSource());
        assertSame(materiaisDataSource, materiaisFlyway.getConfiguration().getDataSource());
        assertTrue(principalLocations.stream().noneMatch(materiaisLocations::contains));
    }

    @Test
    void compiledMigrationsUseExpectedDirectoriesAndFlywayNaming() throws Exception {
        Path principalDirectory = resourceDirectory("db/migration");
        Path materiaisDirectory = resourceDirectory("db/migration-materiais");
        List<String> principalFiles = directFileNames(principalDirectory);
        List<String> materiaisFiles = directFileNames(materiaisDirectory);

        assertTrue(principalFiles.stream()
                .allMatch(name -> name.matches("V\\d+__.+\\.sql")));
        assertTrue(principalFiles.contains("V19__adiciona_tabela_para_materiais.sql"));
        assertTrue(principalFiles.stream()
                .map(name -> name.substring(1, name.indexOf("__")))
                .distinct()
                .count() == principalFiles.size());
        assertEquals(List.of(
                "V1__cria_tabela_arquivo.sql",
                "V2__cria_tabela_imagem.sql"), materiaisFiles);
        assertFalse(Files.exists(principalDirectory.resolve("materiais")));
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

    private Set<String> locations(Flyway flyway) {
        return Arrays.stream(flyway.getConfiguration().getLocations())
                .map(Location::toString)
                .collect(Collectors.toSet());
    }

    private Path resourceDirectory(String name) throws IOException, URISyntaxException {
        var resource = getClass().getClassLoader().getResource(name);
        assertNotNull(resource, "Recurso compilado não encontrado: " + name);
        return Path.of(resource.toURI());
    }

    private List<String> directFileNames(Path directory) throws IOException {
        try (Stream<Path> entries = Files.list(directory)) {
            List<Path> paths = entries.sorted().toList();
            assertTrue(paths.stream().allMatch(Files::isRegularFile),
                    "Diretório de migrations deve conter apenas arquivos: " + directory);
            return paths.stream().map(path -> path.getFileName().toString()).toList();
        }
    }
}
