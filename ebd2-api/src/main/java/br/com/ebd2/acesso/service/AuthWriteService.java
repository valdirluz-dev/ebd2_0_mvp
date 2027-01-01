package br.com.ebd2.acesso.service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import br.com.ebd2.acesso.repository.SessaoRepository;
import br.com.ebd2.acesso.repository.SessaoRepository.RefreshRegistro;
import br.com.ebd2.usuario.repository.UsuarioRepository;
import br.com.ebd2.comum.parametro.ParametroService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthWriteService {

    private static final long REFRESH_DIAS = 30;

    private final SessaoRepository sessoes;
    private final UsuarioRepository usuarios;
    private final ParametroService parametros;
    private final int sessoesAtivasPadrao;

    public AuthWriteService(SessaoRepository sessoes, UsuarioRepository usuarios,
            @Value("${SESSOES_ATIVAS_MAX:5}") int sessoesAtivasMax) {
        this.sessoes = sessoes;
        this.usuarios = usuarios;
        this.parametros = null;
        this.sessoesAtivasPadrao = sessoesAtivasMax;
    }

    @Autowired
    public AuthWriteService(SessaoRepository sessoes, UsuarioRepository usuarios,
            ParametroService parametros) {
        this.sessoes = sessoes;
        this.usuarios = usuarios;
        this.parametros = parametros;
        this.sessoesAtivasPadrao = 5;
    }

    @Transactional
    public void registrarFalhaLogin(UUID usuarioId, int tentativasMax, int bloqueioMinutos) {
        usuarios.registrarFalhaLogin(usuarioId, tentativasMax, bloqueioMinutos);
    }

    @Transactional
    public List<UUID> registrarLoginBemSucedido(UUID usuarioId, UUID sessaoId, String refreshHash,
            UUID refreshId) {
        usuarios.zerarFalhasLogin(usuarioId);
        List<UUID> revogadas = new ArrayList<>();
        List<UUID> ativas = sessoes.sessoesAtivas(usuarioId);
        int sessoesAtivasMax = parametros == null
                ? sessoesAtivasPadrao : parametros.obter("SESSOES_ATIVAS_MAX");
        while (ativas.size() >= sessoesAtivasMax) {
            UUID maisAntiga = ativas.removeFirst();
            sessoes.revogarSessao(maisAntiga, "LIMITE_SESSOES");
            revogadas.add(maisAntiga);
        }
        Instant expiraEm = Instant.now().plusSeconds(REFRESH_DIAS * 24 * 60 * 60);
        sessoes.criarSessao(sessaoId, usuarioId, expiraEm);
        sessoes.criarRefresh(refreshId, sessaoId, refreshHash, expiraEm);
        return revogadas;
    }

    @Transactional
    public RotacaoResultado rotacionar(String hashAnterior, String hashNovo, UUID refreshId) {
        RefreshRegistro registro = sessoes.buscarRefreshParaAtualizar(hashAnterior).orElse(null);
        if (registro == null || registro.usuario() == null) {
            return new RotacaoResultado(StatusRotacao.INVALIDO, null);
        }
        Instant agora = Instant.now();
        if (registro.usadoEm() != null) {
            if (agora.isAfter(registro.usadoEm().plusSeconds(10))) {
                List<UUID> revogadas = sessoes.revogarTodas(registro.usuario().id(), "REUSO_TOKEN");
                return new RotacaoResultado(StatusRotacao.REUTILIZADO,
                        new DadosRotacao(registro, revogadas));
            }
            return new RotacaoResultado(StatusRotacao.JA_USADO, new DadosRotacao(registro, List.of()));
        }
        if (registro.revogadaEm() != null || registro.refreshExpiraEm() == null
                || !registro.refreshExpiraEm().isAfter(agora)
                || registro.sessaoExpiraEm() == null || !registro.sessaoExpiraEm().isAfter(agora)
                || !registro.usuario().ativo()) {
            return new RotacaoResultado(StatusRotacao.INVALIDO, new DadosRotacao(registro, List.of()));
        }
        sessoes.marcarRefreshUsado(hashAnterior);
        Instant expiraEm = agora.plusSeconds(REFRESH_DIAS * 24 * 60 * 60);
        sessoes.atualizarExpiracaoSessao(registro.sessaoId(), expiraEm);
        sessoes.criarRefresh(refreshId, registro.sessaoId(), hashNovo, expiraEm);
        return new RotacaoResultado(StatusRotacao.SUCESSO,
                new DadosRotacao(registro, List.of()));
    }

    @Transactional
    public void logout(UUID sessaoId) {
        sessoes.revogarSessao(sessaoId, "LOGOUT");
    }

    @Transactional
    public List<UUID> logoutTodas(UUID usuarioId) {
        return sessoes.revogarTodas(usuarioId, "LOGOUT_TODAS");
    }

    @Transactional
    public TrocaSenhaResultado trocarSenha(UUID usuarioId, UUID sessaoAtual, String senhaHash,
            String hashRefresh, UUID refreshId) {
        usuarios.atualizarSenha(usuarioId, senhaHash);
        List<UUID> revogadas = sessoes.revogarOutras(usuarioId, sessaoAtual, "TROCA_SENHA");
        sessoes.marcarRefreshUsado(sessaoAtual);
        Instant expiraEm = Instant.now().plusSeconds(REFRESH_DIAS * 24 * 60 * 60);
        sessoes.atualizarExpiracaoSessao(sessaoAtual, expiraEm);
        sessoes.criarRefresh(refreshId, sessaoAtual, hashRefresh, expiraEm);
        return new TrocaSenhaResultado(revogadas);
    }

    public enum StatusRotacao {
        SUCESSO, INVALIDO, JA_USADO, REUTILIZADO
    }

    public record DadosRotacao(RefreshRegistro refresh, List<UUID> sessoesRevogadas) {
    }

    public record RotacaoResultado(StatusRotacao status, DadosRotacao dados) {
    }

    public record TrocaSenhaResultado(List<UUID> sessoesRevogadas) {
    }
}
