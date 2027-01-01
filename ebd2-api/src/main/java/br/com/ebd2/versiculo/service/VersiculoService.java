package br.com.ebd2.versiculo.service;

import java.util.List;
import java.util.UUID;

import br.com.ebd2.versiculo.dto.VersiculoRequest;
import br.com.ebd2.versiculo.dto.VersiculoResponse;
import br.com.ebd2.versiculo.repository.VersiculoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VersiculoService {

    private final VersiculoRepository repository;

    public VersiculoService(VersiculoRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<VersiculoResponse> listar() {
        return repository.listarOrdenados().stream()
                .map(versiculo -> new VersiculoResponse(
                        versiculo.getId(), versiculo.getReferencia(), versiculo.getTexto(),
                        versiculo.getCreatedAt()))
                .toList();
    }

    @Transactional
    public int cadastrarLote(List<VersiculoRequest> versiculos) {
        int criados = 0;
        for (VersiculoRequest versiculo : versiculos) {
            criados += repository.inserirSeAusente(
                    UUID.randomUUID(), versiculo.referencia(), versiculo.texto());
        }
        return criados;
    }
}
