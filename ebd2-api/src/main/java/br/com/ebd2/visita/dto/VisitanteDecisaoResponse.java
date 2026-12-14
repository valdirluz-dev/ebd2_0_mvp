package br.com.ebd2.visita.dto;

import java.util.UUID;

public record VisitanteDecisaoResponse(
        UUID decisaoId,
        Visitante visitante,
        TrazidoPor trazidoPor,
        int visitas,
        String trimestre) {

    public record Visitante(UUID id, String nome) {
    }

    public record TrazidoPor(String nomeUsuario) {
    }
}
