package br.com.ebd2.frequencia.dto;

import java.time.LocalDate;
import java.util.UUID;

public record FrequenciaAlunoResponse(
        UUID frequenciaId,
        UUID aulaId,
        LocalDate data,
        String tipo,
        String situacao,
        Justificativa justificativa) {

    public record Justificativa(String status, int rejeicoes) {
    }
}
