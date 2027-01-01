package br.com.ebd2.usuario.service;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.acesso.repository.SessaoRepository;
import br.com.ebd2.usuario.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioWriteService {

    private final UsuarioRepository usuarios;
    private final SessaoRepository sessoes;

    public UsuarioWriteService(UsuarioRepository usuarios, SessaoRepository sessoes) {
        this.usuarios = usuarios;
        this.sessoes = sessoes;
    }

    @Transactional
    public void criarProfessor(String username, String nome, String senhaHash) {
        usuarios.criarProfessor(UUID.randomUUID(), username, nome, senhaHash);
    }

    @Transactional
    public UUID criarAluno(String nomeUsuario, String nome, LocalDate nascimento, String senhaHash) {
        UUID id = UUID.randomUUID();
        usuarios.criarAluno(id, nomeUsuario, nome, nascimento, senhaHash);
        return id;
    }

    @Transactional
    public void atualizarPerfil(UUID id, String nomeUsuario, String bio, String fotoUrl) {
        usuarios.atualizarPerfil(id, nomeUsuario, bio, fotoUrl);
    }

    @Transactional
    public void atualizarFoto(UUID id, String fotoUrl) {
        usuarios.atualizarFoto(id, fotoUrl);
    }

    @Transactional
    public void atualizarAluno(UUID id, String nome, LocalDate nascimento, String bio) {
        usuarios.atualizarAluno(id, nome, nascimento, bio);
    }

    @Transactional
    public void removerFoto(UUID id) {
        usuarios.removerFoto(id);
    }

    @Transactional
    public void removerMinhaFoto(UUID id) {
        usuarios.removerMinhaFoto(id);
    }

    @Transactional
    public List<UUID> atualizarAtivo(UUID id, boolean ativo) {
        usuarios.atualizarAtivo(id, ativo);
        return ativo ? List.of() : sessoes.revogarTodas(id, "DESATIVACAO");
    }

    @Transactional
    public List<UUID> definirSenhaTemporaria(UUID id, String senhaHash) {
        usuarios.atualizarSenhaTemporaria(id, senhaHash);
        return sessoes.revogarTodas(id, "SENHA_TEMPORARIA");
    }

    @Transactional
    public List<UUID> revogarSessoes(UUID id) {
        return sessoes.revogarTodas(id, "REVOGADA_PROFESSOR");
    }
}
