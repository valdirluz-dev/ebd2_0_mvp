package br.com.ebd2.versiculo.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

public record VersiculosLoteRequest(@NotEmpty List<@Valid VersiculoRequest> versiculos) {
}
