package br.com.ebd2.frequencia.dto;

import java.util.List;
import java.util.UUID;

public record CriteriosAnterioresResponse(UUID alunoId, List<String> criterios) {
}
