package br.com.ebd2.loja.service;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.loja.dto.CompraResponse;
import br.com.ebd2.loja.dto.ConsolidadoPedidosResponse;
import br.com.ebd2.loja.dto.CriarPedidoRequest;
import br.com.ebd2.loja.dto.PedidoResponse;
import br.com.ebd2.loja.repository.PedidoRepository;
import br.com.ebd2.loja.repository.PedidoRepository.AlunoPedido;
import br.com.ebd2.loja.repository.PedidoRepository.ProdutoCompra;
import br.com.ebd2.notificacao.service.NotificacaoService;
import br.com.ebd2.usuario.dto.PaginaResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PedidoService {

    private static final ZoneId RECIFE = ZoneId.of("America/Recife");

    private final PedidoRepository repository;
    private final AcessoLojaService acessoLoja;
    private final NotificacaoService notificacoes;

    public PedidoService(PedidoRepository repository, AcessoLojaService acessoLoja,
            NotificacaoService notificacoes) {
        this.repository = repository;
        this.acessoLoja = acessoLoja;
        this.notificacoes = notificacoes;
    }

    @Transactional
    public CompraResponse comprar(CriarPedidoRequest request) {
        return comprar(request, true);
    }

    @Transactional
    public CompraResponse comprarTemaDigital(UUID produtoId) {
        return comprar(new CriarPedidoRequest(
                List.of(new CriarPedidoRequest.ItemRequest(produtoId, 1))), false);
    }

    private CompraResponse comprar(CriarPedidoRequest request, boolean aplicarBackgroundDigital) {
        if (request == null || request.itens() == null || request.itens().isEmpty()
                || request.itens().size() > 20) {
            throw validacao("O carrinho deve conter de 1 a 20 itens");
        }

        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Autenticação necessária");
        }
        if (!"ALUNO".equals(usuario.perfil())) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO", "Apenas alunos podem comprar");
        }

        AlunoPedido aluno = repository.bloquearAluno(usuario.id())
                .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Aluno não encontrado"));

        HashSet<UUID> produtosVistos = new HashSet<>();
        List<ItemCompra> itens = new ArrayList<>();
        long totalCalculado = 0;
        for (CriarPedidoRequest.ItemRequest item : request.itens()) {
            if (item == null || item.produtoId() == null || item.quantidade() < 1) {
                throw validacao("Cada item precisa de produto e quantidade maior ou igual a 1");
            }
            if (!produtosVistos.add(item.produtoId())) {
                throw validacao("O carrinho não pode repetir produtos");
            }
            ProdutoCompra produto = repository.bloquearProduto(item.produtoId())
                    .orElseThrow(() -> erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO",
                            "Produto não encontrado"));
            if (!produto.ativo()) {
                throw erro(HttpStatus.CONFLICT, "PRODUTO_INATIVO", "O produto está inativo");
            }
            if (produto.preco() == null) {
                throw erro(HttpStatus.CONFLICT, "PRODUTO_SEM_PRECO", "O produto ainda não tem preço");
            }
            if ("DIGITAL".equals(produto.tipo())) {
                if (item.quantidade() != 1) {
                    throw validacao("Produto digital deve ter quantidade 1");
                }
            }
            try {
                totalCalculado = Math.addExact(totalCalculado,
                        Math.multiplyExact((long) produto.preco(), item.quantidade()));
            } catch (ArithmeticException exception) {
                throw validacao("O total do carrinho excede o limite permitido");
            }
            if (totalCalculado > Integer.MAX_VALUE) {
                throw validacao("O total do carrinho excede o limite permitido");
            }
            itens.add(new ItemCompra(produto, item.quantidade()));
        }

        for (ItemCompra item : itens) {
            if ("DIGITAL".equals(item.produto().tipo())
                    && repository.possuiProdutoDigital(aluno.id(), item.produto().id())) {
                throw erro(HttpStatus.CONFLICT, "PRODUTO_DIGITAL_JA_ADQUIRIDO",
                        "O aluno já adquiriu este produto digital");
            }
        }

        OffsetDateTime agora = OffsetDateTime.now(RECIFE);
        UUID trimestreId = null;
        if (totalCalculado > 0) {
            var periodo = repository.bloquearPeriodo(agora.toLocalDate())
                    .orElseThrow(() -> periodoEncerrado());
            if (periodo.encerrado()) {
                throw periodoEncerrado();
            }
            trimestreId = periodo.id();

            var acesso = acessoLoja.calcularAcesso(aluno.id(), agora.toLocalDate());
            if (!acesso.podeComprar()) {
                throw new ErroApiException(HttpStatus.CONFLICT, "LOJA_BLOQUEADA",
                        "A loja está bloqueada para este aluno", Map.of("motivo", acesso.motivo()));
            }
            if (totalCalculado > aluno.saldo()) {
                throw new ErroApiException(HttpStatus.CONFLICT, "SALDO_INSUFICIENTE",
                        "Saldo insuficiente para concluir a compra",
                        Map.of("faltam", totalCalculado - aluno.saldo()));
            }
        }

        List<PedidoResponse> pedidos = new ArrayList<>();
        for (String tipo : List.of("FISICO", "DIGITAL")) {
            List<ItemCompra> itensDoTipo = itens.stream()
                    .filter(item -> tipo.equals(item.produto().tipo()))
                    .toList();
            if (itensDoTipo.isEmpty()) {
                continue;
            }

            UUID pedidoId = UUID.randomUUID();
            String status = "FISICO".equals(tipo) ? "FEITO" : "CONCLUIDO";
            repository.criarPedido(pedidoId, aluno.id(), status, agora);
            for (ItemCompra item : itensDoTipo) {
                repository.criarItem(pedidoId, item.produto(), item.quantidade());
                if ("DIGITAL".equals(tipo) && aplicarBackgroundDigital
                        && !repository.eTemaUiKit(item.produto().id())) {
                    repository.aplicarBackground(aluno.id(), item.produto().id());
                }
            }
            int total = repository.totalPedido(pedidoId);
            if (total > 0) {
                repository.criarDebito(UUID.randomUUID(), pedidoId, aluno.id(), trimestreId,
                        total, agora);
            }
            pedidos.add(repository.buscarResposta(pedidoId)
                    .orElseThrow(() -> new IllegalStateException("Pedido criado não pôde ser carregado")));
            if ("FISICO".equals(tipo)) {
                UUID professorId = repository.buscarProfessorId()
                        .orElseThrow(() -> new IllegalStateException("Professor não encontrado"));
                notificacoes.notificar(professorId, "PEDIDO", "Novo pedido",
                        "Um aluno realizou um pedido físico.", "PEDIDO", pedidoId);
            }
        }

        return new CompraResponse(pedidos, repository.saldo(aluno.id()));
    }

    @Transactional(readOnly = true)
    public PaginaResponse<PedidoResponse> listarAluno(UUID alunoId, String status,
            int pagina, int tamanho) {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Autenticação necessária");
        }
        if (!"PROFESSOR".equals(usuario.perfil()) && !usuario.id().equals(alunoId)) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO",
                    "Não é permitido consultar pedidos deste aluno");
        }
        return listar(alunoId, status, null, null, pagina, tamanho);
    }

    @Transactional(readOnly = true)
    public PaginaResponse<PedidoResponse> listarProfessor(String status, String tipo,
            UUID alunoId, int pagina, int tamanho) {
        return listar(null, status, tipo, alunoId, pagina, tamanho);
    }

    @Transactional(readOnly = true)
    public PedidoResponse buscar(UUID pedidoId) {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Autenticação necessária");
        }
        PedidoResponse pedido = repository.buscarResposta(pedidoId)
                .orElseThrow(() -> naoEncontrado());
        if (!"PROFESSOR".equals(usuario.perfil()) && !pedido.aluno().id().equals(usuario.id())) {
            throw naoEncontrado();
        }
        return pedido;
    }

    @Transactional(readOnly = true)
    public ConsolidadoPedidosResponse consolidado(String status) {
        List<String> statuses = separar(status);
        if (statuses.isEmpty()) {
            statuses = List.of("FEITO", "COMPRADO");
        }
        for (String valor : statuses) {
            validarStatus(valor);
        }
        return repository.consolidado(statuses);
    }

    @Transactional
    public PedidoResponse cancelar(UUID pedidoId) {
        UsuarioPrincipal usuario = usuarioAutenticado();
        PedidoRepository.PedidoBloqueado pedido = repository.bloquearPedido(pedidoId)
                .orElseThrow(this::naoEncontrado);

        if (!"PROFESSOR".equals(usuario.perfil()) && !pedido.alunoId().equals(usuario.id())) {
            throw naoEncontrado();
        }
        if ("CANCELADO".equals(pedido.status())) {
            throw erro(HttpStatus.CONFLICT, "PEDIDO_JA_CANCELADO",
                    "O pedido já está cancelado");
        }
        if (pedido.digital() || !"FEITO".equals(pedido.status())) {
            throw erro(HttpStatus.CONFLICT, "PEDIDO_NAO_CANCELAVEL",
                    "Somente pedido físico em FEITO pode ser cancelado");
        }

        String canceladoPor = "PROFESSOR".equals(usuario.perfil()) ? "PROFESSOR" : "ALUNO";
        repository.cancelar(pedidoId, canceladoPor);

        if (pedido.total() > 0) {
            UUID trimestreId = repository.buscarTrimestrePedido(pedidoId)
                    .orElseThrow(() -> new IllegalStateException(
                            "Pedido comprado não possui trimestre de débito"));
            repository.criarEstorno(UUID.randomUUID(), pedidoId, pedido.alunoId(),
                    trimestreId, pedido.total(), OffsetDateTime.now(RECIFE));
        }

        if ("PROFESSOR".equals(usuario.perfil())) {
            notificacoes.notificar(pedido.alunoId(), "PEDIDO", "Pedido cancelado",
                    "Seu pedido foi cancelado pelo professor.", "PEDIDO", pedidoId);
        } else {
            UUID professorId = repository.buscarProfessorId()
                    .orElseThrow(() -> new IllegalStateException("Professor não encontrado"));
            notificacoes.notificar(professorId, "PEDIDO", "Pedido cancelado",
                    "Um pedido foi cancelado pelo aluno.", "PEDIDO", pedidoId);
        }

        return repository.buscarResposta(pedidoId)
                .orElseThrow(() -> new IllegalStateException("Pedido cancelado não pôde ser carregado"));
    }

    @Transactional
    public PedidoResponse marcarComprado(UUID pedidoId) {
        usuarioProfessor();
        PedidoRepository.PedidoBloqueado pedido = repository.bloquearPedido(pedidoId)
                .orElseThrow(this::naoEncontrado);

        if (!pedido.status().equals("FEITO") || pedido.digital()) {
            throw erro(HttpStatus.CONFLICT, "PEDIDO_STATUS_INVALIDO",
                    "O pedido não está em FEITO");
        }

        repository.marcarComprado(pedidoId);
        notificacoes.notificar(pedido.alunoId(), "PEDIDO", "Pedido comprado",
                "Seu pedido foi marcado como comprado.", "PEDIDO", pedidoId);
        return repository.buscarResposta(pedidoId)
                .orElseThrow(() -> new IllegalStateException("Pedido comprado não pôde ser carregado"));
    }

    @Transactional
    public PedidoResponse marcarEntregue(UUID pedidoId) {
        usuarioProfessor();
        PedidoRepository.PedidoBloqueado pedido = repository.bloquearPedido(pedidoId)
                .orElseThrow(this::naoEncontrado);

        if (!pedido.status().equals("COMPRADO")) {
            throw erro(HttpStatus.CONFLICT, "PEDIDO_STATUS_INVALIDO",
                    "O pedido não está em COMPRADO");
        }

        repository.marcarEntregue(pedidoId);
        notificacoes.notificar(pedido.alunoId(), "PEDIDO", "Pedido entregue",
                "Seu pedido foi marcado como entregue.", "PEDIDO", pedidoId);
        return repository.buscarResposta(pedidoId)
                .orElseThrow(() -> new IllegalStateException("Pedido entregue não pôde ser carregado"));
    }

    private PaginaResponse<PedidoResponse> listar(UUID donoId, String status, String tipo,
            UUID alunoId, int pagina, int tamanho) {
        if (pagina < 0 || tamanho < 1 || tamanho > 100) {
            throw validacao("A paginação solicitada é inválida");
        }
        List<String> statuses = separar(status);
        for (String valor : statuses) {
            validarStatus(valor);
        }
        if (tipo != null) {
            tipo = tipo.strip().toUpperCase();
            if (!tipo.equals("FISICO") && !tipo.equals("DIGITAL")) {
                throw validacao("O tipo deve ser FISICO ou DIGITAL");
            }
        }
        long total = repository.contarPedidos(donoId, statuses, tipo, alunoId);
        List<PedidoResponse> itens = repository.listarPedidos(
                donoId, statuses, tipo, alunoId, tamanho, (long) pagina * tamanho);
        int paginas = total == 0 ? 0 : (int) ((total + tamanho - 1) / tamanho);
        return new PaginaResponse<>(itens, pagina, tamanho, total, paginas);
    }

    private List<String> separar(String valor) {
        if (valor == null || valor.isBlank()) {
            return List.of();
        }
        return java.util.Arrays.stream(valor.split(","))
                .map(String::strip)
                .filter(part -> !part.isBlank())
                .map(String::toUpperCase)
                .distinct()
                .toList();
    }

    private void validarStatus(String status) {
        if (!List.of("FEITO", "COMPRADO", "ENTREGUE", "CANCELADO", "CONCLUIDO").contains(status)) {
            throw validacao("Status de pedido inválido");
        }
    }

    private ErroApiException naoEncontrado() {
        return erro(HttpStatus.NOT_FOUND, "NAO_ENCONTRADO", "Pedido não encontrado");
    }

    private ErroApiException periodoEncerrado() {
        return erro(HttpStatus.CONFLICT, "PERIODO_ENCERRADO",
                "O trimestre atual está encerrado");
    }

    private UsuarioPrincipal usuarioAutenticado() {
        UsuarioPrincipal usuario = UsuarioLogado.usuarioAtual();
        if (usuario == null) {
            throw erro(HttpStatus.UNAUTHORIZED, "TOKEN_AUSENTE_OU_INVALIDO",
                    "Autenticação necessária");
        }
        return usuario;
    }

    private void usuarioProfessor() {
        UsuarioPrincipal usuario = usuarioAutenticado();
        if (!"PROFESSOR".equals(usuario.perfil())) {
            throw erro(HttpStatus.FORBIDDEN, "SEM_PERMISSAO",
                    "Apenas professores podem alterar este pedido");
        }
    }

    private ErroApiException validacao(String mensagem) {
        return erro(HttpStatus.BAD_REQUEST, "VALIDACAO", mensagem);
    }

    private ErroApiException erro(HttpStatus status, String codigo, String mensagem) {
        return new ErroApiException(status, codigo, mensagem);
    }

    private record ItemCompra(ProdutoCompra produto, int quantidade) {
    }
}
