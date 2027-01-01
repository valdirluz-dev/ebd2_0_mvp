package br.com.ebd2.sugestao.service;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;
import br.com.ebd2.sugestao.domain.MensagemSugestao;
import br.com.ebd2.sugestao.dto.MensagemSugestaoRequest;
import br.com.ebd2.sugestao.dto.MensagemSugestaoResponse;
import br.com.ebd2.sugestao.repository.MensagemSugestaoRepository;
import br.com.ebd2.usuario.dto.PaginaResponse;
import org.springframework.data.domain.PageRequest;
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
        String chaveGrupo = criterioGrupo == null ? null : chaveCombinacao(CasoSugestao.ABAIXO_MEDIA, criterioGrupo);
        long total = repository.contar(caso == null ? null : caso.name(), chaveGrupo, ativa);
        var mensagens = repository.listar(caso == null ? null : caso.name(), chaveGrupo, ativa,
                PageRequest.of(page, size));
        return new PaginaResponse<>(
                mensagens.stream().map(this::resposta).toList(),
                page, size, total, (int) Math.ceil(total / (double) size));
    }

    @Transactional
    public MensagemSugestaoResponse criar(MensagemSugestaoRequest request) {
        validarCombinacao(request);
        return resposta(repository.save(criarEntidade(request)));
    }

    @Transactional
    public MensagemSugestaoResponse atualizar(UUID id, MensagemSugestaoRequest request) {
        validarCombinacao(request);
        return repository.findById(id)
                .map(entidade -> {
                    entidade.atualizar(chaveCombinacao(request), request.texto(), request.ativa());
                    return resposta(repository.save(entidade));
                })
                .orElseThrow(() -> new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                        "Mensagem de sugestão não encontrada"));
    }

    @Transactional
    public int criarLote(List<MensagemSugestaoRequest> mensagens) {
        mensagens.forEach(this::validarCombinacao);
        for (MensagemSugestaoRequest mensagem : mensagens) {
            repository.save(criarEntidade(mensagem));
        }
        return mensagens.size();
    }

    private MensagemSugestao criarEntidade(MensagemSugestaoRequest request) {
        return new MensagemSugestao(UUID.randomUUID(), chaveCombinacao(request),
                request.texto(), request.ativa());
    }

    private MensagemSugestaoResponse resposta(MensagemSugestao entidade) {
        String chave = entidade.getChaveCombinacao();
        if (CasoSugestao.ACIMA_MEDIA.name().equals(chave)) {
            return new MensagemSugestaoResponse(
                    entidade.getId(), entidade.getTexto(), CasoSugestao.ACIMA_MEDIA, null, entidade.isAtiva());
        }
        String grupo = chave.substring((CasoSugestao.ABAIXO_MEDIA.name() + ":").length());
        return new MensagemSugestaoResponse(entidade.getId(), entidade.getTexto(),
                CasoSugestao.ABAIXO_MEDIA, CriterioGrupo.valueOf(grupo), entidade.isAtiva());
    }

    private void validarCombinacao(MensagemSugestaoRequest request) {
        boolean grupoObrigatorio = request.caso() == CasoSugestao.ABAIXO_MEDIA;
        if (grupoObrigatorio != (request.criterioGrupo() != null)) {
            throw new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO",
                    "ABAIXO_MEDIA exige criterioGrupo e ACIMA_MEDIA exige criterioGrupo nulo");
        }
    }

    private static String chaveCombinacao(MensagemSugestaoRequest request) {
        return chaveCombinacao(request.caso(), request.criterioGrupo());
    }

    private static String chaveCombinacao(CasoSugestao caso, CriterioGrupo grupo) {
        return caso == CasoSugestao.ACIMA_MEDIA ? caso.name() : caso.name() + ":" + grupo.name();
    }
}
