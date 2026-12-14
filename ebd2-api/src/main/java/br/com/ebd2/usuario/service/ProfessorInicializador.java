package br.com.ebd2.usuario.service;

import br.com.ebd2.usuario.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class ProfessorInicializador implements ApplicationRunner {

    private final UsuarioRepository usuarios;
    private final UsuarioWriteService writes;
    private final String username;
    private final String nome;
    private final String senhaTemporaria;

    public ProfessorInicializador(UsuarioRepository usuarios, UsuarioWriteService writes,
            @Value("${PROFESSOR_USERNAME:}") String username,
            @Value("${PROFESSOR_NOME:}") String nome,
            @Value("${PROFESSOR_SENHA_TEMPORARIA:}") String senhaTemporaria) {
        this.usuarios = usuarios;
        this.writes = writes;
        this.username = username;
        this.nome = nome;
        this.senhaTemporaria = senhaTemporaria;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (usuarios.existeProfessor()) {
            return;
        }
        if (username.isBlank() || nome.isBlank() || senhaTemporaria.isBlank()) {
            throw new IllegalStateException(
                    "Configure PROFESSOR_USERNAME, PROFESSOR_NOME e PROFESSOR_SENHA_TEMPORARIA para criar o primeiro professor");
        }
        if (!username.matches("^[A-Za-z0-9._-]{3,30}$") || nome.length() > 100
                || senhaTemporaria.length() < 8 || senhaTemporaria.length() > 72) {
            throw new IllegalStateException("As variáveis do primeiro professor possuem formato inválido");
        }
        writes.criarProfessor(username, nome, new BCryptPasswordEncoder(10).encode(senhaTemporaria));
    }
}
