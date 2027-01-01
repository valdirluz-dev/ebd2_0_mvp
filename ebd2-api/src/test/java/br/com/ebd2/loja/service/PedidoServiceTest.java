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
import br.com.ebd2.loja.dto.CriarPedidoRequest;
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
                Optional.of(new PedidoRepository.ProdutoCompra(produtoId, "Livro", "FISICO", 2, true)));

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

    private <T> T comAluno(java.util.function.Supplier<T> operacao) {
        UsuarioPrincipal aluno = new UsuarioPrincipal(
                alunoId, "aluno", "ALUNO", UUID.randomUUID(), false);
        return UsuarioLogado.executarComo(aluno, operacao);
    }
}
