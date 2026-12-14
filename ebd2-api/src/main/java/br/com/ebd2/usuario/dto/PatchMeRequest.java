package br.com.ebd2.usuario.dto;

import tools.jackson.databind.JsonNode;
import com.fasterxml.jackson.annotation.JsonCreator;

public record PatchMeRequest(JsonNode campos) {

    @JsonCreator(mode = JsonCreator.Mode.DELEGATING)
    public PatchMeRequest {
    }
}
