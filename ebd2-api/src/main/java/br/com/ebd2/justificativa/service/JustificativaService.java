package br.com.ebd2.justificativa.service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.frequencia.domain.Frequencia;
import br.com.ebd2.justificativa.domain.JustificativaFalta;
import br.com.ebd2.justificativa.dto.JustificativaResponse;
import br.com.ebd2.justificativa.repository.FrequenciaJustificativaRepository;
import br.com.ebd2.justificativa.repository.JustificativaRepository;
import br.com.ebd2.notificacao.service.NotificacaoService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class JustificativaService {

    private static final Set<String> STATUS = Set.of("PENDENTE", "ACEITA", "REJEITADA");

    private final JustificativaRepository repository;
    private final FrequenciaJustificativaRepository frequencias;
    private final NotificacaoService notificacoes;

    public JustificativaService(JustificativaRepository repository,
            FrequenciaJustificativaRepository frequencias, NotificacaoService notificacoes) {
        this.repository = repository;
        this.frequencias = frequencias;
        this.notificacoes = notificacoes;
    }

    @Transactional
    public void criar(UUID frequenciaId, UUID alunoId, String texto) {
        Frequencia frequencia = frequencias.bloquearPorAluno(frequenciaId, alunoId)
                .orElseThrow(() -> naoEncontrada("Falta"));
        if (!"F".equals(frequencia.getSituacao())) {
            throw naoEncontrada("Falta");
        }
        if (repository.existsByFrequenciaIdAndStatus(frequenciaId, "PENDENTE")) {
            throw erro(HttpStatus.CONFLICT, "JUSTIFICATIVA_JA_PENDENTE",
                    "Já existe uma justificativa pendente para esta falta");
        }
        repository.save(new JustificativaFalta(
                UUID.randomUUID(), frequenciaId, texto.strip(), "PENDENTE"));
    }

    @Transactional(readOnly = true)
    public PaginaResponse<JustificativaResponse> listar(String status, int pagina, int tamanho) {
        String filtro = status == null ? "PENDENTE" : status;
        if (!STATUS.contains(filtro)) {
            throw erro(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "O status deve ser PENDENTE, ACEITA ou REJEITADA");
        }
        validarPaginacao(pagina, tamanho);
        var resultado = repository.listar(filtro, PageRequest.of(pagina, tamanho));
        long total = resultado.getTotalElements();
        List<JustificativaResponse> itens = resultado.getContent().stream()
                .map(linha -> new JustificativaResponse(
                        linha.getId(),
                        linha.getTexto(),
                        linha.getStatus(),
                        new JustificativaResponse.Aluno(linha.getNomeUsuario(), linha.getNome()),
                        new JustificativaResponse.Aula(linha.getData(), linha.getTipo()),
                        linha.getRejeicoes(),
                        linha.getCreatedAt()))
                .toList();
        int paginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaResponse<>(itens, pagina, tamanho, total, paginas);
    }

    @Transactional
    public void aceitar(UUID id) {
        JustificativaRepository.JustificativaBloqueada justificativa = exigirPendente(id);
        repository.atualizarStatus(id, "ACEITA");
        Frequencia frequencia = frequencias.findById(justificativa.getFrequenciaId())
                .orElseThrow(() -> naoEncontrada("Falta"));
        frequencia.setSituacao("FJ");
        frequencias.save(frequencia);
        notificacoes.notificar(justificativa.getAlunoId(), "JUSTIFICATIVA", "Justificativa aceita",
                "Sua justificativa foi aceita.", "JUSTIFICATIVA", justificativa.getId());
    }

    @Transactional
    public void rejeitar(UUID id) {
        JustificativaRepository.JustificativaBloqueada justificativa = exigirPendente(id);
        repository.atualizarStatus(id, "REJEITADA");
        notificacoes.notificar(justificativa.getAlunoId(), "JUSTIFICATIVA", "Justificativa rejeitada",
                "Sua justificativa foi rejeitada.", "JUSTIFICATIVA", justificativa.getId());
    }

    private JustificativaRepository.JustificativaBloqueada exigirPendente(UUID id) {
        JustificativaRepository.JustificativaBloqueada justificativa = repository.bloquear(id)
                .orElseThrow(() -> naoEncontrada("Justificativa"));
        if (!"PENDENTE".equals(justificativa.getStatus())) {
            throw new ErroApiException(HttpStatus.CONFLICT, "JUSTIFICATIVA_JA_DECIDIDA",
                    "A justificativa já foi decidida", Map.of("status", justificativa.getStatus()));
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
