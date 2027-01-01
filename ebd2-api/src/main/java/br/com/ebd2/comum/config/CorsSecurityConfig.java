package br.com.ebd2.comum.config;

import java.util.Arrays;
import java.util.List;

import br.com.ebd2.comum.security.JwtAuthenticationFilter;
import br.com.ebd2.comum.security.JwtService;
import br.com.ebd2.comum.security.RevokedSessionRegistry;
import br.com.ebd2.comum.web.ErroApi;
import br.com.ebd2.comum.web.RequestContextFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.json.JsonMapper;

@Configuration
@EnableMethodSecurity
public class CorsSecurityConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors-origins}") String configuredOrigins) {
        List<String> origins = Arrays.stream(configuredOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
        if (origins.isEmpty() || origins.stream().anyMatch(origin -> origin.contains("*"))) {
            throw new IllegalArgumentException("CORS_ORIGENS deve conter origens explícitas, sem curingas");
        }

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Request-Id"));
        configuration.setExposedHeaders(List.of("X-Request-Id", "Content-Disposition", "ETag"));
        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    UserDetailsService userDetailsService() {
        return username -> {
            throw new UsernameNotFoundException("Autenticação por usuário e senha não habilitada");
        };
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService,
            RevokedSessionRegistry revokedSessions, JsonMapper jsonMapper) throws Exception {
        AuthenticationEntryPoint authenticationEntryPoint = (request, response, exception) ->
                escreverErro(jsonMapper, request.getRequestURI(), response, HttpStatus.UNAUTHORIZED,
                        "TOKEN_AUSENTE_OU_INVALIDO", "Autenticação necessária");
        AccessDeniedHandler accessDeniedHandler = (request, response, exception) ->
                escreverErro(jsonMapper, request.getRequestURI(), response, HttpStatus.FORBIDDEN,
                        "SEM_PERMISSAO", "Acesso não permitido");

        return http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/health", "/health/ready", "/swagger-ui.html",
                                "/swagger-ui/**", "/v3/api-docs/**",
                                "/api/v1/auth/login", "/api/v1/auth/refresh",
                                "/api/v1/calendario").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/rankings/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/temas/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/produtos", "/api/v1/produtos/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/materiais",
                                "/api/v1/materiais/*/conteudo").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/imagens/*").permitAll()
                        .requestMatchers(HttpMethod.GET, "/themes/**").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(new JwtAuthenticationFilter(jwtService, revokedSessions, jsonMapper),
                        UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(new RequestContextFilter(), JwtAuthenticationFilter.class)
                .build();
    }

    private static void escreverErro(JsonMapper jsonMapper, String path, HttpServletResponse response,
            HttpStatus status, String codigo, String mensagem) throws java.io.IOException {
        response.setStatus(status.value());
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        jsonMapper.writeValue(response.getOutputStream(),
                ErroApi.criar(status, codigo, mensagem, path, List.of(), java.util.Map.of()));
    }
}
