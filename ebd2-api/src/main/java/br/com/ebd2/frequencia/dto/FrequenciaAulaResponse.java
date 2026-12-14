package br.com.ebd2.frequencia.dto;

import java.util.List;
import java.util.UUID;

public record FrequenciaAulaResponse(
        UUID alunoId,
        String nomeUsuario,
        String situacao,
        List<String> criterios) {
}
