# EBD 2.0: prompts para completar a API

Data: 31/12/2026. Base: código enviado (`ebd2_0_mvp-main`), documentos 03, 07, 11a e 13, e o contrato que o front já usa nas rotas simuladas.

## Como usar

1. Salve este arquivo em `docs/PROMPTS_API.md`, no repositório da API.
2. Envie ao agente **um prompt por vez**, nesta ordem, assim:
   `Leia a seção "Regras comuns" e o prompt P05 de docs/PROMPTS_API.md e implemente somente o P05.`
3. Revise, rode os testes, faça o deploy e só então passe ao próximo.

**Antes do P01:** aplique a correção do encerramento de trimestre (`V21__adiciona_motivo_inelegibilidade_no_resultado.sql`).

| Ordem | Prompt | Depende de |
|---|---|---|
| P01 | Notificações: base e eventos existentes | V21 |
| P02 | Notificações em lote (frequência e critérios) | P01 |
| P03 | Mensagens avulsas do professor | P01 |
| P04 | Acesso semanal à loja | |
| P05 | Compra | P01, P04 |
| P06 | Consulta de pedidos | P05 |
| P07 | Cancelar, comprado, entregue | P06 |
| P08 | Backgrounds | P05 |
| P09 | Parâmetros editáveis | |
| P10 | Edição de critérios | |
| P11 | Posições no perfil do colega | |
| P12 | Mensagens de sugestão | |
| P13 | Desempenho completo | P12 |
| P14 | Badges: catálogo e concessão manual | |
| P15 | Badges automáticos em frequência e critérios | P13, P14 |
| P16 | Badges no encerramento do trimestre | P14 |
| P17 | Aniversário | P01, P09 |
| P18 | Estatísticas da turma | |
| P19 | Upload de imagens | |
| P20 | Foto do perfil | P19 |
| P21 | Front-end: desligar as simulações | o que já estiver publicado |

---

## Regras comuns (valem para todos os prompts)

- Stack real: Java 21, Spring Boot 4, **JdbcTemplate** (siga o código existente, não crie entidades JPA), PostgreSQL, Flyway.
- Camadas Controller → Service → Repository; DTOs são `record`; autorização com `@PreAuthorize`; um módulo usa o outro pelo Service.
- Erros: `ErroApiException(status, codigo, mensagem, detalhes)`. Valide no service antes que o gatilho do banco dispare. Se um erro de banco novo puder chegar ao cliente, mapeie no `GlobalExceptionHandler`.
- Escrita com `@Transactional` no pacote `service` (o `AtorTransacaoAspect` define o ator da auditoria). Notificação vai na mesma transação do evento.
- "Hoje" é sempre `America/Recife`. Rota com `{alunoId}` aceita `me`; aluno só acessa o próprio; professor acessa qualquer um.
- **Nunca** exponha o nome cadastrado nem a data de nascimento em tela pública ou a outro aluno. Não registre em log nome, token ou corpo de requisição.
- Banco: nesta etapa **você está autorizado a ler** `db/migration/*` para conhecer esquema e gatilhos. **Nunca edite** uma migration existente; mudança é arquivo novo com o próximo número livre.
- Estas funcionalidades estavam fora do MVP. Onde `.github/copilot-instructions.md` ou `docs/MVP_BACKEND.md` disserem para não implementá-las, este prompt prevalece.
- Faça **só** o que o prompt pede. Regra não coberta: escolha o mais simples e registre em `docs/DECISOES.md`. Mudança de contrato: registre em `docs/CONTRATO_MUDANCAS.md`.
- Testes: unitários do service **e** teste de integração com Testcontainers que grave de verdade no banco (teste com repositório simulado não detecta SQL errado). `./mvnw verify` deve passar. Se não conseguir rodar algum teste, diga qual.
- Ao terminar, liste os arquivos alterados, as rotas prontas e as decisões tomadas.

---

## P01. Notificações: base e eventos existentes (US-038, US-049; RF-020)

**Situação:** `GET /notificacoes` existe, mas nenhum código grava na tabela `notificacao`. O front lê `lida` (booleano) e a API devolve só `lidaEm`, então tudo aparece como não lido.

Implemente:
1. `NotificacaoService.notificar(destinatarioId, tipo, titulo, mensagem, referenciaTipo, referenciaId)` com `Propagation.MANDATORY`. `tipo`: `DRACMAS`, `JUSTIFICATIVA`, `PEDIDO`, `VISITANTE`, `MENSAGEM`. `referenciaTipo` e `referenciaId` são ambos nulos ou ambos preenchidos (há `CHECK`).
2. Acrescente `lida` à resposta de `GET /notificacoes`, mantendo `lidaEm`.
3. Grave notificação para: dracmas `EXTRA` e `DESAFIO`, ajuste a crédito, remoção e saldo inicial (aluno); crédito por visitante (aluno); justificativa aceita ou rejeitada (aluno); 3ª visita com decisão pendente (professor).
4. A mensagem mostra o valor com sinal (ex.: "+25: você ganhou o desafio") e o motivo, quando houver. Use `referenciaTipo` `DRACMAS`, `JUSTIFICATIVA` ou `VISITANTE`.

**Pronto quando:** cada evento gera exatamente uma notificação; se a transação do evento falha, nada é gravado; um usuário não vê nem marca notificação de outro.

## P02. Notificações em lote: frequência e critérios (RF-020)

Em `PUT /aulas/{id}/frequencias` e `POST /aulas/{id}/criterios`, gere **uma notificação por aluno por requisição**, com a soma líquida de dracmas (positiva ou negativa). Líquido zero não notifica. `referenciaTipo = DRACMAS`, `referenciaId` = id da aula.

**Pronto quando:** salvar 3 critérios para 2 alunos gera 2 notificações; salvar a mesma frequência de novo não gera nenhuma.

## P03. Mensagens avulsas (US-039)

`POST /notificacoes/mensagens` (PROFESSOR). Corpo: `{destinatarioId?, turma?, mensagem}`, exatamente um entre `destinatarioId` e `turma=true`; `mensagem` de 1 a 500. Turma = uma notificação por aluno **ativo**. `tipo = MENSAGEM`, título "Mensagem do professor" ou "Aviso para a turma", referências nulas. Resposta `204`. Erros: `400 VALIDACAO`, `404 NAO_ENCONTRADO`.

**Pronto quando:** aluno recebe `403`; aluno desativado não recebe o aviso da turma.

## P04. Acesso semanal à loja (US-028; RF-014)

`GET /alunos/{alunoId}/acesso-loja` (PROFESSOR ou o próprio). Resposta: `{podeComprar, motivo, semanaInicio, semanaFim}`; `motivo`: `FALTA_EBD`, `SEM_EBD_NA_SEMANA` ou `null`.

Regras:
- Semana de domingo a sábado contendo hoje (`aula.semana_inicio`).
- Libera só se a semana tem EBD **e** doutrina ativas e o aluno tem `P` ou `FJ` em todas.
- Sem uma das duas, ou com uma cancelada e não realocada: `SEM_EBD_NA_SEMANA`.
- `F` ou frequência ainda não registrada: `FALTA_EBD`.
- Coloque a regra em um método de service reutilizável pelo P05.

**Pronto quando:** há teste para as 9 combinações da tabela do RF-014, mais aula cancelada e sem registro.

## P05. Compra (US-029, US-030, US-048, US-068; RF-016)

`POST /pedidos` (ALUNO). Corpo `{itens:[{produtoId, quantidade}]}`, 1 a 20 itens, sem produto repetido, quantidade ≥ 1. Resposta `201`:
`{pedidos:[{id, tipo, status, totalDoPedido, itens:[{produto:{id,nome,tipo}, quantidade, precoUnitarioDracmas}], historico:[{status, em}], aluno:{id,nomeUsuario}, createdAt}], saldoApos}`

Ordem das verificações: produto existe (`404`) e está ativo (`409 PRODUTO_INATIVO`); tem preço (`409 PRODUTO_SEM_PRECO`); digital com quantidade 1 (`400`) e ainda não adquirido (`409 PRODUTO_DIGITAL_JA_ADQUIRIDO`); se o total for maior que zero, acesso (`409 LOJA_BLOQUEADA`, `detalhes.motivo`) e saldo (`409 SALDO_INSUFICIENTE`, `detalhes.faltam`).

Regras:
- Carrinho misto gera 2 pedidos: físico nasce `FEITO`, digital nasce `CONCLUIDO`. Tudo em uma transação.
- Por pedido: inserir `pedido` (sem total), depois `item_pedido` com o preço atual, ler o total e inserir o lançamento `COMPRA` negativo no trimestre de hoje (nenhum lançamento se total 0). Leia V11 e V12: os gatilhos exigem essa ordem.
- Bloqueie a linha do aluno (`SELECT ... FOR UPDATE`) antes de conferir saldo e posse.
- Total zero não exige acesso nem saldo.
- Produto digital comprado é aplicado como background (`usuario.background_produto_id`).
- Pedido físico notifica o professor (`PEDIDO`).
- Trimestre atual encerrado: `409 PERIODO_ENCERRADO`.

**Pronto quando:** testes com banco cobrem carrinho misto, item gratuito, loja bloqueada, saldo insuficiente (nada gravado) e duas compras simultâneas que não deixam saldo negativo.

## P06. Consulta de pedidos (US-029, US-032, US-033)

Use o mesmo formato de `Pedido` do P05.
- `GET /alunos/{alunoId}/pedidos?status&page&size` (PROFESSOR ou o próprio), mais recente primeiro.
- `GET /pedidos?status&tipo&alunoId&page&size` (PROFESSOR).
- `GET /pedidos/{id}` (PROFESSOR ou dono; outro aluno recebe `404`).
- `GET /pedidos/consolidado?status` (PROFESSOR; padrão `FEITO` e `COMPRADO`; só físicos): `{porAluno:[{aluno:{id,nomeUsuario}, itens:[{produtoNome, quantidade}]}], porProduto:[{produtoId, nome, quantidade}]}`.

`tipo` vem dos itens; `historico` vem das datas do pedido. Paginação no padrão `PaginaResponse`. Evite uma consulta por pedido para buscar itens.

## P07. Cancelar, marcar comprado e entregue (US-031, US-032, US-033; RF-017)

- `POST /pedidos/{id}/cancelar` (dono ou PROFESSOR): só físico em `FEITO`. Primeiro muda o status (com `cancelado_por`), depois insere o `ESTORNO` integral, se total > 0. Notifica a **outra** parte.
- `POST /pedidos/{id}/comprado` (PROFESSOR): `FEITO` → `COMPRADO`; notifica o aluno.
- `POST /pedidos/{id}/entregue` (PROFESSOR): `COMPRADO` → `ENTREGUE`; notifica o aluno.

Todos devolvem o pedido atualizado. Erros: `409 PEDIDO_JA_CANCELADO` (sem segundo estorno), `409 PEDIDO_NAO_CANCELAVEL` (comprado, entregue ou digital), `409 PEDIDO_STATUS_INVALIDO`, `404`. Bloqueie o pedido na transação.

**Pronto quando:** cancelar duas vezes estorna uma só.

## P08. Backgrounds (US-005, US-063; RF-003)

- `GET /alunos/{alunoId}/backgrounds` (PROFESSOR ou o próprio): `[{produtoId, nome, imagemUrl}]` pela view `vw_backgrounds_do_aluno`.
- `PATCH /me`: aceitar `backgroundProdutoId` (`null` limpa). Não adquirido: `409 BACKGROUND_NAO_ADQUIRIDO`.
- Devolver `backgroundProdutoId` e `backgroundUrl` em `GET /me` e no login; `backgroundUrl` em `GET /perfis/{id}` e nos itens dos dois rankings.
- `GET /produtos` com token de aluno traz `jaAdquirido` nos digitais.

## P09. Parâmetros editáveis (US-053)

**Situação:** `VisitaService` fixa no código 8, 10, 3 e 20, e `RankingService` fixa 80, embora existam na tabela `parametro`.

1. Crie um service de parâmetros que lê a tabela e troque **todas** as constantes que duplicam um parâmetro. Procure também em login, sessões, justificativas e ranking.
2. `GET /parametros` (PROFESSOR): `[{chave, valor, descricao}]`.
3. `PUT /parametros/{chave}` (PROFESSOR) `{valor}`: inteiro ≥ 0; percentuais até 100; contagens (tentativas, sessões, visitas, rejeições) ≥ 1. Só chaves existentes (`404`). Devolve o parâmetro.

Use os nomes de chave do banco (ex.: `LIMITE_EXTRAS_TOP3_TRIMESTRE`). A mudança vale daqui em diante; resultados arquivados e lançamentos antigos não mudam.

**Pronto quando:** alterar o valor do visitante muda o próximo crédito.

## P10. Edição de critérios (US-053)

- `PUT /criterios/{id}` (PROFESSOR) `{dracmas, ativo?}`: `dracmas` ≥ 1 (há `CHECK`). Devolve o critério.
- `GET /criterios?incluirInativos=true` só para o professor. O padrão continua só ativos.
- `PRESENCA` não pode ser desativado (`409 CRITERIO_OBRIGATORIO`).

**Pronto quando:** mudar o valor não altera lançamentos antigos, e a reversão de presença ou critério devolve o valor **originalmente** lançado.

## P11. Posições no perfil do colega (US-046, US-066)

`GET /perfis/{id}` devolve hoje `posicaoDracmas` e `posicaoDesempenho` nulos. Preencha usando o `RankingService` (dracmas no escopo geral; desempenho no trimestre atual). Aluno inativo ou sem trimestre atual: `null`. Aluno desativado: `404` para outros alunos.

## P12. Mensagens de sugestão (US-035, US-067; RF-018)

Rotas do PROFESSOR:
- `GET /mensagens-sugestao?caso&criterioGrupo&ativa&page&size`
- `POST /mensagens-sugestao`
- `PUT /mensagens-sugestao/{id}`
- `POST /mensagens-sugestao/lote` `{mensagens:[...]}` → `{inseridas}`, atômico.

Formato: `{id, texto, caso, criterioGrupo, ativa}`. `caso`: `ABAIXO_MEDIA` (exige grupo) ou `ACIMA_MEDIA` (grupo nulo). Grupos: `PRESENCA`, `BIBLIA`, `PERGUNTAS`, `INTERACAO`, `PONTUALIDADE`, `AULA_MINISTRADA`, `VISITANTES`. Texto de 1 a 300.

A tabela guarda `chave_combinacao` (`ACIMA_MEDIA` ou `ABAIXO_MEDIA:GRUPO`) e não tem `ativa`: crie migration com `ativa boolean not null default true`.

## P13. Desempenho completo (US-034, US-035, US-065; RF-018)

Estenda `GET /alunos/{alunoId}/desempenho?escopo=TRIMESTRE_ATUAL|GERAL` sem remover campos. Acrescente:
- `criterios:[{grupo, pontosAluno, mediaTurma, situacao, distanciaPct}]`, sempre os 7 grupos, pela view `vw_pontos_grupo_trimestre`. Média sobre todos os alunos ativos, contando quem tem zero.
- `situacao`: `ACIMA`, `ABAIXO`, `IGUAL` ou `IGNORADO` (média 0). `distanciaPct` = (média − pontos) ÷ média × 100, só em `ABAIXO`.
- `pontosFortes`, `pontosAMelhorar` (listas de grupos), `acimaDaMediaEmTodos`.
- `sugestao:{caso, criterioGrupo, texto}|null`: mensagem ativa sorteada do grupo com maior distância. Empate: presença, bíblia, perguntas, interação, pontualidade, aula ministrada, visitantes. Acima em todos: caso `ACIMA_MEDIA`. Sem mensagem: `null`.

No escopo `GERAL`, `periodo` é `null`. A elegibilidade continua sendo do trimestre atual. Sem nenhum lançamento na turma, `acimaDaMediaEmTodos=false`.

## P14. Badges: catálogo e concessão manual (US-037; RF-019)

- `GET /badges` (autenticado): `[{id, codigo, nome, descricao, tipo, imagemUrl}]`; `tipo` = `SISTEMA` (`automatico`) ou `PERSONALIZADO`.
- `POST /badges` (PROFESSOR) `{nome ≤60, descricao? ≤255, imagemUrl}`; imagem HTTPS obrigatória.
- `PUT /badges/{id}` (PROFESSOR): no de sistema só muda `imagemUrl`.
- `GET /alunos/{alunoId}/badges` (autenticado, qualquer aluno): `[{id, nome, imagemUrl}]`, sem os removidos.
- `POST /alunos/{alunoId}/badges` `{badgeId}` (PROFESSOR): já ativo `409 BADGE_JA_CONCEDIDO`; removido antes é restaurado.
- `DELETE /alunos/{alunoId}/badges/{badgeId}` (PROFESSOR): preenche `removido_em`; não ativo `404`.
- Incluir `badges` em `GET /perfis/{id}`.

## P15. Badges automáticos em frequência e critérios (US-036, US-067)

Na mesma transação do lançamento:
- `PROFESSOR`: ao lançar `AULA_MINISTRADA`.
- `PRESENCA_UNICA`: quando todos os alunos ativos têm frequência na aula e só um está `P`.
- `ALUNO_ACIMA_DA_MEDIA`: após frequência, critérios ou visita, para quem está estritamente acima da média em todos os grupos com média > 0, no trimestre atual, só com pelo menos `BADGE_ACIMA_MEDIA_AULAS_MIN` aulas com frequência. Reaproveite o cálculo do P13.

Conceda pelo `codigo`, com `ON CONFLICT DO NOTHING`: badge removido **não** volta. Correções posteriores não retiram badge.

## P16. Badges no encerramento (US-036)

Em `POST /periodos/{id}/encerrar`, na mesma transação:
- `CEM_POR_CENTO_PRESENCA`: aluno ativo com `P` em todas as EBDs ativas com frequência do trimestre (sem `F` nem `FJ`, e sem aula em que falte o registro dele).
- `ALUNO_MODELO`: maior número de presenças na EBD (maior que zero); empatados recebem.

Reabrir não retira badges; encerrar de novo não duplica. O endpoint passa de `204` a `200` com `{badgesConcedidos:[{alunoId, nomeUsuario, badges:[nome]}]}` (registre a mudança de contrato).

## P17. Aniversário (US-020; RF-021)

`POST /aniversario/resgatar` (ALUNO), idempotente. Resposta `200`: `{resgatou, dracmas, versiculo:{referencia,texto}|null}`.
- Só no dia e mês do nascimento; 29/02 vale em 28/02 em ano não bissexto.
- Valor `DRACMAS_ANIVERSARIO`, ou `DRACMAS_ANIVERSARIO_TOP3` se está no top 3 do ranking de dracmas geral **antes** do crédito.
- Lançamento `ANIVERSARIO` com `ano_aniversario`; o índice único garante uma vez por ano (violação = `resgatou:false`).
- Versículo aleatório; sem versículos, credita e devolve `null`.
- Notifica o aluno.
- Fora do dia, já resgatado ou trimestre encerrado: `resgatou:false`, `dracmas:0`.

**Pronto quando:** testes usam `Clock` injetável, incluindo 29/02 e duas chamadas simultâneas.

## P18. Estatísticas da turma (US-042; RF-023)

`GET /estatisticas/turma?periodoId` (PROFESSOR; padrão: trimestre atual):
`{frequenciaPorAula:[{aulaId,data,presentes,total}], dracmasPorCriterio:[{grupo,dracmas}], evolucao:[{semana,dracmas}], ausentes:[{alunoId,nomeUsuario}], inativos:[{alunoId,nomeUsuario}]}`

- Frequência só de EBD ativa com registro.
- `dracmasPorCriterio`: 7 grupos, líquido dos lançamentos que contam pontos.
- `evolucao`: por domingo da semana da competência, mesmos lançamentos.
- `ausentes`: `F` na última EBD registrada. `inativos`: regra de inatividade já usada no ranking.
- Só alunos ativos. Sem dados: listas vazias.

A visão completa do aluno pelo professor (US-066) não precisa de rota nova: usa as rotas por `{alunoId}`.

## P19. Upload de imagens (US-054)

**Decisão proposta, confirme antes de enviar:** o serviço de imagens ainda é "A DEFINIR" nos documentos. Este prompt guarda as imagens no segundo banco, o mesmo dos materiais, sem custo. A URL fica pública, protegida só por um UUID difícil de adivinhar, e há fotos de menores.

- Porta `ArmazenamentoImagem` (salvar, ler, excluir) com implementação Postgres.
- Migration em `db/migration-materiais`: tabela nova `imagem` (id, content_type, tamanho, bytes, created_at). Não use a tabela `arquivo`, porque a limpeza de órfãos dos materiais a apagaria.
- `POST /imagens` (PROFESSOR), multipart, campo `arquivo` (o front também envia `file` e `categoria`; ignore-os) → `{url}`.
- `GET /imagens/{id}` público, com `Content-Type`, `nosniff` e cache longo (sobrescreva o `no-store`). Libere no `SecurityFilterChain`.
- Até 5 MB (`413 IMAGEM_GRANDE_DEMAIS`); JPEG, PNG ou WebP conferidos pelos bytes (`415 IMAGEM_INVALIDA`); banco fora: `502 ARMAZENAMENTO_INDISPONIVEL`.
- URL absoluta a partir da variável nova `API_URL_PUBLICA`, com no máximo 255 caracteres. Atualize `render.yaml` e `.env.example`.

## P20. Foto do perfil (US-005, US-054)

- `PUT /me/foto` (autenticado), multipart `arquivo` → `{fotoUrl}`, com as validações do P19. Substitui a anterior.
- `DELETE /me/foto` → `204`.
- Exclua a imagem antiga (do próprio armazenamento) também na moderação `DELETE /alunos/{id}/foto`. Sem transação entre os bancos: grave a nova, atualize o usuário e só então apague a antiga, com compensação em caso de falha.

## P21. Front-end: desligar as simulações (repositório do front)

Para cada funcionalidade **já publicada na API**:
1. Mude as rotas correspondentes para `real` em `src/api/mock/registro.ts`.
2. Remova o código de demonstração das telas (`DemoBadge`, `definirBackgroundDemoUsuario`, `listarNotificacoesLocaisUsuario` e similares).
3. Ajuste: `backgroundProdutoId` no `PATCH /me`; chaves de parâmetros iguais às do banco; códigos de badge `CEM_POR_CENTO_PRESENCA`, `ALUNO_MODELO`, `PROFESSOR`, `PRESENCA_UNICA`, `ALUNO_ACIMA_DA_MEDIA`.
4. Trate os códigos de erro novos em `src/mensagens.ts`.

Rotas ainda não publicadas devem ficar **escondidas** em produção, sem funcionar em modo simulado. Rode testes e build.
