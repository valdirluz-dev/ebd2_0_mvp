package br.com.ebd2.usuario.service;

import java.util.UUID;

import br.com.ebd2.usuario.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioWriteService {

    private final UsuarioRepository usuarios;

    public UsuarioWriteService(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    @Transactional
    public void criarProfessor(String username, String nome, String senhaHash) {
        usuarios.criarProfessor(UUID.randomUUID(), username, nome, senhaHash);
    }
}
