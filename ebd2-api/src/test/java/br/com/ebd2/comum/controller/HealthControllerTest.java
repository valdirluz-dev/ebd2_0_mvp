package br.com.ebd2.comum.controller;

import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import jakarta.persistence.PersistenceException;
import org.springframework.web.filter.CorsFilter;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.test.web.servlet.MockMvc;

import br.com.ebd2.comum.config.CorsSecurityConfig;

class HealthControllerTest {

    private MockMvc mockMvc;

    private DatabaseReadinessRepository readinessRepository;

    @BeforeEach
    void setUp() {
        readinessRepository = mock(DatabaseReadinessRepository.class);
        var corsSource = new CorsSecurityConfig()
                .corsConfigurationSource("http://localhost:5173,http://localhost:3000");
        mockMvc = MockMvcBuilders.standaloneSetup(new HealthController(readinessRepository))
                .addFilters(new CorsFilter(corsSource))
                .build();
    }

    @Test
    void healthReturnsUp() throws Exception {
        mockMvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void readinessReturnsUpWhenDatabaseResponds() throws Exception {
        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void readinessReturnsServiceUnavailableWhenDatabaseIsDown() throws Exception {
        org.mockito.Mockito.doThrow(new PersistenceException("database unavailable"))
                .when(readinessRepository).verificarConexao();

        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("DOWN"));
    }

    @Test
    void corsPreflightDoesNotRequireAuthentication() throws Exception {
        mockMvc.perform(options("/health")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }
}
