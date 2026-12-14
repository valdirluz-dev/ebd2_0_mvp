# EBD 2.0 — MVP, Parte 1: Back-end

**Versão do documento:** 1.1 | **Data:** 13/12/2026  
**Documento:** Especificação de implementação do **back-end** do MVP (Épicos 1 a 4 e as estórias US-026 e US-027 do Épico 5)  
**Executor:** **somente o Claude Code**  
**Documento irmão:** *MVP, Parte 2: Front-end* (feito no Google AI Studio, consome a API definida na seção 5 deste documento)  
**Autor e Product Owner:** Valdir Zeferino Lourenço da Luz  
**Prazo-alvo:** 24/12/2026

---

## 0. Como o Claude Code deve usar este documento

Este arquivo cobre o back-end: escopo, regras de negócio e o contrato da API (**a fonte de verdade** do front-end). **O SQL do banco NÃO está aqui:** as migrações `V1` a `V18` já estão prontas em `src/main/resources/db/migration/` (copiadas de uma pasta pronta). **Não as leia, não as reescreva e não as edite**; só consulte o arquivo da tabela de que precisar. Ele **resume e recorta** os documentos 03 a 10 do projeto; em caso de conflito, **vale este documento**.

**O front-end não faz parte deste trabalho.** Ele é outro projeto, feito por outra ferramenta, e **chama a API pela internet, de outra origem**. Por isso:

- **O contrato (seção 5) não pode mudar sem aviso.** Se precisar mudar um campo, rota ou código de erro, **registre em `docs/CONTRATO_MUDANCAS.md`** (uma linha por mudança, com data) para que o Autor repasse ao front.
- **Publique cedo.** A cada fatia concluída, faça o deploy: o front só consegue testar contra uma API **pública** (a Render), nunca contra `localhost`.

**Regras de trabalho (siga sempre):**

1. **Siga a ordem da seção 7** (fatias verticais). Termine uma fatia (banco, API, funcionando e publicada) antes de começar a próxima.
2. **Não invente regra de negócio.** Se este documento não cobrir um caso, escolha o comportamento mais simples e seguro, registre-o em `docs/DECISOES.md` (uma linha) e siga em frente.
3. **O banco é a última defesa.** As migrações já trazem gatilhos, restrições e views. **Não os reescreva** nem os duplique no código: a aplicação valida antes (mensagem amigável) e traduz o erro do banco se ele disparar (seção 4.3).
4. **Migrações Flyway `V1` a `V18` já existem** em `src/main/resources/db/migration/`. Nunca edite uma migração já aplicada; correções viram `V19`, `V20`…
5. **Nada de segredo no repositório.** Senhas e chaves entram por variáveis de ambiente (seção 6). Nunca registre em log senha, token, corpo de requisição nem o **nome cadastrado** do aluno (só o `nomeUsuario` e o `X-Request-Id`).
6. **Toda transação de escrita começa com** `SET LOCAL ebd.ator_id = '<uuid do usuário logado>'` (auditoria por gatilho; seção 4.2).
7. **Idioma:** domínio em português (como nas tabelas e rotas); termos de framework em inglês. Mensagens de erro em português do Brasil.
8. **Qualidade mínima:** `./mvnw verify` passa; sem `TODO` sem motivo. Testes: seção 7.3 (poucos e focados).
9. Ao fim de cada fatia, faça um commit pequeno com mensagem em português no imperativo (ex.: `Adiciona cadastro de alunos`).

---

## 1. Escopo do MVP

### 1.1 O que entra

| Épico | Estórias (04) | Observação para o MVP |
| :-- | :-- | :-- |
| 1. Acesso e Contas | US-001, 002, 003, 004, 005, 006, 007, 061 | US-005 sem **background** (depende da loja) e com **foto por URL** (1.3). US-007: convidado vê rankings, loja e calendário (materiais ficam fora). As telas são do documento do front. |
| 2. Calendário, Períodos e Frequência | US-008, 009, 010, 011, 012, 060, 062 | Completo, com as simplificações da seção 1.3. |
| 3. Dracmas e Pontos | US-013 a 020 | Completo. US-020 (aniversário) é a última da fila. |
| 4. Rankings e Premiação | US-021 a 025, 064 | US-024 mostra só frequência e elegibilidade (sem gráficos). |
| 5. Loja e Pedidos | **US-026 e US-027 apenas** | Catálogo e cadastro de produtos; **sem compra** (1.2). |
| Transversais (partes mínimas) | US-044, 045, 046, 047, 069; US-038 só a **gravação** | Autorização por perfil, auditoria por gatilho, só `nomeUsuario` nas telas públicas, mobile-first, `GET /health`. |

### 1.2 O que NÃO entra (não implementar, não criar tela, não criar endpoint)

- **Épico 5 a partir da US-028:** acesso semanal à loja, compra, pedidos, cancelamento, entrega, backgrounds como produto (US-028 a 033, 063, 068). As tabelas `pedido` e `item_pedido` **existem** nas migrações (o Apêndice A não é recortado) e ficam vazias. **Não crie endpoints de compra nem de pedido.**
- **Épico 6:** gráficos de desempenho (teia, barras), pontos fortes e sugestões, badges, mensagens avulsas, materiais, estatísticas da turma, visão "aluno como o aluno vê" completa (US-034 a 043 e 066, 067). A caixa de entrada tem só os 4 endpoints opcionais da seção 5.4.
- **Épico 7, exceto os transversais da tabela acima:** rate limit, ArchUnit, Sonar, E2E, backup agendado, migração de hospedagem, upload de imagem (US-049 a 055, 070). **Não sirva o front-end** (nada de SPA em `static/`).
- **Épico 8** (Won't have).
- **Parâmetros editáveis** (`PUT /parametros`, `PUT /criterios`): os valores vêm da carga inicial; só leitura.

### 1.3 Simplificações adotadas só no MVP (**[PROPOSTA]**; registrar em `docs/DECISOES.md`)

| # | Simplificação | Motivo |
| :-- | :-- | :-- |
| S1 | **Imagens por URL colada.** Foto do aluno (`usuario.foto_caminho`) e imagem do produto (`produto.imagem_url`) são **campos de texto com uma URL `https://`** que o usuário informa. Não há upload nem o endpoint `POST /imagens` / `PUT /me/foto`. A porta `ArmazenamentoImagem` fica para depois. | O serviço de armazenamento ainda é **A DEFINIR** (05, ADR-003). |
| S2 | **Encerrar trimestre** só marca `encerrado_em` e grava o `resultado_trimestral`; **não** muda a data de fim nem concede badges. | Reduz casos de borda (03 RF-029 prevê o ajuste de datas). |
| S3 | **Realocar aula** para data fora do trimestre dela é recusado (`REALOCACAO_ENTRE_TRIMESTRES`); não se estende trimestre automaticamente. | Idem. |
| S4 | **Notificações:** o back-end **grava** as notificações dos eventos (RF-020) na mesma transação. A caixa de entrada (4 endpoints) é a fatia opcional B9. | Mantém o histórico sem custo de interface. |
| S5 | **Tema:** sem endpoint de alternar tema (a coluna `usuario.tema` existe e fica no padrão). | US-043 está fora. |
| S6 | **Ranking:** posição por `RANK()` (empates ocupam a mesma posição e o próximo pula). | O 03 não define denso ou com salto. |
| S7 | **Aluno sem EBD com frequência no semestre é ativo** (não vira "??") e, no trimestre, tem frequência "n/d" e é **inelegível** (03 RF-011, RF-012). | Está no 03; repetido por ser fácil errar. |
| S8 | **"3 últimas aulas" da elegibilidade:** as 3 últimas **EBDs ativas do trimestre com data ≤ hoje (Recife) e com ao menos uma frequência registrada**. O aluno sem linha de frequência numa delas **não** conta como falta. | O 03 não detalha. |

---

## 2. Stack e estrutura do repositório

| Camada | Escolha |
| :-- | :-- |
| Back-end | **Java 21**, **Spring Boot** (linha estável atual; fixar a versão exata no `pom.xml`), Maven com wrapper, Spring Web, Spring Security, Spring Data JPA (Hibernate) com **consultas nativas** para rankings e views, Bean Validation, Flyway, springdoc-openapi, `spring-security-oauth2-jose` (Nimbus) para o JWT, BCrypt |
| Banco | **PostgreSQL 16+** (Neon em produção; contêiner `postgres:16` local) |
| Entrega | **Uma imagem Docker só com a API**; Render (free) + Neon (free). O front-end é **hospedado à parte, em outra origem**: a API precisa de **CORS** (5.6) e **não** serve arquivos estáticos |
| Fuso | JVM em UTC; "hoje" e semana em **America/Recife** (use `Clock` injetável e `fn_hoje()` no SQL) |

**Estrutura de pastas:**

```
ebd2-api/
├─ pom.xml
├─ src/main/
│  ├─ java/br/com/ebd2/<modulo>/{controller,service,repository,domain,dto}
│  └─ resources/{application.yml, application-local.yml, db/migration/V1..V18}
├─ docs/{DECISOES.md, CONTRATO_MUDANCAS.md}
├─ Dockerfile  docker-compose.yml  .env.example  render.yaml
```

**Módulos** (um pacote por módulo; Controller só chama Service do **mesmo** módulo; um módulo usa dados de outro **chamando o Service dele**, nunca o Repository dele; sem ciclos):

| Módulo | Responsabilidade no MVP | Tabelas |
| :-- | :-- | :-- |
| `usuario` | alunos, perfil, desativar, foto (URL), senha temporária | `usuario` |
| `acesso` | login, bloqueio, sessões, refresh rotativo, troca de senha, filtros de segurança | `sessao`, `refresh_token` |
| `calendario` | trimestres, aulas, eventos, encerrar e reabrir | `periodo`, `aula`, `evento_calendario`, `resultado_trimestral` |
| `registro` | frequência, critérios lançados, justificativas | `frequencia`, `justificativa_falta` |
| `visita` | visitantes, visitas, decisão na 3ª visita | `visitante`, `visitante_trimestre`, `visita` |
| `dracma` | razão, saldo, extrato, extras, desafios, saldo inicial, ajustes, remoções, aniversário | `lancamento_dracma`, `criterio`, `parametro`, `versiculo` |
| `ranking` | **somente leitura**: rankings, desempenho reduzido, elegibilidade, premiação | views `vw_*`, `resultado_trimestral` |
| `loja` | só produtos (cadastro e catálogo) | `produto` |
| `notificacao` | gravação (e a caixa opcional) | `notificacao` |
| `auditoria` | só consulta | `log_auditoria` |
| `comum` | erros, `Clock`, filtros, CORS, `GET /health`, contexto do ator | — |

**Camadas:** `Controller` (valida o DTO, chama **um** método de Service, devolve DTO e status) → `Service` (**todas** as regras; abre a transação com `@Transactional`; grava notificação na mesma transação) → `Repository`. **Entidade JPA nunca sai pela API**; use `record` para DTOs e mapeie à mão (sem MapStruct no MVP).

---

## 3. Regras de negócio (resumo executável)

Valores entre parênteses vêm da tabela `parametro` ou `criterio` (carga inicial, Apêndice A); **leia-os do banco**, não os deixe fixos no código.

### 3.1 Acesso e contas (RF-001, RF-002, RF-028)

- **Perfis:** `PROFESSOR` (um só) e `ALUNO`. Convidado = requisição sem token.
- **Cadastro (professor):** `nomeUsuario` (`^[A-Za-z0-9._-]{3,30}$`, único **sem distinção de maiúsculas**), `nome` (até 100), `dataNascimento` (passado), `senhaTemporaria` (8 a 72). Cria com `deve_trocar_senha = true`. Registra em log (gatilho).
- **Login:** BCrypt (custo 10). Falha de usuário **ou** senha: mesma resposta (`401 CREDENCIAIS_INVALIDAS`) e tempo parecido (compare com um hash fictício se o usuário não existe). **5 falhas seguidas** (`LOGIN_TENTATIVAS_MAX`) bloqueiam por **30 min** (`LOGIN_BLOQUEIO_MINUTOS`); durante o bloqueio, até a senha certa recebe `423 CONTA_BLOQUEADA` com `minutosRestantes`. O contador zera no sucesso. Aluno **desativado** não entra (mesma resposta genérica).
- **Troca de senha obrigatória:** com `deve_trocar_senha`, o token leva `pwd=true` e só `POST /auth/trocar-senha`, `POST /auth/logout`, `POST /auth/logout-todas` e `GET /me` funcionam; o resto responde `403 TROCA_SENHA_OBRIGATORIA`. Nova senha: 8 a 72 e **diferente da atual**. Ao trocar, as **outras** sessões são encerradas (`TROCA_SENHA`).
- **Senha temporária definida pelo professor** (`POST /alunos/{id}/senha-temporaria`): invalida a senha anterior, **zera o bloqueio** e as tentativas, **encerra todas as sessões** do aluno (`SENHA_TEMPORARIA`) e liga `deve_trocar_senha`.
- **Desativar aluno** (`PATCH /alunos/{id}/ativo`): encerra as sessões (`DESATIVACAO`); some de rankings, lançamento de aula e médias; **todo o histórico fica**. **Não existe exclusão de aluno.** O professor não pode desativar a si mesmo.
- **Sessões e tokens:**
  - `accessToken` JWT HS256, **15 min**, claims `sub`, `perfil`, `sid`, `pwd`, `iat`, `exp`; chave em variável de ambiente (`JWT_SECRET`, 32+ caracteres).
  - `refreshToken` opaco (256 bits aleatórios), **30 dias**, **devolvido no corpo** do login e do refresh (o front é de **outra origem** e cookies entre sites são bloqueados por vários navegadores; **não use cookie**). A SPA o guarda em `sessionStorage` e o envia em `POST /auth/refresh`. No banco só o **SHA-256 hexadecimal** (`refresh_token.token_hash`).
  - **Rotação:** cada `refresh` marca o token como usado (`usado_em`), emite outro e estende `sessao.expira_em`. Token já usado que reaparece **depois de 10 s** encerra **todas** as sessões (`REUSO_TOKEN`) e responde `401 TOKEN_REUTILIZADO`; dentro dos 10 s responde `401 TOKEN_JA_USADO` sem revogar.
  - **Limite** de 5 sessões ativas (`SESSOES_ATIVAS_MAX`): o login seguinte encerra a mais antiga (`LIMITE_SESSOES`).
  - **Revogação imediata:** mantenha **em memória** os `sid` revogados nos últimos 15 min (carregados do banco na partida); o filtro JWT recusa esses `sid` com `401 SESSAO_REVOGADA`.
  - Logout (`LOGOUT`), logout de todas (`LOGOUT_TODAS`), professor revoga as de um aluno (`REVOGADA_PROFESSOR`).
- **Primeiro professor:** na partida, se não houver usuário `PROFESSOR`, criar um com `PROFESSOR_USERNAME`, `PROFESSOR_NOME` e `PROFESSOR_SENHA_TEMPORARIA` (`deve_trocar_senha = true`; `data_nascimento` nula). **Nenhuma senha vai para o repositório.** Depois do primeiro acesso, remova `PROFESSOR_SENHA_TEMPORARIA` do ambiente.
- **Perfil do aluno (US-005):** edita `bio` (até 300; o banco aceita 500), `fotoUrl` (S1) e `nomeUsuario` (único; a troca fica em log). Professor edita nome, nascimento e bio de qualquer aluno e **remove a foto** (volta à imagem padrão).
- **Privacidade (US-046):** rankings, perfis de colegas e telas públicas mostram **só** `nomeUsuario`, foto, bio. O `nome` cadastrado e a `dataNascimento` só aparecem ao próprio aluno e ao professor.

### 3.2 Períodos e calendário (RF-004, RF-027, RF-029)

- **Trimestres** (`periodo`, `tipo = 'TRIMESTRE'`) são **contíguos**: o início de um é o dia seguinte ao fim do anterior. **Semestre é derivado** (`vw_semestre`), não se cadastra. A carga inicial já traz 8 trimestres (4º/2026 a 4º/2027) e as aulas padrão; o professor pode criar outros e mudar datas.
- **Criar** (`POST /periodos`): `rotulo` (até 30, único), `dataInicio`, `dataFim` (> início); o início precisa ser o **dia seguinte ao fim do último trimestre** (senão `409 PERIODO_NAO_CONTIGUO`). Ao salvar, chame `fn_gera_aulas_padrao(inicio, fim)` (EBD aos domingos, doutrina às terças, sem duplicar).
- **Alterar datas** (`PUT /periodos/{id}`): ao mudar o fim, o **início do seguinte** passa a ser o dia seguinte (e, ao mudar o início, o fim do anterior passa a ser o dia anterior), **tudo na mesma transação** (as verificações do banco são adiadas para o `COMMIT`). Gere as aulas padrão para o novo trecho. Se isso tirar de um trimestre dias com aulas que têm lançamentos: `409 PERIODO_VIZINHO_COM_LANCAMENTOS`. Aulas com registros nunca são removidas.
- **Encerrar** (`POST /periodos/{id}/encerrar`, a qualquer momento, S2): em uma transação, calcule o resultado de **todos os alunos ativos** (pontos, presenças, `percentual_frequencia` ou nulo, posição, `elegivel`, `premiado`), grave em `resultado_trimestral` e preencha `encerrado_em`. **Reabrir** (`/reabrir`): apaga as linhas de `resultado_trimestral` do trimestre e zera `encerrado_em`, na mesma transação. Trimestre encerrado **não recebe lançamento** (o banco recusa; traduza para `409 PERIODO_ENCERRADO`).
- **Aulas:** `tipo` `EBD` ou `DOUTRINA`; única por (`tipo`, `data`) (`409 AULA_DUPLICADA`); data precisa estar em um trimestre cadastrado (`409 SEM_PERIODO_PARA_DATA`). Três modos de criar: clique no dia (`POST /aulas`), geração em lote de um intervalo (`POST /aulas/gerar`) e automática ao cadastrar o trimestre.
  - **Cancelar** (`/cancelar`): pede confirmação na tela; **mantém o histórico**; a aula cancelada não conta nas "3 últimas" nem recebe frequência, visitas ou lançamentos.
  - **Realocar** (`/realocar`, `novaData`): **aula que já passou não muda de data** (o banco recusa: `409 AULA_PASSADA`); a nova data precisa cair no **mesmo trimestre** (S3); `data_original` fica guardada.
  - **Remover** (`DELETE`): só aula **sem** frequência, visita nem lançamento (`409 AULA_COM_REGISTROS`).
  - **Última do trimestre** (`PATCH /aulas/{id}/ultima-do-trimestre`): só EBD (`409 AULA_NAO_EBD`); é um lembrete: ao salvar a frequência dessa aula, a tela **pergunta** se o professor quer encerrar o trimestre (nunca encerra sozinha).
- **Eventos** (`evento_calendario`): `titulo` (até 100), `data`, `descricao` (até 500, opcional), `cor` (`#RRGGBB`, opcional), `categoria` (até 40, opcional). **Não afetam** frequência, dracmas nem elegibilidade. Convidado e aluno veem o calendário **somente leitura**.

### 3.3 Frequência e critérios (RF-005, RF-006)

- **Frequência** por aula e aluno: `P`, `F` ou `FJ`. Só alunos **ativos**; aula **ativa**. Salvar é um **lote** (`PUT /aulas/{id}/frequencias`), atômico.
- **Efeito nas dracmas (tudo no razão `lancamento_dracma`, que é imutável):**
  - **Aluno passa a `P`** (era sem registro, `F` ou `FJ`): se **não existe** lançamento `CRITERIO` de `PRESENCA` desse aluno nessa aula, insira um (`origem='CRITERIO'`, `criterio_id` = o de código `PRESENCA`, `valor` = `criterio.dracmas`, `conta_pontos=true`, `aula_id`, `trimestre_id` = o trimestre da data da aula). Se **já existe** (foi revertido antes), insira um `AJUSTE` **positivo** de mesmo `criterio_id` e `aula_id` com `conta_pontos=true` e motivo automático ("Presença restabelecida"). Critérios de participação revertidos **não voltam sozinhos**: o professor os devolve por ajuste a crédito ou relançando (o índice único impede relançar o mesmo critério; use ajuste).
  - **Aluno sai de `P` para `F` ou `FJ`:** calcule, **por critério**, o líquido já lançado a esse aluno nessa aula (soma de `valor` dos lançamentos com `aula_id` e `criterio_id` daquele critério: `CRITERIO` e `AJUSTE`). Para cada critério com líquido > 0, insira um `AJUSTE` **negativo** de igual valor, com o mesmo `criterio_id` e `aula_id`, `conta_pontos=true` e motivo automático ("Presença alterada para F"). Isso reverte dracmas **e** pontos.
  - **Saldo insuficiente:** o `CHECK (saldo_dracmas >= 0)` recusa o ajuste se o aluno já gastou (no MVP não há compras, mas pode haver remoção): responda `409 SALDO_INSUFICIENTE` e **nada é gravado**. O item pode vir com `semAjusteDeDracmas: true`: grave só a frequência, sem o `AJUSTE` (o professor retira o que puder depois por `/remocoes`).
  - **`F`→`FJ` ou `FJ`→`F`:** só muda a situação.
- **Alterar frequência já gravada** fica em log (gatilho); o histórico não é apagado.
- **Critérios de participação** (`POST /aulas/{id}/criterios`, lote atômico): para cada `{alunoId, criterio}` insira `CRITERIO` com o valor vigente do critério. Regras: aluno **com `P`** na aula (`409 ALUNO_NAO_PRESENTE`); critério ativo e **diferente de `PRESENCA`** (a presença tem fluxo próprio); **o mesmo critério não duplica** (`409 CRITERIO_DUPLICADO`; o índice único `uq_lancamento_criterio_aula` garante); **só uma pontualidade** por aluno e aula (`PONTUALIDADE_CULTO` ou `PONTUALIDADE_AULA`). Critérios da carga inicial: `PRESENCA` 1, `PONTUALIDADE_CULTO` 2, `PONTUALIDADE_AULA` 1, `BIBLIA` 4, `PERGUNTAS` 3, `INTERACAO` 3, `AULA_MINISTRADA` 6.
- **"Repetir critérios da aula anterior"** (`GET /aulas/{id}/criterios/anterior`): acha a aula **anterior do mesmo tipo**, ativa e com critérios lançados, e devolve os critérios de participação por aluno **sem gravar**; a tela copia só para quem está `P` hoje, e o professor confirma em "Salvar critérios".
- **Cada critério dá pontos e dracmas de igual valor; dracmas nunca geram pontos.** Extras, desafios, aniversário, saldo inicial, ajustes manuais e remoções **não** mexem nos pontos.

### 3.4 Visitantes (RF-007)

- `POST /visitas` com `aulaId`, `alunoId` (quem trouxe nesta visita) e **ou** `visitanteId` **ou** `novoVisitante{nome, convertido}`. Visitante só tem **nome** (dado pessoal). Passos, em uma transação:
  1. A aula precisa ser ativa; o trimestre é o da data da aula.
  2. Crie o `visitante` se for novo.
  3. Se **não existe** `visitante_trimestre` (visitante, trimestre), crie com `trazido_por_aluno_id` = `alunoId`, `convertido_no_credito` = `visitante.convertido` agora, e **credite** ao aluno: `origem='VISITANTE'`, `visitante_trimestre_id`, `valor` = `DRACMAS_VISITANTE_CONVERTIDO` (8) ou `DRACMAS_VISITANTE_NAO_CONVERTIDO` (10), `conta_pontos=true`, `trimestre_id`. **Se já existe**, não credita (`creditouDracmas=false`) e a tela avisa; o crédito sempre vai a quem o trouxe **na primeira vez do trimestre**.
  4. Insira a `visita` (único por visitante e aula: `409 VISITA_DUPLICADA`).
  5. Conte as visitas do visitante no trimestre; ao chegar a `VISITAS_PARA_DECISAO` (3) com `decisao` nula, marque `decisao='PENDENTE'` e **notifique o professor** (tipo `VISITANTE`).
- **Decisão** (`/visitantes/decisoes/{decisaoId}` onde `decisaoId` = `visitante_trimestre.id`): **aprovar** recebe o corpo de cadastro de aluno (seção 5.5), cria a conta, liga `visitante.aluno_id` e marca `decisao='APROVADO'`, `decidida_em=now()`; **manter** marca `MANTIDO`, `decidida_em=now()` sem criar conta.
- **Alterar `convertido`** (`PATCH /visitantes/{id}`) é livre e **não altera** dracmas já creditadas.

### 3.5 Dracmas (RF-008 a RF-010, RF-021)

- **Saldo** = `usuario.saldo_dracmas`, cache **mantido só por gatilho** (nunca atualize a coluna pela aplicação) e **nunca negativo**. Extrato = linhas de `lancamento_dracma`, imutáveis (correção entra como novo lançamento).
- **Trimestre do lançamento:** sem `aula_id`, é o trimestre que contém **hoje (Recife)**; sem trimestre: `409 SEM_PERIODO_PARA_DATA`.
- **Extras e desafios** (`POST /alunos/{id}/dracmas`, `tipo` `EXTRA` ou `DESAFIO`, `valor` ≥ 1, `motivo` obrigatório até 200): `EXTRA` para quem está no **top 3 do ranking de dracmas GERAL** (posição ≤ 3, empates incluídos) tem teto de `LIMITE_EXTRAS_TOP3_TRIMESTRE` (20) por trimestre (some `vw_extras_trimestre`); se `valor` passa do que resta, **recuse tudo** com `409 LIMITE_EXTRAS_EXCEDIDO` e `detalhes {limite, concedidos, extrasRestantes}`. Demais alunos: sem limite. **`DESAFIO` nunca tem teto.** Notifique o aluno (tipo `DRACMAS`).
- **Saldo inicial** (`POST /alunos/{id}/saldo-inicial`, `valor` ≥ 1): `origem='SALDO_INICIAL'`; pontos não mudam. Se o aluno **já tem** saldo inicial, exige `confirmar: true`, senão `409 SALDO_INICIAL_JA_LANCADO`.
- **Ajuste a crédito** (`/ajustes`, `valor` ≥ 1, `motivo`): `AJUSTE` positivo, `conta_pontos=false`. **Remoção** (`/remocoes`, `valor` ≥ 1, `motivo`): `AJUSTE` negativo, `conta_pontos=false`, **limitada ao saldo atual**: se `valor` > saldo, `409 SALDO_INSUFICIENTE` (a mensagem informa o saldo).
- **Aniversário** (`POST /aniversario/resgatar`, aluno; a SPA chama no primeiro acesso do dia): se hoje (Recife) é o dia/mês do `data_nascimento` (29/02 em ano não bissexto vale em 28/02) e **não há** lançamento `ANIVERSARIO` deste ano (`ano_aniversario`; o índice único garante), credite `DRACMAS_ANIVERSARIO` (20), ou `DRACMAS_ANIVERSARIO_TOP3` (10) se o aluno está no top 3 do ranking de dracmas **GERAL**; sorteie um versículo (`versiculo`); banco vazio: credite e devolva `versiculo: null`. Fora do aniversário ou já resgatado: `200` com `resgatou: false`.
- **Versículos** (`POST /versiculos/lote`, professor, atômico): `referencia` (1 a 60, única; repetida é ignorada) e `texto` (1 a 600).

### 3.6 Rankings, frequência e premiação (RF-011, RF-012, RF-026)

- **Ranking de dracmas** — `escopo=GERAL` (padrão): ordena por `saldo_dracmas`; `TRIMESTRE_ATUAL`: `vw_dracmas_trimestre` do trimestre que contém hoje. **Desempate:** mais **presenças** (`P` em EBD, `FJ` não é presença; no `GERAL`, todas as EBDs ativas; no trimestre, as do trimestre); persistindo, **mesma posição**, em ordem alfabética do `nomeUsuario` (S6). **Top 3** destacados. **Inativo:** aluno com **menos de 40%** (`PRESENCA_MINIMA_ATIVO_PCT`) de presença na EBD no **semestre** atual (`vw_frequencia_semestre`; **sem frequência registrada = ativo**, S7) aparece **em cinza e com "?? dracmas"**: `valor: null`, `inativo: true`, `posicao: null`. Aluno desativado **não aparece**.
- **Ranking de desempenho** (pontos) — `escopo=TRIMESTRE_ATUAL` (padrão): `vw_pontos_trimestre` do trimestre de hoje; `GERAL`: soma de todos os trimestres. Alunos ativos sem pontos aparecem com 0. Mesmo desempate (presenças do escopo). **Compras e extras nunca mudam a posição** (os pontos vêm só do critério).
- **Convidado** vê os dois rankings (só `nomeUsuario`, foto) e os mesmos filtros.
- **Frequência do trimestre** (`vw_frequencia_trimestre`): **só EBD**, aulas ativas com frequência registrada; `FJ` **não** é presença e **fica** no total; aula cancelada sai do total; sem registro = **"n/d"**.
- **Elegibilidade ao prêmio:** frequência ≥ `FREQUENCIA_MINIMA_PREMIO_PCT` (80) **e** nenhuma **falta sem justificativa (`F`)** nas 3 últimas EBDs (S8). `FJ` não é falta sem justificativa. Frequência "n/d" ⇒ inelegível.
- **Premiação** (`GET /periodos/{id}/resultado`): percorra o ranking de pontos do trimestre **em ordem**; os **3 primeiros elegíveis** são os premiados (o inelegível passa a vez ao próximo). Trimestre aberto: calcule ao vivo; encerrado: leia `resultado_trimestral`. Cada linha traz posição, pontos, `presencas`, `percentualFrequencia` (ou `null`), `elegivel`, motivo da inelegibilidade (`FREQUENCIA_BAIXA`, `FALTA_NAS_3_ULTIMAS`, `SEM_FREQUENCIA`) e `premiado`.
- **Aluno** vê sua frequência, as 3 últimas aulas e se está elegível (US-024), no `GET /alunos/{id}/desempenho`.

### 3.7 Justificativas (RF-013)

- O aluno justifica **só falta `F` dele** (de outro aluno ou inexistente: `404`), texto 1 a 5.000. Só **uma pendente** por falta. Depois de uma **rejeição** pode reenviar, até **3 rejeições** (`JUSTIFICATIVA_REJEICOES_MAX`); na 3ª, `409 JUSTIFICATIVA_LIMITE_REJEICOES` e a falta fica `F`.
- **Aceitar** (professor), em uma transação: `justificativa.status='ACEITA'` e **depois** `frequencia.situacao='FJ'` (não gera dracmas); notifique o aluno (tipo `JUSTIFICATIVA`). **Rejeitar:** `status='REJEITADA'`, a falta continua `F`; notifique. Decisão repetida: `409 JUSTIFICATIVA_JA_DECIDIDA`, devolvendo a decisão registrada.

### 3.8 Produtos (RF-015, só cadastro e catálogo)

- `produto`: `nome` (até 100), `descricao` (até 500, opcional), `tipo` `FISICO` ou `DIGITAL` (**não muda depois de criado**), `preco` (inteiro; **nulo = "em breve"**; **0 = gratuito**; negativo é recusado), `imagem_url` (`https://`, até 500; **obrigatória no digital**, que é o background; opcional no físico), `ativo`.
- **Catálogo:** convidado e aluno veem só `ativo`; filtro por `tipo`. O professor, com `incluirInativos=true`, vê todos. Saldo do aluno no topo (`GET /alunos/me/saldo`). Produto "em breve" mostra o selo "Em breve"; gratuito mostra "Gratuito". **Nenhum botão de compra no MVP.**
- Não há exclusão: o professor **desativa** (`PUT` com `ativo=false`).

### 3.9 Auditoria (RNF-004)

- **Feita pelo banco** (`fn_audita`, 14 tabelas): grava ator, ação, entidade, colunas alteradas, **sem `senha_hash`**. A aplicação só precisa do `SET LOCAL ebd.ator_id` (seção 4.2). O log é imutável. `GET /auditoria` (professor) apenas lista.

---

## 4. Banco de dados: como a aplicação conversa com ele

### 4.1 Migrações

- `backend/src/main/resources/db/migration/V1__...sql` a `V18__...sql`, **exatamente** como no **Apêndice A** (um arquivo por versão, com o nome indicado). `spring.flyway.enabled=true`; o Flyway roda na partida. Em `local`, o `docker-compose` sobe o PostgreSQL 16.
- JPA: `spring.jpa.hibernate.ddl-auto=validate` (o Flyway manda no esquema). **Não** gere esquema pelo Hibernate.
- A carga inicial (V18) gera as aulas de **04/10/2026 a 01/01/2028**. Se quiser outra data de início, ajuste a chamada final de `fn_gera_aulas_padrao` **antes** de aplicar o V18 pela primeira vez.

### 4.2 Contexto do autor da transação (auditoria)

Toda transação de **escrita** precisa, como **primeiro comando**, de `SELECT set_config('ebd.ator_id', '<uuid>', true)` (o `true` torna local à transação). Sem isso, o log grava autor nulo. Implemente **uma vez**, num aspecto sobre os métodos de Service anotados com `@Transactional` (não somente leitura):

```java
@Aspect @Component
class AtorTransacaoAspect {
  private final JdbcTemplate jdbc;
  // ordem menor que a do @Transactional não serve: use @Order(Ordered.LOWEST_PRECEDENCE) para rodar DENTRO da transação
  @Before("@annotation(org.springframework.transaction.annotation.Transactional) && within(br.com.ebd2..service..*)")
  void definirAtor() {
    var ator = UsuarioLogado.idOuNulo();          // lê do SecurityContext
    jdbc.queryForObject("select set_config('ebd.ator_id', ?, true)", String.class, ator == null ? "" : ator.toString());
  }
}
```

Em operações sem usuário logado (partida: criar o primeiro professor), deixe vazio (autor nulo = sistema). Para `login`, `refresh` e bloqueio, o ator é o próprio usuário.

### 4.3 Tradução de erros do banco

O `GlobalExceptionHandler` captura `DataIntegrityViolationException` e `PSQLException` e converte (a aplicação **já valida antes**; isto é a rede de segurança). Use o **nome da constraint** (`getServerErrorMessage().getConstraint()`) ou o texto da mensagem:

| Origem no banco | `codigo` | HTTP |
| :-- | :-- | :-- |
| `ck_usuario_saldo` (saldo negativo) | `SALDO_INSUFICIENTE` | 409 |
| `uq_usuario_nome_usuario_ci` | `NOME_USUARIO_EM_USO` | 409 |
| `uq_aula_tipo_data` | `AULA_DUPLICADA` | 409 |
| `uq_lancamento_criterio_aula` | `CRITERIO_DUPLICADO` | 409 |
| `uq_visita_visitante_aula` | `VISITA_DUPLICADA` | 409 |
| `uq_lancamento_aniversario` | resgate já feito (responda `200`, `resgatou:false`) | 200 |
| `ex_periodo_sem_sobreposicao` | `PERIODO_SOBREPOSTO` | 409 |
| SQLSTATE `23514` com "não contíguos" | `PERIODO_NAO_CONTIGUO` | 409 |
| SQLSTATE `23514` com "registros de outro trimestre" | `PERIODO_VIZINHO_COM_LANCAMENTOS` (ao mudar período) ou `REALOCACAO_ENTRE_TRIMESTRES` (ao realocar aula) | 409 |
| `P0001` "encerrado" | `PERIODO_ENCERRADO` | 409 |
| `P0001` "já passou" | `AULA_PASSADA` | 409 |
| `P0001` "Aula cancelada" | `AULA_CANCELADA` | 409 |
| `P0001` "Critério só para aluno presente" | `ALUNO_NAO_PRESENTE` | 409 |
| `P0001` "Limite de rejeições" | `JUSTIFICATIVA_LIMITE_REJEICOES` | 409 |
| `P0001` "já decidida" | `JUSTIFICATIVA_JA_DECIDIDA` | 409 |
| qualquer outra `P0001` ou `23xxx` | `ERRO_INTERNO` (log do `SQLSTATE` e do `X-Request-Id`, sem corpo nem nome) | 500 |

Em transações do JPA, o erro do banco **aborta a transação**: capture-o **fora** do método transacional (no handler global) e deixe a transação inteira desfazer.

### 4.4 Consultas de leitura

Use **consultas nativas** (`@Query(nativeQuery = true)` ou `JdbcTemplate`) para rankings, frequência, elegibilidade e extrato, apoiadas nas views do Apêndice A: `vw_pontos_trimestre`, `vw_dracmas_trimestre`, `vw_extras_trimestre`, `vw_frequencia_trimestre`, `vw_frequencia_semestre`, `vw_semestre`. Para ranking com `RANK()` e desempate, monte a consulta uma vez no módulo `ranking` e reaproveite.

---

## 5. API REST (`/api/v1`)

### 5.1 Convenções

- **Base** `/api/v1`. O front-end é **outra origem** (CORS, seção 5.6). JSON UTF-8, `camelCase`, enumerados em MAIÚSCULAS (os valores dos `CHECK`). Datas de calendário `AAAA-MM-DD`; instantes ISO-8601 com fuso. Dracmas, preços, pontos: **inteiros**.
- **IDs** são `uuid`. Onde a rota tem `{alunoId}`, o literal **`me`** vale para o aluno do token; o aluno só acessa o **próprio**; o professor acessa qualquer um. Recurso de outro aluno responde `404` (não revela existência) quando indicado.
- **Paginação** (`page` base 0, `size` padrão 20, máx. 100) nas listas que crescem: alunos, extrato, justificativas, auditoria, visitantes. Envelope: `{content, page, size, totalElements, totalPages, last}`. Coleções pequenas (rankings, calendário do mês, períodos, critérios, produtos) voltam como lista completa.
- Todas as respostas têm `Cache-Control: no-store` e o cabeçalho `X-Request-Id` (gere se não vier; ponha no MDC dos logs).
- **Autorização:** `Público` (sem token), `Autenticado` (ALUNO ou PROFESSOR), `PROFESSOR`, `ALUNO`, `PROFESSOR ou próprio aluno`. Sem token em rota restrita: `401`; perfil errado: `403 SEM_PERMISSAO`. Use `@PreAuthorize`; **a autorização é sempre do back-end** (a tela só esconde botões).
- **Partida a frio:** a primeira chamada na Render pode levar mais de 1 min; o cliente usa timeout de **90 s** na primeira.

### 5.2 Formato de erro (único)

```json
{
  "timestamp": "2026-12-14T14:20:00Z",
  "status": 409,
  "error": "CONFLICT",
  "codigo": "LIMITE_EXTRAS_EXCEDIDO",
  "message": "O aluno está no top 3 e só pode receber mais 5 dracmas extras neste trimestre",
  "path": "/api/v1/alunos/c301.../dracmas",
  "erros": [],
  "detalhes": { "limite": 20, "concedidos": 15, "extrasRestantes": 5 }
}
```

- Validação: `400`, `codigo: "VALIDACAO"`, `erros: [{campo, mensagem}]` (campo aninhado como `itens[2].situacao`).
- Handler global (`@RestControllerAdvice`): `MethodArgumentNotValidException` → 400; `AuthenticationException` → 401; `AccessDeniedException` → 403; `RecursoNaoEncontradoException` → 404 `NAO_ENCONTRADO`; `RegraDeNegocioException(codigo, mensagem, detalhes)` → 409; `ContaBloqueadaException` → 423; demais → 500 `ERRO_INTERNO` **sem expor detalhes**.
- A SPA decide pelo **`codigo`**, nunca pelo texto da mensagem.

**Catálogo de códigos usados no MVP:**

| HTTP | `codigo` |
| :-- | :-- |
| 400 | `VALIDACAO` |
| 401 | `CREDENCIAIS_INVALIDAS`, `TOKEN_AUSENTE_OU_INVALIDO`, `TOKEN_EXPIRADO`, `SESSAO_REVOGADA`, `REFRESH_INVALIDO`, `TOKEN_JA_USADO`, `TOKEN_REUTILIZADO` |
| 403 | `SEM_PERMISSAO`, `TROCA_SENHA_OBRIGATORIA` |
| 404 | `NAO_ENCONTRADO` |
| 409 | `NOME_USUARIO_EM_USO`, `AULA_DUPLICADA`, `AULA_CANCELADA`, `AULA_COM_REGISTROS`, `AULA_PASSADA`, `AULA_NAO_EBD`, `REALOCACAO_ENTRE_TRIMESTRES`, `SEM_PERIODO_PARA_DATA`, `PERIODO_SOBREPOSTO`, `PERIODO_NAO_CONTIGUO`, `PERIODO_VIZINHO_COM_LANCAMENTOS`, `PERIODO_ENCERRADO`, `PERIODO_NAO_ENCERRADO`, `ALUNO_NAO_PRESENTE`, `CRITERIO_DUPLICADO`, `VISITA_DUPLICADA`, `LIMITE_EXTRAS_EXCEDIDO`, `SALDO_INICIAL_JA_LANCADO`, `SALDO_INSUFICIENTE`, `JUSTIFICATIVA_NAO_PERMITIDA`, `JUSTIFICATIVA_LIMITE_REJEICOES`, `JUSTIFICATIVA_JA_DECIDIDA`, `ALUNO_DESATIVADO` |
| 423 | `CONTA_BLOQUEADA` (com `detalhes {bloqueadoAte, minutosRestantes}`) |
| 500 | `ERRO_INTERNO` |

### 5.3 Autenticação

- **`POST /auth/login`** (Público) `{nomeUsuario, senha}` → `200`
  ```json
  { "accessToken": "eyJ...", "refreshToken": "q1w2e3...", "tokenType": "Bearer", "expiresIn": 900,
    "usuario": { "id": "…", "nomeUsuario": "pedro.silva", "nome": "Pedro da Silva",
                 "perfil": "ALUNO", "deveTrocarSenha": true, "fotoUrl": null } }
  ```
  Erros: `401 CREDENCIAIS_INVALIDAS`, `423 CONTA_BLOQUEADA`.
- **`POST /auth/refresh`** (Público) `{refreshToken}` → `200 {accessToken, refreshToken, tokenType, expiresIn}` (o token anterior passa a ser inválido: rotação). Erros: `401 REFRESH_INVALIDO`, `401 TOKEN_JA_USADO`, `401 TOKEN_REUTILIZADO`.
- **`POST /auth/logout`** (Autenticado) → `204`, encerra a sessão do token. **`POST /auth/logout-todas`** → `204`.
- **`POST /auth/trocar-senha`** (Autenticado, aceita senha temporária) `{senhaAtual, novaSenha}` → `200` com novo `accessToken` (`pwd=false`) **e novo `refreshToken`**; `novaSenha` 8–72 e diferente da atual (`400`); `senhaAtual` errada `401 CREDENCIAIS_INVALIDAS`. Em todas as chamadas autenticadas: `Authorization: Bearer <accessToken>`.

### 5.4 Endpoints do MVP

Legenda de estória: a coluna indica a US do 04.

**Operação**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/health` (fora de `/api/v1`) | Público | `200 {"status":"UP"}`; **sem consultar o banco** | 069 |
| GET | `/health/ready` | Público | consulta o banco, resultado em **cache de 10 min**; `503 {"status":"DOWN"}` se falhar | 069 |

**Perfil e alunos**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/me` | Autenticado | usuário logado: `id, nomeUsuario, nome, perfil, dataNascimento, bio, fotoUrl, deveTrocarSenha` | 002, 005 |
| PATCH | `/me` | Autenticado | `nomeUsuario`, `bio` (≤ 300; `null` limpa), `fotoUrl` (`https://`, ≤ 255; `null` remove). Campos ausentes não mudam. `409 NOME_USUARIO_EM_USO` | 005 |
| GET | `/perfis/{alunoId}` | Autenticado | **visão pública** do colega: `id, nomeUsuario, bio, fotoUrl, posicaoDracmas, posicaoDesempenho` (sem nome, sem nascimento, sem saldo) | 046 |
| POST | `/alunos` | PROFESSOR | cria aluno (`CriarAlunoRequest`, seção 5.5) → `201` | 001 |
| GET | `/alunos` | PROFESSOR | lista paginada; `q` (nome de usuário ou nome), `ativo` | 001, 006 |
| GET | `/alunos/{alunoId}` | PROFESSOR ou próprio | ficha: `id, nomeUsuario, nome, dataNascimento, bio, fotoUrl, ativo, saldo` | 006 |
| PUT | `/alunos/{alunoId}` | PROFESSOR | edita `nome`, `dataNascimento`, `bio` | 006 |
| DELETE | `/alunos/{alunoId}/foto` | PROFESSOR | remove a foto → `204` | 006 |
| PATCH | `/alunos/{alunoId}/ativo` | PROFESSOR | `{ativo: boolean}`; desativar encerra sessões | 006 |
| POST | `/alunos/{alunoId}/senha-temporaria` | PROFESSOR | `{senhaTemporaria}` 8–72; `204` | 004 |
| DELETE | `/alunos/{alunoId}/sessoes` | PROFESSOR | encerra todas as sessões do aluno (`REVOGADA_PROFESSOR`) → `204` | 004, 061 |

**Calendário, trimestres, aulas, eventos**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/calendario?mes=AAAA-MM` | Público | `{mes, aulas:[{id,tipo,data,status,ultimaDoTrimestre}], eventos:[{id,titulo,data,descricao,cor,categoria}]}` | 007, 008, 060 |
| POST | `/aulas` | PROFESSOR | `{tipo, data}` → `201` | 008 |
| POST | `/aulas/gerar` | PROFESSOR | `{inicio, fim}` → `{criadas}` | 008 |
| GET | `/aulas?de&ate&tipo` | PROFESSOR | lista de aulas (sem paginar, até 200) | 008, 010 |
| GET | `/aulas/{aulaId}` | PROFESSOR | aula + `temRegistros` | 009, 010 |
| POST | `/aulas/{aulaId}/cancelar` | PROFESSOR | cancela (mantém histórico) | 009 |
| POST | `/aulas/{aulaId}/realocar` | PROFESSOR | `{novaData}` | 009 |
| PATCH | `/aulas/{aulaId}/ultima-do-trimestre` | PROFESSOR | `{valor: boolean}`; só EBD | 062 |
| DELETE | `/aulas/{aulaId}` | PROFESSOR | só sem registros → `204` | 008, 009 |
| POST / PUT / DELETE | `/eventos`, `/eventos/{eventoId}` | PROFESSOR | CRUD de evento (seção 3.2) | 060 |
| GET | `/periodos` | Autenticado | lista de trimestres: `{id, rotulo, dataInicio, dataFim, encerradoEm, atual}` | 025, 062, 064 |
| GET | `/semestres` | Autenticado | de `vw_semestre`: `{ano, semestre, dataInicio, dataFim, trimestreIds}` | 062 |
| POST | `/periodos` | PROFESSOR | `{rotulo, dataInicio, dataFim}` → `201` e gera aulas padrão | 062 |
| PUT | `/periodos/{periodoId}` | PROFESSOR | muda datas (e as do vizinho) na mesma transação | 062 |
| POST | `/periodos/{periodoId}/encerrar` | PROFESSOR | arquiva o resultado (S2) | 022, 025 |
| POST | `/periodos/{periodoId}/reabrir` | PROFESSOR | `409 PERIODO_NAO_ENCERRADO` se aberto | 062 |
| GET | `/periodos/{periodoId}/resultado` | PROFESSOR | premiação e histórico (seção 3.6) | 023, 025 |

**Frequência, critérios, visitantes, justificativas**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/aulas/{aulaId}/frequencias` | PROFESSOR | todos os alunos **ativos** com a situação e os critérios já lançados (abaixo) | 010, 013 |
| PUT | `/aulas/{aulaId}/frequencias` | PROFESSOR | lote `{itens:[{alunoId, situacao, semAjusteDeDracmas?}]}` (≤ 100, sem `alunoId` repetido) | 010 |
| GET | `/alunos/{alunoId}/frequencias` | PROFESSOR ou próprio | `[{frequenciaId, aulaId, data, tipo, situacao, justificativa:{status,rejeicoes}|null}]`; filtro `periodoId`, `situacao` | 011, 024 |
| GET | `/criterios` | Autenticado | critérios ativos `{id,codigo,nome,grupo,dracmas}` | 013 |
| POST | `/aulas/{aulaId}/criterios` | PROFESSOR | lote `{lancamentos:[{alunoId, criterio}]}` (≤ 200) | 013 |
| GET | `/aulas/{aulaId}/criterios/anterior` | PROFESSOR | critérios da aula anterior do mesmo tipo, por aluno, sem gravar | 013 |
| GET | `/visitantes` | PROFESSOR | lista paginada com `visitasNoTrimestre` | 014 |
| POST | `/visitas` | PROFESSOR | seção 3.4 → `201 {visitaId, creditouDracmas, dracmas, visitasNoTrimestre, decisaoPendenteId}` | 014, 015 |
| PATCH | `/visitantes/{visitanteId}` | PROFESSOR | `{convertido}` | 016 |
| GET | `/visitantes/decisoes` | PROFESSOR | pendências `{decisaoId, visitante:{id,nome}, trazidoPor:{nomeUsuario}, visitas, trimestre}` | 015 |
| POST | `/visitantes/decisoes/{decisaoId}/aprovar` | PROFESSOR | corpo = `CriarAlunoRequest`; cria o aluno | 015 |
| POST | `/visitantes/decisoes/{decisaoId}/manter` | PROFESSOR | encerra sem criar conta | 015 |
| POST | `/frequencias/{frequenciaId}/justificativas` | ALUNO (dono) | `{texto}` ≤ 5000 → `201` | 011 |
| GET | `/justificativas?status=` | PROFESSOR | pendentes por padrão: `{id, texto, status, aluno:{nomeUsuario,nome}, aula:{data,tipo}, rejeicoes, createdAt}` | 012 |
| POST | `/justificativas/{id}/aceitar` e `/rejeitar` | PROFESSOR | seção 3.7 | 012 |

Resposta de `GET /aulas/{aulaId}/frequencias`:

```json
{ "aula": { "id": "…", "tipo": "EBD", "data": "2026-12-20", "status": "ATIVA", "ultimaDoTrimestre": false },
  "itens": [ { "alunoId": "…", "nomeUsuario": "pedro.silva", "nome": "Pedro da Silva", "fotoUrl": null,
               "situacao": "P",            // null se ainda não registrada
               "criterios": ["PRESENCA", "BIBLIA"],   // códigos já lançados (líquido > 0)
               "dracmasDaAula": 5 } ] }
```

**Dracmas, saldo, extrato, aniversário**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/alunos/{alunoId}/saldo` | PROFESSOR ou próprio | `{alunoId, saldo, atualizadoEm}` | 019 |
| GET | `/alunos/{alunoId}/extrato` | PROFESSOR ou próprio | paginado, mais novo primeiro; item `{id, origem, valor, dataCompetencia, descricao, motivo, aulaId, createdAt}`; filtro `periodoId`. `descricao`: nome do critério, "Visitante", motivo etc. Saldo = soma do extrato | 019 |
| POST | `/alunos/{alunoId}/dracmas` | PROFESSOR | `{tipo: EXTRA|DESAFIO, valor ≥ 1, motivo ≤ 200}` | 017 |
| GET | `/alunos/{alunoId}/dracmas/extras-restantes` | PROFESSOR | `{noTop3, limite, concedidos, extrasRestantes}` (restantes `null` se fora do top 3) | 017 |
| POST | `/alunos/{alunoId}/saldo-inicial` | PROFESSOR | `{valor ≥ 1, confirmar?}` | 018 |
| POST | `/alunos/{alunoId}/ajustes` | PROFESSOR | `{valor ≥ 1, motivo}` crédito | 019 |
| POST | `/alunos/{alunoId}/remocoes` | PROFESSOR | `{valor ≥ 1, motivo}` débito até o saldo | 019 |
| POST | `/aniversario/resgatar` | ALUNO | `{resgatou, dracmas, versiculo:{referencia,texto}|null}` | 020 |
| GET / POST | `/versiculos`, `/versiculos/lote` | PROFESSOR | lista paginada; carga em lote atômica `{versiculos:[{referencia,texto}]}` → `{inseridos, ignorados:[…]}` | 020 |

**Rankings e desempenho**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/rankings/dracmas?escopo=GERAL\|TRIMESTRE_ATUAL` | Público | lista completa (abaixo) | 007, 021, 046, 064 |
| GET | `/rankings/desempenho?escopo=TRIMESTRE_ATUAL\|GERAL` | Público | idem, com pontos | 007, 022, 064 |
| GET | `/alunos/{alunoId}/desempenho?escopo=` | PROFESSOR ou próprio | **versão reduzida** (abaixo) | 024 |

Resposta dos rankings (nunca devolve nome cadastrado):

```json
{ "tipo": "DRACMAS", "escopo": "GERAL",
  "periodo": { "id": "…", "rotulo": "4º Trimestre 2026", "dataInicio": "2026-10-04", "dataFim": "2027-01-02" },
  "atualizadoEm": "2026-12-14T14:30:00-03:00",
  "itens": [
    { "posicao": 1, "alunoId": "…", "nomeUsuario": "pedro.silva", "fotoUrl": null, "valor": 187, "destaque": true,  "inativo": false },
    { "posicao": null, "alunoId": "…", "nomeUsuario": "joao.k",    "fotoUrl": null, "valor": null, "destaque": false, "inativo": true } ] }
```

`tipo` é `DRACMAS` ou `DESEMPENHO`; `destaque` = posição ≤ 3. No ranking de desempenho, `inativo` segue a mesma regra dos 40% (cinza, `valor` ainda vem preenchido [PROPOSTA]).

Resposta reduzida do desempenho (MVP):

```json
{ "escopo": "TRIMESTRE_ATUAL",
  "periodo": { "id": "…", "rotulo": "4º Trimestre 2026" },
  "pontos": 42, "posicaoDesempenho": 3,
  "frequencia": { "presencas": 5, "aulasTotal": 6, "percentual": 83.33 },
  "elegibilidade": {
    "minimoPercentual": 80, "frequenciaPercentual": 83.33,
    "ultimasAulas": [ { "aulaId": "…", "data": "2026-12-13", "situacao": "P" } ],
    "faltouSemJustificativaNasUltimas3": false, "elegivel": true, "motivoInelegivel": null } }
```

`percentual` e `frequenciaPercentual` são `null` quando "n/d". O escopo vale só para `pontos`/posição; a **elegibilidade é sempre do trimestre atual**.

**Produtos**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/produtos?tipo=&incluirInativos=` | Público | lista; `incluirInativos` só vale para PROFESSOR. Item: `{id, nome, descricao, tipo, precoDracmas, situacaoPreco: "COM_PRECO"\|"GRATUITO"\|"EM_BREVE", imagemUrl, ativo}` | 007, 026, 027 |
| GET | `/produtos/{produtoId}` | Público | um produto | 026 |
| POST | `/produtos` | PROFESSOR | `{nome, descricao?, tipo, precoDracmas?, imagemUrl?}`; digital exige `imagemUrl` (`400`) | 026 |
| PUT | `/produtos/{produtoId}` | PROFESSOR | mesmos campos mais `ativo`; **`tipo` não é aceito** | 026 |

**Auditoria e notificações (opcionais)**

| Método | Rota | Perfil | O que faz | US |
| :-- | :-- | :-- | :-- | :-- |
| GET | `/auditoria?de&ate&entidade&page` | PROFESSOR | lista paginada `{id, ator:{nomeUsuario}|null, acao, entidade, entidadeId, dadosAntes, dadosDepois, createdAt}` | 045 |
| GET | `/notificacoes`, `/notificacoes/contagem` | Autenticado | do usuário logado; `contagem → {naoLidas}` (fatia B9, opcional) | 038 |
| POST | `/notificacoes/{id}/ler`, `/notificacoes/ler-todas` | Autenticado | marca como lida | 038 |

**Documentação:** springdoc em `/v3/api-docs` e `/swagger-ui.html`, **ligados em `local`, desligados em `production`**. Todo endpoint novo entra com `@Operation` e o perfil exigido. Os nomes de campo, os códigos de erro e as formas de resposta deste documento são **o contrato com o front**: implemente-os **exatamente** assim.

### 5.5 DTOs principais (Bean Validation)

```java
public record CriarAlunoRequest(
  @Pattern(regexp = "^[A-Za-z0-9._-]{3,30}$", message = "Use de 3 a 30 letras, números, ponto, hífen ou sublinhado") String nomeUsuario,
  @NotBlank @Size(max = 100) String nome,
  @NotNull @Past LocalDate dataNascimento,
  @Size(min = 8, max = 72, message = "A senha temporária deve ter de 8 a 72 caracteres") String senhaTemporaria) {}

public record RegistrarFrequenciaRequest(@NotEmpty @Size(max = 100) List<@Valid Item> itens) {
  public record Item(@NotNull UUID alunoId, @NotNull Situacao situacao /* P, F, FJ */, boolean semAjusteDeDracmas) {} }

public record LancarCriteriosRequest(@NotEmpty @Size(max = 200) List<@Valid Item> lancamentos) {
  public record Item(@NotNull UUID alunoId, @NotBlank String criterio /* codigo */) {} }

public record ConcederDracmasRequest(@NotNull TipoConcessao tipo, @Min(1) int valor, @NotBlank @Size(max = 200) String motivo) {}
public record JustificarFaltaRequest(@NotBlank @Size(max = 5000) String texto) {}
```

Demais corpos seguem as tabelas da seção 5.4 (campos, tamanhos e obrigatoriedade). Regras de campo: `rotulo` ≤ 30; evento `cor` `^#[0-9A-Fa-f]{6}$`; produto `precoDracmas` ≥ 0 ou nulo, `imagemUrl` `^https?://` ≤ 500; `fotoUrl` `^https?://` ≤ 255.

---

### 5.6 CORS e acesso do front-end (de outra origem)

- **CORS** configurado por variável: `CORS_ORIGENS` (lista separada por vírgula, aceita padrões com `*` no subdomínio, ex.: `https://*.run.app`). Métodos: `GET, POST, PUT, PATCH, DELETE, OPTIONS`. Cabeçalhos aceitos: `Authorization`, `Content-Type`, `X-Request-Id`. Cabeçalho exposto: `X-Request-Id`. **`allowCredentials = false`** (não há cookies). Resposta ao *preflight* (`OPTIONS`) sem exigir token.
- **A origem do front ainda não é conhecida** (a preview do Google AI Studio e o endereço publicado). Comece com `http://localhost:5173,http://localhost:3000` e **inclua a origem real assim que o Autor a informar**: o navegador mostra no console "blocked by CORS policy… origin X". Para testes iniciais é aceitável, **só em `local`/teste**, `CORS_ORIGENS=*`; **em produção, sempre a lista explícita**.
- Nenhuma rota devolve `Set-Cookie`. O token de acesso vai no cabeçalho `Authorization`.
- `GET /` responde `404` simples (a API não serve páginas).
- Mantenha as respostas de erro com `Access-Control-Allow-Origin` também (o front precisa ler o `codigo`): configure o CORS no `SecurityFilterChain`, **antes** dos filtros de autenticação.

---

## 6. Execução, configuração e entrega

### 6.1 Variáveis de ambiente (`.env.example` versionado, **sem valores reais**)

```dotenv
SPRING_PROFILES_ACTIVE=local
DATABASE_URL=jdbc:postgresql://db:5432/ebd2
DATABASE_USER=ebd2
DATABASE_PASSWORD=senha-local-ficticia
JWT_SECRET=troque-por-um-segredo-longo-aleatorio-com-32-ou-mais-caracteres
CORS_ORIGENS=http://localhost:5173,http://localhost:3000
PROFESSOR_USERNAME=prof.teste
PROFESSOR_NOME=Professor de Teste
PROFESSOR_SENHA_TEMPORARIA=trocar1234
```

Em **produção** (Render) todas entram como variáveis protegidas, com valores **diferentes** dos locais; `DATABASE_URL` é a string **JDBC** do Neon (`jdbc:postgresql://…?sslmode=require`); `CORS_ORIGENS` lista **só** as origens reais do front. **`PROFESSOR_SENHA_TEMPORARIA` é removida depois do primeiro acesso.**

### 6.2 Execução local

1. `docker-compose up -d db` (PostgreSQL 16, healthcheck `pg_isready`).
2. `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` (o Flyway aplica V1–V18; o professor é criado na primeira partida). Swagger em `http://localhost:8080/swagger-ui.html`.

### 6.3 Dockerfile (só a API)

```dockerfile
FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /api
COPY pom.xml .mvn mvnw ./
RUN mvn -B -ntp dependency:go-offline
COPY src ./src
RUN mvn -B -ntp -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /api/target/*.jar /app/app.jar
USER app
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:MaxMetaspaceSize=128m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -Xss512k -Duser.timezone=UTC"
ENTRYPOINT ["java","-jar","/app/app.jar"]
```

Fixe as versões das imagens por tag exata na criação do repositório. O Spring lê `server.port=${PORT:8080}`.

### 6.4 Hospedagem (grátis, sem cartão)

- **Neon (Free):** um projeto, região `aws-us-east-1`; extensão necessária: **`btree_gist`** (`CREATE EXTENSION` precisa ser permitido ao *role*). Use a conexão **direta**, não a *pooled*.
- **Render (Web Service gratuito, 512 MB, 0,1 CPU, dorme após 15 min):** serviço por **build do repositório** com o Dockerfile (ou imagem no GHCR); `healthCheckPath: /health`; variáveis da 6.1. Se a Render exigir cartão, o plano B é outro serviço gratuito sem cartão com a **mesma imagem** (registre em `docs/DECISOES.md`).
- **Deploy:** o mais simples que funciona (auto-deploy da `main` ou *deploy hook*). **Publique o esqueleto no dia 1** (`/health` + login) para descobrir cedo qualquer problema de conta, cartão ou extensão, e porque o front só testa contra a URL pública.
- **A API dorme** após 15 minutos sem uso: a primeira chamada demora mais de 1 minuto. Avise o front (a seção de partida a frio do documento dele cobre isso).
- **Backup** (US-052 está fora do MVP): enquanto isso, **exporte manualmente** `pg_dump` do Neon antes de dias de uso real e guarde **criptografado e fora do repositório** (há dados de menores de idade).

### 6.5 CI mínimo (GitHub Actions, opcional mas recomendado)

Um workflow em `pull_request` e `push` na `main`: JDK 21 + `./mvnw -B verify`. Repositório **público**: PRs de forks não recebem segredos; **nenhum segredo** no código.

---

## 7. Plano de implementação (12 dias: 13/12 a 24/12/2026)

### 7.1 Fatias do back-end, na ordem

Cada fatia termina com **API funcionando, testada no Swagger e publicada**. A coluna "Front consome" diz o que o front-end (outro documento) já pode usar depois do deploy.

| Dia | Fatia | O que fazer | Pronto quando | Front consome |
| :-- | :-- | :-- | :-- | :-- |
| 13 | **B0. Esqueleto** | Repositório, `pom.xml`, `docker-compose`, **migrações V1–V18**, `GET /health` e `/health/ready`, **CORS**, Dockerfile. **Deploy na Render + Neon.** | `docker-compose up` roda; a URL pública responde `/health` | `/health` |
| 13 | **B1. Acesso** | `UsuarioLogado`, JWT, filtros, sessões, refresh rotativo **no corpo**, bloqueio, troca de senha obrigatória, handler global de erros, aspecto do `ator_id`, professor por variável | Login do professor via Swagger; troca de senha; `403` antes da troca | `/auth/*`, `/me` |
| 14 | **B2. Alunos** | CRUD de alunos, senha temporária, desativar, sessões, foto por URL, `/perfis/{id}` | Professor cadastra aluno; aluno entra e troca a senha | `/alunos*`, `/me` |
| 15 | **B3. Calendário e trimestres** | `periodo`/`aula`/`evento` | Calendário traz as aulas da carga inicial; criar/cancelar/realocar; criar trimestre gera aulas | `/calendario`, `/aulas*`, `/eventos*`, `/periodos*` (menos encerrar) |
| 16 | **B4. Frequência e critérios** | `registro` | Marcar P/F/FJ credita 1 dracma; critérios creditam; `P→F` reverte | `/aulas/{id}/frequencias`, `/criterios*` |
| 17 | **B5. Visitantes e dracmas** | `visita` + `dracma` | Visita credita 8/10 uma vez por trimestre; 3ª visita cria decisão; extras com teto; saldo inicial; remoção limitada ao saldo | `/visitas`, `/visitantes*`, `/alunos/{id}/(saldo|extrato|dracmas|…)` |
| 18 | **B6. Rankings e desempenho** | `ranking` | Ranking bate com o saldo; inativo; elegibilidade | `/rankings/*`, `/alunos/{id}/desempenho` |
| 19 | **B7. Encerrar e premiação** | encerrar/reabrir e `resultado` | Encerrar arquiva; reabrir desfaz; premiados corretos | `/periodos/{id}/(encerrar|reabrir|resultado)` |
| 20 | **B8. Justificativas e loja** | `justificativa_falta` e `produto` | Justificar, rejeitar (até 3), aceitar vira `FJ`; produtos físico/digital/gratuito/em breve | `/justificativas*`, `/frequencias/{id}/justificativas`, `/produtos*` |
| 21 | **B9. Extras** | aniversário, versículos, notificações e auditoria (opcionais) | Aniversário credita uma vez no ano | `/aniversario/resgatar`, `/versiculos*`, `/notificacoes*`, `/auditoria` |
| 22 | **B10. Produção** | Revisão de segurança (7.2), testes mínimos (7.3), `CORS_ORIGENS` final, carga real dos alunos, `pg_dump` manual, remover `PROFESSOR_SENHA_TEMPORARIA` | Fluxo completo na produção | tudo |
| 23–24 | **Folga** | Correções pedidas pelo front | — | — |

Se atrasar, **corte nesta ordem:** notificações e auditoria → aniversário → US-016 (alterar `convertido`). **Nunca corte:** login e troca de senha, frequência, critérios, razão de dracmas e rankings.

### 7.2 Checklist de segurança (antes de publicar)

- [ ] Nenhum endpoint do professor responde a ALUNO ou convidado (teste cada rota restrita com os três perfis).
- [ ] `senha_hash` e `refresh_token` nunca aparecem em resposta (exceto o `refreshToken` novo do login, refresh e troca de senha), log ou auditoria.
- [ ] Rankings, `/perfis/{id}` e listas públicas **não** devolvem `nome` nem `dataNascimento`.
- [ ] Mensagem de login idêntica para usuário inexistente e senha errada; bloqueio de 30 min funciona.
- [ ] CORS só com as origens reais em produção; sem `*`; sem `Set-Cookie`.
- [ ] Swagger desligado em produção. `JWT_SECRET` forte. Sem segredo no Git (`git log -p | grep -i senha` sem achados).
- [ ] Logs sem senha, token nem nome cadastrado.

### 7.3 Testes mínimos (o Autor cortou o restante neste prazo)

Escreva **só estes** (JUnit + Testcontainers contra o PostgreSQL real, pois as regras estão no banco), cada um pequeno:

1. Saldo **nunca negativo**: remoção acima do saldo ⇒ `409 SALDO_INSUFICIENTE`, nada gravado.
2. `P→F` reverte presença e critérios (dracmas e pontos); `F→P` restabelece.
3. Critério duplicado e pontualidade dupla ⇒ `409`.
4. Visitante credita **uma vez por trimestre**; 3ª visita cria a decisão pendente.
5. Extras do top 3 respeitam o teto de 20; desafio não.
6. Ranking: desempate por presenças e inativo (< 40%) em cinza.
7. Premiação: inelegível por frequência < 80% ou falta nas 3 últimas passa a vez.
8. Autorização: aluno nas rotas do professor ⇒ `403`; convidado ⇒ `401`.
9. Login: 5 falhas bloqueiam 30 min; senha temporária força a troca.

### 7.4 Definição de pronto do back-end

Todas as estórias da tabela 1.1 cumprem os critérios Dado/Quando/Então do 04 **pela API**, um professor completa **uma aula inteira** (frequência, critérios, visitante, extra) só com chamadas HTTP, o checklist 7.2 está completo e a URL pública responde com CORS liberado para o front.

---

## 8. Pendências e riscos

| # | Pendência | Efeito |
| :-- | :-- | :-- |
| 1 | **Serviço de armazenamento de imagens (A DEFINIR, 05 ADR-003).** O MVP usa URL colada (S1). | Quando escolhido: implementar `ArmazenamentoImagem`, `PUT /me/foto`, `POST /imagens` e a CSP. |
| 2 | Render pode exigir cartão ou recusar imagem pronta (05 ADR-001/007). | Plano B: outro serviço gratuito sem cartão, **mesma imagem**. |
| 3 | **Origem do front-end** (Google AI Studio) desconhecida. | `CORS_ORIGENS` precisa ser atualizada; ver 5.6. |
| 4 | `[PROPOSTA]` sem confirmação do Autor: 1 tipo de produto por pedido, cancelamento do pedido inteiro. | Sem efeito no MVP. |
| 5 | Confirmar a remoção de `usuario.avatar` (a foto é o avatar). | O modelo já está sem a coluna. |
| 6 | Horários da EBD e da doutrina (hoje domingo e terça); `OWNER` do GitHub; versões exatas das ferramentas. | Ajustar na criação do repositório. |
| 7 | O **4º trimestre de 2026 termina em 02/01/2027**: confirmar se o 1º de 2027 começa em 03/01. | Alterável pela API de períodos. |
| 8 | Sem backup agendado no MVP. | `pg_dump` manual criptografado até o Épico 7 entrar. |
| 9 | Refresh token no corpo (e não em cookie) é mais exposto a XSS no front. | Aceito no MVP; migrar para cookie quando o front estiver na mesma origem. |

**Após o MVP (ordem sugerida):** compra e pedidos (US-028 a 033, 068); backgrounds (063, 005); upload de imagem; desempenho com gráficos (034, 035, 065, 067); badges (036, 037); mensagens (039); materiais (040, 041); estatísticas (042); backup, CI completo e testes (049 a 053, 069, 070).

---

*As migrações V1–V18 acompanham este documento na pasta `db/migration` (e no documento completo do projeto, Apêndice A).*
