package br.com.ebd2.aniversario.dto;

public record AniversarioResponse(
        boolean resgatou,
        int dracmas,
        VersiculoAniversario versiculo) {

    public record VersiculoAniversario(String referencia, String texto) {
    }
}
