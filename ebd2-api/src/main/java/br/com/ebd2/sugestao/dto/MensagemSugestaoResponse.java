package br.com.ebd2.sugestao.dto;

import java.util.UUID;

import br.com.ebd2.sugestao.CasoSugestao;
import br.com.ebd2.sugestao.CriterioGrupo;

public record MensagemSugestaoResponse(
        UUID id,
        String texto,
        CasoSugestao caso,
        CriterioGrupo criterioGrupo,
        boolean ativa) {
}
