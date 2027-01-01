package br.com.ebd2.material.service;

import java.io.IOException;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.imagem.service.ImagemService;
import br.com.ebd2.material.TipoConteudo;
import br.com.ebd2.material.armazenamento.ArmazenamentoArquivo;
import br.com.ebd2.material.armazenamento.ReconciliacaoArquivosService;
import br.com.ebd2.material.armazenamento.ValidadorArquivoMaterial;
import br.com.ebd2.material.dto.DadosMaterialRequest;
import br.com.ebd2.material.dto.MaterialResponse;
import br.com.ebd2.material.repository.MaterialRepository;
import br.com.ebd2.material.repository.MaterialRepository.Material;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class MaterialService {

    private final MaterialRepository repository;
    private final ArmazenamentoArquivo armazenamento;
    private final ValidadorArquivoMaterial validador;
    private final ReconciliacaoArquivosService reconciliacao;
    private final ImagemService imagens;

    public MaterialService(
            MaterialRepository repository,
            ArmazenamentoArquivo armazenamento,
            ValidadorArquivoMaterial validador,
            ReconciliacaoArquivosService reconciliacao,
            ImagemService imagens) {
        this.repository = repository;
        this.armazenamento = armazenamento;
        this.validador = validador;
        this.reconciliacao = reconciliacao;
        this.imagens = imagens;
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> listar() {
        List<Material> materiais = repository.listarAtivos();
        Map<UUID, Long> tamanhos = armazenamento.tamanhos(materiais.stream()
                .map(Material::arquivoId)
                .filter(id -> id != null)
                .toList());
        return materiais.stream().map(material -> resposta(material, tamanhos)).toList();
    }

    @Transactional
    public MaterialResponse criar(DadosMaterialRequest dados, MultipartFile arquivo) {
        validarMetadados(dados, null);
        UUID arquivoId = armazenarNovoArquivo(dados, arquivo);
        Material material = criarMaterial(UUID.randomUUID(), dados, arquivoId);
        repository.criar(material);
        return resposta(material);
    }

    @Transactional
    public MaterialResponse atualizar(UUID id, DadosMaterialRequest dados, MultipartFile arquivo) {
        if (dados.tipoConteudo() == TipoConteudo.LINK && arquivo != null) {
            throw validacao("Não é permitido enviar arquivo para conteúdo LINK");
        }
        Material atual = repository.buscar(id).orElseThrow(this::naoEncontrado);
        validarMetadados(dados, atual.previewUrl());
        UUID arquivoId = atual.arquivoId();
        UUID arquivoAnterior = atual.arquivoId();

        if (temArquivo(arquivo)) {
            arquivoId = armazenarNovoArquivo(dados, arquivo);
        } else if (dados.tipoConteudo() == TipoConteudo.LINK) {
            arquivoId = null;
        } else if (dados.tipoConteudo() != atual.tipoConteudo() || arquivoId == null) {
            throw validacao("Um novo arquivo é obrigatório ao alterar o tipo de conteúdo");
        }

        Material atualizado = criarMaterial(id, dados, arquivoId);
        repository.atualizar(atualizado);
        if (!Objects.equals(atual.previewUrl(), atualizado.previewUrl())) {
            imagens.liberar(atual.previewUrl());
        }
        if (arquivoAnterior != null && !arquivoAnterior.equals(arquivoId)) {
            excluirDepoisDoCommit(arquivoAnterior);
        }
        return resposta(atualizado);
    }

    @Transactional
    public void excluir(UUID id) {
        Material material = repository.buscar(id).orElseThrow(this::naoEncontrado);
        repository.excluir(id);
        imagens.liberar(material.previewUrl());
        if (material.arquivoId() != null) {
            excluirDepoisDoCommit(material.arquivoId());
        }
    }

    @Transactional(readOnly = true)
    public ConteudoMaterial conteudo(UUID id, String ifNoneMatch) {
        Material material = repository.buscar(id).orElseThrow(this::naoEncontrado);
        if (!material.ativo()) {
            throw naoEncontrado();
        }
        if (material.tipoConteudo() == TipoConteudo.LINK || material.arquivoId() == null) {
            throw naoEncontrado();
        }

        String hash = armazenamento.lerHash(material.arquivoId());
        MaterialResponse dados = resposta(material, Map.of());
        if (correspondeEtag(ifNoneMatch, hash)) {
            return new ConteudoMaterial(dados, hash, null, true);
        }
        return new ConteudoMaterial(dados, hash, armazenamento.ler(material.arquivoId()), false);
    }

    @Transactional
    public int reconciliar() {
        return reconciliacao.removerOrfaos();
    }

    private UUID armazenarNovoArquivo(DadosMaterialRequest dados, MultipartFile arquivo) {
        if (dados.tipoConteudo() == TipoConteudo.LINK) {
            if (arquivo != null) {
                throw validacao("Não é permitido enviar arquivo para conteúdo LINK");
            }
            return null;
        }
        if (!temArquivo(arquivo)) {
            throw validacao("O arquivo é obrigatório para conteúdo PDF ou PAGINA");
        }

        byte[] conteudo;
        try {
            conteudo = arquivo.getBytes();
        } catch (IOException exception) {
            throw new ErroApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "ERRO_INTERNO", "Não foi possível ler o arquivo enviado");
        }
        if (dados.tipoConteudo() == TipoConteudo.PDF) {
            validador.validarPdf(conteudo);
        } else {
            validador.validarPagina(conteudo);
        }
        return armazenamento.salvar(dados.tipoConteudo(), conteudo);
    }

    private void validarMetadados(DadosMaterialRequest dados, String previewAtual) {
        String url = stripOuNulo(dados.url());
        String previewUrl = stripOuNulo(dados.previewUrl());
        if (dados.tipoConteudo() == TipoConteudo.LINK) {
            validarUrl(url, "A URL é obrigatória para conteúdo LINK");
            if (stripOuNulo(dados.nomeArquivo()) != null) {
                throw validacao("nomeArquivo não é permitido para conteúdo LINK");
            }
        } else {
            if (url != null) {
                throw validacao("url não é permitido para conteúdo PDF ou PAGINA");
            }
            if (stripOuNulo(dados.nomeArquivo()) == null) {
                throw validacao("nomeArquivo é obrigatório para conteúdo PDF ou PAGINA");
            }
        }
        if (previewUrl != null && !Objects.equals(previewUrl, previewAtual)) {
            imagens.validarUrlImagem(previewUrl);
        }
    }

    private void validarUrl(String valor, String mensagem) {
        if (valor == null) {
            throw validacao(mensagem);
        }
        try {
            URI uri = URI.create(valor);
            String esquema = uri.getScheme();
            if (!uri.isAbsolute() || uri.getHost() == null
                    || !("http".equalsIgnoreCase(esquema) || "https".equalsIgnoreCase(esquema))) {
                throw validacao(mensagem);
            }
        } catch (IllegalArgumentException exception) {
            throw validacao(mensagem);
        }
    }

    private Material criarMaterial(UUID id, DadosMaterialRequest dados, UUID arquivoId) {
        return new Material(
                id,
                dados.titulo().strip(),
                stripOuNulo(dados.descricao()),
                dados.categoria(),
                dados.tipoConteudo(),
                stripOuNulo(dados.url()),
                stripOuNulo(dados.nomeArquivo()),
                stripOuNulo(dados.previewUrl()),
                dados.ordem() == null ? 0 : dados.ordem(),
                dados.ativo() == null || dados.ativo(),
                arquivoId);
    }

    private MaterialResponse resposta(Material material) {
        Long tamanho = material.arquivoId() == null
                ? null
                : armazenamento.tamanhos(List.of(material.arquivoId())).get(material.arquivoId());
        return resposta(material, tamanho == null ? Map.of() : Map.of(material.arquivoId(), tamanho));
    }

    private MaterialResponse resposta(Material material, Map<UUID, Long> tamanhos) {
        return new MaterialResponse(
                material.id(), material.titulo(), material.descricao(), material.categoria(),
                material.tipoConteudo(), material.url(), material.nomeArquivo(), material.previewUrl(),
                material.ordem(), material.ativo(),
                material.arquivoId() == null ? null : tamanhos.get(material.arquivoId()));
    }

    private boolean correspondeEtag(String ifNoneMatch, String hash) {
        if (ifNoneMatch == null) {
            return false;
        }
        for (String recebido : ifNoneMatch.split(",")) {
            String etag = recebido.trim();
            if ("*".equals(etag)) {
                return true;
            }
            if (etag.startsWith("W/")) {
                etag = etag.substring(2);
            }
            if (etag.length() >= 2 && etag.charAt(0) == '"' && etag.charAt(etag.length() - 1) == '"') {
                etag = etag.substring(1, etag.length() - 1);
            }
            if (hash.equals(etag)) {
                return true;
            }
        }
        return false;
    }

    private void excluirDepoisDoCommit(UUID id) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    armazenamento.excluir(id);
                }
            });
        } else {
            armazenamento.excluir(id);
        }
    }

    private boolean temArquivo(MultipartFile arquivo) {
        return arquivo != null && !arquivo.isEmpty();
    }

    private String stripOuNulo(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        return valor.strip();
    }

    private ErroApiException validacao(String mensagem) {
        return new ErroApiException(HttpStatus.BAD_REQUEST, "VALIDACAO", mensagem);
    }

    private ErroApiException naoEncontrado() {
        return new ErroApiException(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Material não encontrado");
    }

    public record ConteudoMaterial(MaterialResponse material, String sha256, byte[] bytes, boolean naoModificado) {
    }
}
