package br.com.ebd2.justificativa.service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.justificativa.dto.JustificativaResponse;
import br.com.ebd2.justificativa.repository.JustificativaRepository;
import br.com.ebd2.justificativa.repository.JustificativaRepository.Frequencia;
import br.com.ebd2.justificativa.repository.JustificativaRepository.Justificativa;
import br.com.ebd2.notificacao.service.NotificacaoService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class JustificativaService {

    private static final Set<String> STATUS = Set.of("PENDENTE", "ACEITA", "REJEITADA");

    private final JustificativaRepository repository;
    private final NotificacaoService notificacoes;

    public JustificativaService(JustificativaRepository repository, NotificacaoService notificacoes) {
        this.repository = repository;
        this.notificacoes = notificacoes;
    }

    @Transactional
    public void criar(UUID frequenciaId, UUID alunoId, String texto) {
        Frequencia frequencia = repository.bloquearFrequencia(frequenciaId, alunoId)
                .orElseThrow(() -> naoEncontrada("Falta"));
        if (!"F".equals(frequencia.situacao())) {
            throw naoEncontrada("Falta");
        }
        if (repository.existePendente(frequenciaId)) {
            throw erro(HttpStatus.CONFLICT, "JUSTIFICATIVA_JA_PENDENTE",
                    "Já existe uma justificativa pendente para esta falta");
        }
        repository.criar(frequenciaId, texto.strip());
    }

    @Transactional(readOnly = true)
    public PaginaResponse<JustificativaResponse> listar(String status, int pagina, int tamanho) {
        String filtro = status == null ? "PENDENTE" : status;
        if (!STATUS.contains(filtro)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "O status deve ser PENDENTE, ACEITA ou REJEITADA");
        }
        validarPaginacao(pagina, tamanho);
        long total = repository.contar(filtro);
        List<JustificativaResponse> itens = repository.listar(
                filtro, tamanho, (long) pagina * tamanho);
        int paginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaResponse<>(itens, pagina, tamanho, total, paginas);
    }

    @Transactional
    public void aceitar(UUID id) {
        Justificativa justificativa = exigirPendente(id);
        repository.atualizarStatus(id, "ACEITA");
        repository.atualizarFrequenciaParaFj(justificativa.frequenciaId());
        notificacoes.notificar(justificativa.alunoId(), "JUSTIFICATIVA", "Justificativa aceita",
                "Sua justificativa foi aceita.", "JUSTIFICATIVA", justificativa.id());
    }

    @Transactional
    public void rejeitar(UUID id) {
        Justificativa justificativa = exigirPendente(id);
        repository.atualizarStatus(id, "REJEITADA");
        notificacoes.notificar(justificativa.alunoId(), "JUSTIFICATIVA", "Justificativa rejeitada",
                "Sua justificativa foi rejeitada.", "JUSTIFICATIVA", justificativa.id());
    }

    private Justificativa exigirPendente(UUID id) {
        Justificativa justificativa = repository.bloquearJustificativa(id)
                .orElseThrow(() -> naoEncontrada("Justificativa"));
        if (!"PENDENTE".equals(justificativa.status())) {
            throw new ErroApiException(HttpStatus.CONFLICT, "JUSTIFICATIVA_JA_DECIDIDA",
                    "A justificativa já foi decidida", Map.of("status", justificativa.status()));
        }
        return justificativa;
    }

    private void validarPaginacao(int pagina, int tamanho) {
        if (pagina < 0 || tamanho < 1 || tamanho > 100) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO", "A paginação solicitada é inválida");
        }
    }

    private ErroApiException naoEncontrada(String tipo) {
        return erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", tipo + " não encontrada");
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }
}
