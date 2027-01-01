package br.com.ebd2.sugestao.service;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.dto.MensagemSugestaoRequest;
import br.com.ebd2.sugestao.dto.MensagemSugestaoResponse;
import br.com.ebd2.sugestao.repository.MensagemSugestaoRepository;
import br.com.ebd2.usuario.dto.PaginaResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MensagemSugestaoService {

    private final MensagemSugestaoRepository repository;

    public MensagemSugestaoService(MensagemSugestaoRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public PaginaResponse<MensagemSugestaoResponse> listar(CasoSugestao caso, CriterioGrupo criterioGrupo,
            Boolean ativa, int page, int size) {
        long deslocamento = (long) page * size;
        long total = repository.contar(caso, criterioGrupo, ativa);
        return new PaginaResponse<>(
                repository.listar(caso, criterioGrupo, ativa, size, deslocamento),
                page, size, total, (int) Math.ceil(total / (double) size));
    }

    @Transactional
    public MensagemSugestaoResponse criar(MensagemSugestaoRequest request) {
        validarCombinacao(request);
        return repository.criar(request);
    }

    @Transactional
    public MensagemSugestaoResponse atualizar(UUID id, MensagemSugestaoRequest request) {
        validarCombinacao(request);
        return repository.atualizar(id, request)
                .orElseThrow(() -> new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                        "Mensagem de sugestão não encontrada"));
    }

    @Transactional
    public int criarLote(List<MensagemSugestaoRequest> mensagens) {
        mensagens.forEach(this::validarCombinacao);
        for (MensagemSugestaoRequest mensagem : mensagens) {
            repository.criar(mensagem);
        }
        return mensagens.size();
    }

    private void validarCombinacao(MensagemSugestaoRequest request) {
        boolean grupoObrigatorio = request.caso() == CasoSugestao.ABAIXO_MEDIA;
        if (grupoObrigatorio != (request.criterioGrupo() != null)) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "ABAIXO_MEDIA exige criterioGrupo e ACIMA_MEDIA exige criterioGrupo nulo");
        }
    }
}
