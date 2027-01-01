package br.com.ebd2.notificacao.service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.notificacao.domain.Notificacao;
import br.com.ebd2.notificacao.dto.EnviarMensagemRequest;
import br.com.ebd2.notificacao.dto.NotificacaoResponse;
import br.com.ebd2.notificacao.repository.NotificacaoRepository;
import br.com.ebd2.usuario.service.UsuarioService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificacaoService {

    private static final Set<String> TIPOS = Set.of(
            "DRACMAS", "JUSTIFICATIVA", "PEDIDO", "VISITANTE", "MENSAGEM");

    private final NotificacaoRepository repository;
    private final UsuarioService usuarios;

    public NotificacaoService(NotificacaoRepository repository, UsuarioService usuarios) {
        this.repository = repository;
        this.usuarios = usuarios;
    }

    @Transactional
    public void enviarMensagem(EnviarMensagemRequest request) {
        if (request == null) {
            throw validacao("O corpo da requisição é obrigatório");
        }
        boolean destinatarioInformado = request.destinatarioId() != null;
        boolean turmaSelecionada = Boolean.TRUE.equals(request.turma());
        if (destinatarioInformado == turmaSelecionada) {
            throw validacao("Informe exatamente um destinatário ou turma=true");
        }
        if (request.mensagem() == null || request.mensagem().isBlank()
                || request.mensagem().length() > 500) {
            throw validacao("A mensagem deve conter de 1 a 500 caracteres");
        }

        List<UUID> destinatarios;
        String titulo;
        if (destinatarioInformado) {
            if (!usuarios.existeAluno(request.destinatarioId())) {
                throw new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                        "Aluno não encontrado");
            }
            destinatarios = List.of(request.destinatarioId());
            titulo = "Mensagem do professor";
        } else {
            destinatarios = usuarios.listarIdsAlunosAtivos();
            titulo = "Aviso para a turma";
        }
        for (UUID destinatarioId : destinatarios) {
            notificar(destinatarioId, "MENSAGEM", titulo, request.mensagem(), null, null);
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void notificar(UUID destinatarioId, String tipo, String titulo, String mensagem,
            String referenciaTipo, UUID referenciaId) {
        if (tipo == null || !TIPOS.contains(tipo)) {
            throw new IllegalArgumentException("Tipo de notificação inválido");
        }
        if ((referenciaTipo == null) != (referenciaId == null)) {
            throw new IllegalArgumentException("Referência deve ter tipo e identificador");
        }
        repository.save(new Notificacao(UUID.randomUUID(), destinatarioId, tipo, titulo,
                mensagem, referenciaTipo, referenciaId));
    }

    @Transactional(readOnly = true)
    public List<NotificacaoResponse> listar(UUID destinatarioId) {
        return repository.findByDestinatarioIdOrderByCreatedAtDescIdDesc(destinatarioId).stream()
                .map(notificacao -> new NotificacaoResponse(
                        notificacao.getId(), notificacao.getTipo(), notificacao.getTitulo(),
                        notificacao.getMensagem(), notificacao.getReferenciaTipo(),
                        notificacao.getReferenciaId(), notificacao.getLidaEm() != null,
                        notificacao.getLidaEm(), notificacao.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public long contarNaoLidas(UUID destinatarioId) {
        return repository.countByDestinatarioIdAndLidaEmIsNull(destinatarioId);
    }

    @Transactional
    public void marcarLida(UUID id, UUID destinatarioId) {
        if (repository.marcarLida(id, destinatarioId) == 0) {
            throw new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                    "Notificação não encontrada");
        }
    }

    @Transactional
    public void marcarTodasLidas(UUID destinatarioId) {
        repository.marcarTodasLidas(destinatarioId);
    }

    private ErroApiException validacao(String mensagem) {
        return new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO", mensagem);
    }
}
