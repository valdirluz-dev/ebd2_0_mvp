package br.com.ebd2.versiculo.service;

import java.util.List;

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
        return repository.listar();
    }

    @Transactional
    public int cadastrarLote(List<VersiculoRequest> versiculos) {
        return repository.cadastrarLote(versiculos);
    }
}
