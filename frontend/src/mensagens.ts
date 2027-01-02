export const MENSAGENS: Record<string, string> = {
  // 400 / Validação
  VALIDACAO: 'Confira os campos destacados.',
  IMAGEM_GRANDE_DEMAIS: 'A imagem é grande demais. Escolha outra de até 5 MB.',
  IMAGEM_INVALIDA: 'Use uma imagem JPEG, PNG ou WebP.',
  ARQUIVO_GRANDE_DEMAIS: 'O arquivo é grande demais. PDF deve ter até 10 MB e página HTML até 2 MB.',
  ARQUIVO_INVALIDO: 'Formato de arquivo inválido para o tipo de conteúdo selecionado.',

  // 401
  CREDENCIAIS_INVALIDAS: 'Usuário ou senha incorretos.',
  TOKEN_AUSENTE_OU_INVALIDO: 'Sua sessão terminou. Entre de novo.',
  TOKEN_EXPIRADO: 'Sua sessão terminou. Entre de novo.',
  SESSAO_REVOGADA: 'Sua sessão terminou. Entre de novo.',
  REFRESH_INVALIDO: 'Sua sessão terminou. Entre de novo.',
  TOKEN_JA_USADO: 'Sua sessão terminou. Entre de novo.',
  TOKEN_REUTILIZADO: 'Por segurança, encerramos suas sessões. Entre de novo.',

  // 403
  SEM_PERMISSAO: 'Você não tem acesso a esta área.',
  TROCA_SENHA_OBRIGATORIA: 'Crie uma senha só sua para continuar.',
  LOJA_BLOQUEADA: 'A loja está bloqueada no momento para produtos com preço.',

  // 404
  NAO_ENCONTRADO: 'Registro não encontrado.',

  // 409 / Regras de negócio
  NOME_USUARIO_EM_USO: 'Este nome de usuário já está em uso. Escolha outro.',
  AULA_DUPLICADA: 'Já existe uma aula deste tipo nesta data.',
  AULA_CANCELADA: 'Esta aula está cancelada e não aceita lançamentos.',
  AULA_COM_REGISTROS: 'Esta aula já tem lançamentos e não pode ser removida. Você pode cancelá-la.',
  AULA_PASSADA: 'Aula que já passou não muda de data. Você pode cancelá-la.',
  AULA_NAO_EBD: 'Só a EBD pode ser marcada como a última do trimestre.',
  REALOCACAO_ENTRE_TRIMESTRES: 'A nova data fica em outro trimestre. Aulas com lançamentos precisam ficar no mesmo trimestre.',
  SEM_PERIODO_PARA_DATA: 'Não há trimestre cadastrado para esta data. Cadastre um em Períodos.',
  PERIODO_SOBREPOSTO: 'Este período se sobrepõe a outro.',
  PERIODO_NAO_CONTIGUO: 'O trimestre precisa começar no dia seguinte ao fim do anterior.',
  PERIODO_VIZINHO_COM_LANCAMENTOS: 'Essa mudança tiraria do trimestre vizinho dias que já têm lançamentos.',
  PERIODO_ENCERRADO: 'Este trimestre já foi encerrado e não aceita novos lançamentos.',
  PERIODO_NAO_ENCERRADO: 'Este trimestre não está encerrado.',
  ALUNO_NAO_PRESENTE: 'Só é possível lançar critérios para quem está presente.',
  CRITERIO_DUPLICADO: 'Este critério já foi lançado para o aluno nesta aula.',
  VISITA_DUPLICADA: 'Este visitante já foi registrado nesta aula.',
  LIMITE_EXTRAS_EXCEDIDO:
    'Este aluno está no top 3 e só pode receber mais {extrasRestantes} dracmas extras neste trimestre.',
  SALDO_INICIAL_JA_LANCADO: 'O saldo inicial deste aluno já foi lançado. Deseja lançar de novo?',
  SALDO_INSUFICIENTE: 'Faltam {faltam} dracmas para esta compra.',
  PRODUTO_DIGITAL_JA_ADQUIRIDO: 'Você já tem este item.',
  PRODUTO_INATIVO: 'Este produto não está mais disponível na loja.',
  PRODUTO_SEM_PRECO: 'Este produto chega em breve.',
  PEDIDO_NAO_CANCELAVEL: 'Este pedido já foi comprado e não pode mais ser cancelado. O cancelamento vale para o pedido inteiro.',
  PEDIDO_JA_CANCELADO: 'Este pedido já foi cancelado.',
  PEDIDO_STATUS_INVALIDO: 'O status atual deste pedido não permite essa alteração.',
  JUSTIFICATIVA_NAO_PERMITIDA: 'Não é possível justificar esta falta agora.',
  JUSTIFICATIVA_LIMITE_REJEICOES: 'Você atingiu o limite de 3 tentativas. Para pedir revisão, fale com o professor pelo WhatsApp.',
  JUSTIFICATIVA_JA_DECIDIDA: 'Esta justificativa já foi decidida: {decisao}.',
  BACKGROUND_NAO_ADQUIRIDO: 'Você só pode usar fundos que já comprou.',
  TEMA_JA_ADQUIRIDO: 'Você já possui este UI Kit no seu inventário.',
  TEMA_NAO_ADQUIRIDO: 'Compre este UI Kit na loja antes de ativá-lo.',
  TEMA_NAO_ENCONTRADO: 'UI Kit não encontrado.',
  TEMA_INATIVO: 'Este UI Kit não está mais disponível para compra.',
  MANIFESTO_INVALIDO: 'Não foi possível aplicar este tema. Mantivemos o visual padrão.',
  BADGE_JA_CONCEDIDO: 'Este aluno já tem este badge.',
  ALUNO_DESATIVADO: 'Este aluno está desativado.',

  // 423
  CONTA_BLOQUEADA: 'Muitas tentativas. Tente de novo em {minutosRestantes} minutos ou peça ao professor uma nova senha.',

  // 429
  LIMITE_REQUISICOES: 'Muitas tentativas seguidas. Aguarde {segundos} segundos.',

  // 500 / 503 / Rede
  ERRO_INTERNO: 'Algo deu errado do nosso lado. Tente de novo em instantes.',
  ARMAZENAMENTO_INDISPONIVEL: 'O armazenamento está temporariamente indisponível. Tente de novo em instantes.',
  INDISPONIVEL: 'O sistema está fora do ar no momento. Tente de novo em alguns minutos.',
  SEM_CONEXAO: 'Sem conexão. Tente de novo.',
  TIMEOUT: 'O sistema demorou a responder. Tente de novo.',
};

export const TEXTOS_UX = {
  carregando: 'Carregando...',
  acordandoSistema: 'Estamos acordando o sistema. Isso pode levar até 1 minuto, só na primeira vez.',
  sucessoSalvo: 'Pronto! Salvo com sucesso.',
  novaSenhaRegra: 'A nova senha deve ter de 8 a 72 caracteres e ser diferente da atual.',
  convidadoRestrito: 'Entre para usar esta função.',
  rascunhoNaoSalvo: 'Você tem lançamentos que ainda não foram salvos. Sair mesmo assim?',
  navegadorNaoSuportado:
    'Seu navegador pode não funcionar bem com o sistema. Use a versão mais recente do Chrome, Safari ou Edge.',
  vazioExtrato: 'Você ainda não tem dracmas. Participe da próxima EBD para começar a ganhar!',
  vazioLoja: 'A loja ainda está sendo abastecida. Volte em breve!',
  vazioPedidos: 'Você ainda não fez pedidos. Que tal conferir a loja?',
  vazioDesempenho: 'Seus gráficos aparecem depois da primeira aula com lançamentos.',
  vazioBadges: 'Você ainda não tem badges. Participe das aulas para conquistá-los!',
  vazioCaixa: 'Nenhum aviso por enquanto.',
  vazioPainel: 'Tudo em dia. Nenhuma pendência.',
  alunoInativoNome: 'Jovem que não frequenta a EBD',
  alunoInativoValor: '?? Dracmas',
  elegibilidadeCumprida: 'Requisitos de frequência cumpridos até agora.',
  elegibilidadeRisco:
    'Você faltou sem justificativa em uma das 3 últimas aulas. Isso impede o prêmio deste trimestre. Se foi justificada, envie sua justificativa.',
  elegibilidadeApoio: 'A elegibilidade ao prêmio considera sempre o trimestre atual.',
  lojaBloqueadaFalta:
    'Você faltou à EBD desta semana e não pode comprar produtos com preço. Se a falta foi justificada, envie a justificativa.',
  lojaBloqueadaSemana:
    'Esta semana a loja está fechada porque uma aula foi cancelada ou não está marcada.',
  lojaGratuitosLiberados: 'Produtos gratuitos continuam liberados.',
  carrinhoMistoAviso: 'Como há produto físico e digital, a compra vira 2 pedidos.',
  carrinhoVazio: 'Seu carrinho está vazio. Escolha um produto na loja.',
};

export function formatarMensagemErro(
  codigo?: string | null,
  detalhes?: Record<string, unknown> | null,
  fallback?: string
): string {
  // Caso especial de SALDO_INSUFICIENTE para remoção de dracmas pelo professor vs compra na loja
  if (codigo === 'SALDO_INSUFICIENTE' && detalhes && 'saldo' in detalhes && !('faltam' in detalhes)) {
    return `O aluno tem só ${String(detalhes.saldo ?? '0')} dracmas. Remova no máximo esse valor.`;
  }

  const modelo = (codigo && MENSAGENS[codigo]) || fallback || MENSAGENS.ERRO_INTERNO;
  if (!detalhes) {
    return modelo.replace(/\{[^}]+\}/g, '—');
  }
  return modelo.replace(/\{([^}]+)\}/g, (_, chave: string) => {
    const val = detalhes[chave];
    return val !== undefined && val !== null ? String(val) : '—';
  });
}
