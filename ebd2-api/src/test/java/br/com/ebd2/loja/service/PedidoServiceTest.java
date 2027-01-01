package br.com.ebd2.loja.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import br.com.ebd2.comum.security.UsuarioLogado;
import br.com.ebd2.comum.security.UsuarioPrincipal;
import br.com.ebd2.comum.web.ErroApiException;
import br.com.ebd2.loja.dto.CompraResponse;
import br.com.ebd2.loja.dto.CriarPedidoRequest;
import br.com.ebd2.loja.dto.PedidoResponse;
import br.com.ebd2.loja.repository.PedidoRepository;
import br.com.ebd2.notificacao.service.NotificacaoService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.mockito.Mockito;

class PedidoServiceTest {

    private final PedidoRepository repository = Mockito.mock(PedidoRepository.class);
    private final AcessoLojaService acessoLoja = Mockito.mock(AcessoLojaService.class);
    private final NotificacaoService notificacoes = Mockito.mock(NotificacaoService.class);
    private final PedidoService service = new PedidoService(repository, acessoLoja, notificacoes);
    private final UUID alunoId = UUID.randomUUID();

    @Test
    void carrinhoNaoPermiteProdutoRepetido() {
        UUID produtoId = UUID.randomUUID();
        when(repository.bloquearAluno(alunoId)).thenReturn(
                Optional.of(new PedidoRepository.AlunoPedido(alunoId, "aluno", 10)));
        when(repository.bloquearProduto(produtoId)).thenReturn(
                Optional.of(new PedidoRepository.ProdutoCompra(
                        produtoId, "Livro", "FISICO", 2, true)));

        ErroApiException erro = comAluno(() -> assertThrows(ErroApiException.class,
                () -> service.comprar(new CriarPedidoRequest(List.of(
                        new CriarPedidoRequest.ItemRequest(produtoId, 1),
                        new CriarPedidoRequest.ItemRequest(produtoId, 1))))));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        assertEquals("VALIDACAO", erro.codigo());
        verify(repository).bloquearProduto(produtoId);
        verify(repository, never()).criarPedido(
                Mockito.any(), Mockito.any(), Mockito.any(), Mockito.any());
    }

    @Test
    void produtoDigitalExigeQuantidadeUmAntesDeConsultarPosse() {
        UUID produtoId = UUID.randomUUID();
        when(repository.bloquearAluno(alunoId)).thenReturn(
                Optional.of(new PedidoRepository.AlunoPedido(alunoId, "aluno", 10)));
        when(repository.bloquearProduto(produtoId)).thenReturn(
                Optional.of(new PedidoRepository.ProdutoCompra(produtoId, "Fundo", "DIGITAL", 2, true)));

        ErroApiException erro = comAluno(() -> assertThrows(ErroApiException.class,
                () -> service.comprar(new CriarPedidoRequest(List.of(
                        new CriarPedidoRequest.ItemRequest(produtoId, 2))))));

        assertEquals(HttpStatus.BAD_REQUEST, erro.status());
        verify(repository, never()).possuiProdutoDigital(alunoId, produtoId);
    }

    @Test
    void compraDeTemaDigitalNaoAtivaBackgroundAutomaticamente() {
        UUID produtoId = UUID.randomUUID();
        UUID pedidoId = UUID.randomUUID();
        PedidoResponse pedido = new PedidoResponse(pedidoId, "DIGITAL", "CONCLUIDO", 0,
                List.of(), List.of(), new PedidoResponse.AlunoResponse(alunoId, "aluno"),
                java.time.Instant.now());
        when(repository.bloquearAluno(alunoId)).thenReturn(
                Optional.of(new PedidoRepository.AlunoPedido(alunoId, "aluno", 0)));
        when(repository.bloquearProduto(produtoId)).thenReturn(
                Optional.of(new PedidoRepository.ProdutoCompra(
                        produtoId, "Promessa das Estrelas", "DIGITAL", 0, true)));
        when(repository.eTemaUiKit(produtoId)).thenReturn(true);
        when(repository.totalPedido(Mockito.any())).thenReturn(0);
        when(repository.buscarResposta(Mockito.any())).thenReturn(Optional.of(pedido));
        when(repository.saldo(alunoId)).thenReturn(0);

        CompraResponse resultado = comAluno(() -> service.comprar(new CriarPedidoRequest(List.of(
                new CriarPedidoRequest.ItemRequest(produtoId, 1)))));

        assertEquals(1, resultado.pedidos().size());
        verify(repository, never()).aplicarBackground(alunoId, produtoId);
    }

    @Test
    void cancelarPedidoCriaUmEstornoIntegral() {
        UUID pedidoId = UUID.randomUUID();
        UUID trimestreId = UUID.randomUUID();
        PedidoRepository.PedidoBloqueado pedido =
                new PedidoRepository.PedidoBloqueado(pedidoId, "FEITO", 25, alunoId, false);
        PedidoResponse resposta = pedidoResposta(pedidoId);
        when(repository.bloquearPedido(pedidoId)).thenReturn(Optional.of(pedido));
        when(repository.buscarTrimestrePedido(pedidoId)).thenReturn(Optional.of(trimestreId));
        when(repository.buscarResposta(pedidoId)).thenReturn(Optional.of(resposta));
        when(repository.buscarProfessorId()).thenReturn(Optional.of(UUID.randomUUID()));

        PedidoResponse resultado = comAluno(() -> service.cancelar(pedidoId));

        assertEquals(pedidoId, resultado.id());
        verify(repository).cancelar(pedidoId, "ALUNO");
        verify(repository).criarEstorno(Mockito.any(), Mockito.eq(pedidoId),
                Mockito.eq(alunoId), Mockito.eq(trimestreId), Mockito.eq(25), Mockito.any());
    }

    @Test
    void cancelarDuasVezesNaoCriaSegundoEstorno() {
        UUID pedidoId = UUID.randomUUID();
        PedidoRepository.PedidoBloqueado pedido =
                new PedidoRepository.PedidoBloqueado(pedidoId, "CANCELADO", 25, alunoId, false);
        when(repository.bloquearPedido(pedidoId)).thenReturn(Optional.of(pedido));

        ErroApiException erro = comAluno(() -> assertThrows(ErroApiException.class,
                () -> service.cancelar(pedidoId)));

        assertEquals(HttpStatus.CONFLICT, erro.status());
        assertEquals("PEDIDO_JA_CANCELADO", erro.codigo());
        verify(repository, never()).cancelar(Mockito.any(), Mockito.any());
        verify(repository, never()).criarEstorno(
                Mockito.any(), Mockito.any(), Mockito.any(), Mockito.any(),
                Mockito.anyInt(), Mockito.any());
    }

    @Test
    void pedidoCompradoNaoPodeSerCancelado() {
        UUID pedidoId = UUID.randomUUID();
        PedidoRepository.PedidoBloqueado pedido =
                new PedidoRepository.PedidoBloqueado(pedidoId, "COMPRADO", 25, alunoId, false);
        when(repository.bloquearPedido(pedidoId)).thenReturn(Optional.of(pedido));

        ErroApiException erro = comAluno(() -> assertThrows(ErroApiException.class,
                () -> service.cancelar(pedidoId)));

        assertEquals("PEDIDO_NAO_CANCELAVEL", erro.codigo());
        verify(repository, never()).cancelar(Mockito.any(), Mockito.any());
    }

    @Test
    void marcarCompradoExigeStatusFeito() {
        UUID pedidoId = UUID.randomUUID();
        PedidoRepository.PedidoBloqueado pedido =
                new PedidoRepository.PedidoBloqueado(pedidoId, "ENTREGUE", 25, alunoId, false);
        when(repository.bloquearPedido(pedidoId)).thenReturn(Optional.of(pedido));

        ErroApiException erro = comProfessor(() -> assertThrows(ErroApiException.class,
                () -> service.marcarComprado(pedidoId)));

        assertEquals(HttpStatus.CONFLICT, erro.status());
        assertEquals("PEDIDO_STATUS_INVALIDO", erro.codigo());
        verify(repository, never()).marcarComprado(pedidoId);
    }

    @Test
    void marcarEntregueExigeStatusComprado() {
        UUID pedidoId = UUID.randomUUID();
        PedidoRepository.PedidoBloqueado pedido =
                new PedidoRepository.PedidoBloqueado(pedidoId, "FEITO", 25, alunoId, false);
        when(repository.bloquearPedido(pedidoId)).thenReturn(Optional.of(pedido));

        ErroApiException erro = comProfessor(() -> assertThrows(ErroApiException.class,
                () -> service.marcarEntregue(pedidoId)));

        assertEquals("PEDIDO_STATUS_INVALIDO", erro.codigo());
        verify(repository, never()).marcarEntregue(pedidoId);
    }

    private PedidoResponse pedidoResposta(UUID pedidoId) {
        return new PedidoResponse(pedidoId, "FISICO", "CANCELADO", 25,
                List.of(), List.of(), new PedidoResponse.AlunoResponse(alunoId, "aluno"),
                java.time.Instant.now());
    }

    private <T> T comAluno(java.util.function.Supplier<T> operacao) {
        UsuarioPrincipal aluno = new UsuarioPrincipal(
                alunoId, "aluno", "ALUNO", UUID.randomUUID(), false);
        return UsuarioLogado.executarComo(aluno, operacao);
    }

    private <T> T comProfessor(java.util.function.Supplier<T> operacao) {
        UsuarioPrincipal professor = new UsuarioPrincipal(
                UUID.randomUUID(), "professor", "PROFESSOR", UUID.randomUUID(), false);
        return UsuarioLogado.executarComo(professor, operacao);
    }
}
