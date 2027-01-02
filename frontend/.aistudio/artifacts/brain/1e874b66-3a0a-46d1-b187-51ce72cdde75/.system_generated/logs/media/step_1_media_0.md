# EBD 2.0 — MVP, Parte 2: Front-end

**Versão do documento:** 1.1 | **Data:** 13/12/2026  
**Documento:** Especificação de implementação do **front-end** do MVP  
**Executor:** **somente o Google AI Studio** (modo *Build*)  
**Documento irmão:** *MVP, Parte 1: Back-end* (feito no Claude Code; **fonte de verdade da API**, cujo contrato está resumido na seção 4 deste arquivo)  
**Autor e Product Owner:** Valdir Zeferino Lourenço da Luz  
**Prazo-alvo:** 24/12/2026

---

> **ATENÇÃO:** o back-end já está **publicado e funcionando** em `https://ebd2-0-mvp.onrender.com` (API em `/api/v1`). Use a API real, **não** o modo simulado. Onde a seção 4 divergir do **Adendo da seção 4.0**, vale o adendo.

## 0. Como usar este documento no Google AI Studio

Este arquivo é **autossuficiente** para o front-end: traz o escopo, o contrato da API, as regras que a interface precisa respeitar, as telas, o design system e um plano em fatias com um *prompt* pronto para cada uma.

**O que é o produto:** um sistema de gamificação de uma Escola Bíblica Dominical de jovens. O **professor** cadastra alunos, lança frequência e critérios de participação (que viram **dracmas**), registra visitantes e cuida do calendário e dos produtos da loja. O **aluno** vê rankings, seu extrato e o catálogo. Há também um **convidado** (sem login) que vê rankings, calendário e catálogo.

**Como trabalhar (siga sempre):**

1. **Uma fatia por vez (seção 9).** Cole o *prompt* da fatia e, se necessário, **apenas as seções** deste documento que ele cita. Não cole o arquivo inteiro a cada pedido: o AI Studio perde o foco com contexto grande.
2. **Todo dado vem da API REST** da seção 4. **Não use Firebase (Firestore, Auth, Storage), não use a API do Gemini e não escreva lógica de negócio em servidor Node.** A aplicação é **uma SPA React + TypeScript** que só chama a API. Se o AI Studio oferecer ligar Firebase automaticamente, **recuse**.
3. **Uma única URL de API** (`API_BASE_URL`, seção 2) e **um único cliente HTTP** (seção 3). Nenhuma tela chama `fetch` direto.
4. **Não invente endpoints, campos nem regras.** O back-end é outro projeto. Falta algo? Anote em "Pedidos ao back-end" (seção 10) e siga.
5. **Teste cada fatia** na pré-visualização antes de pedir a próxima. Se o back-end ainda não publicou o que a fatia usa, ligue o **modo simulado** (seção 8).
6. **Exporte para o GitHub a cada fatia** (ou baixe o ZIP) para não perder o trabalho.

**Prompt inicial (cole uma vez, no começo):**

> Você vai construir o front-end do sistema "EBD 2.0" como uma SPA em React + TypeScript (React Router). Ela consome apenas uma API REST externa; não use Firebase, não use a API do Gemini e não coloque lógica de negócio em servidor Node. A URL da API fica numa única constante `API_BASE_URL` em `src/config.ts`. Mobile-first (360 px), em português do Brasil, com os tokens de design que vou enviar. Siga estritamente o contrato da API que vou colar; não invente endpoints ou campos. Trabalharemos em fatias: faça só o que o prompt de cada fatia pedir e não refatore o que já funciona. Confirme que entendeu e aguarde a primeira fatia.

---

## 1. Escopo do MVP (o que as telas cobrem)

| Área | O que o usuário faz | Telas |
| :-- | :-- | :-- |
| Acesso | entrar, trocar a senha (obrigatória no 1º acesso), sair, entrar como convidado | UI-01, UI-02 |
| Alunos (professor) | cadastrar, listar, editar, desativar, redefinir senha, encerrar sessões, foto por URL | ver 6.2 |
| Calendário | ver o mês; o professor cria, cancela, realoca e remove aulas e eventos, gerencia trimestres | UI-06 e relacionadas |
| Lançar aula (professor) | frequência P/F/FJ, critérios, visitante | UI-19 |
| Dracmas | saldo e extrato; o professor concede extras/desafios, saldo inicial, ajustes e remoções | ver 6.2 |
| Rankings | dracmas e desempenho, geral e do trimestre | UI-03 |
| Produtos | cadastro (professor) e catálogo (todos) | ver 6.2 |
| Justificativas | aluno justifica falta; professor aceita ou rejeita | ver 6.2 |

**Fora do MVP (não crie tela nem botão):** compra, pedidos, escolha de *background* de perfil, upload de imagem (toda imagem é uma **URL colada**), gráficos de desempenho (teia/barras), badges, mensagens avulsas, materiais, estatísticas da turma, botão de alternar tema (o tema segue o sistema). Na loja, mostre o aviso "A compra será liberada em breve".

---

## 2. Stack e configuração

- **React + TypeScript**, React Router, CSS com as variáveis da seção 7 (Tailwind é opcional). Sem bibliotecas de UI pesadas; para abas e diálogos pode usar Radix ou componentes simples acessíveis.
- **`src/config.ts`** — o **único** lugar com a URL da API:

```ts
// API em produção (já publicada). Troque aqui se a URL mudar.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'https://ebd2-0-mvp.onrender.com/api/v1';
export const USAR_MOCK = false; // o back-end já existe: não usar dados simulados
```

- A raiz da API (para `/health`) é `API_BASE_URL` sem o sufixo `/api/v1`.
- **Sem segredos no front.** Nada de chave de API de terceiros.
- **Tema:** claro/escuro automático por `prefers-color-scheme` (sem botão).
- **Idioma:** textos em português do Brasil; datas `dd/MM/aaaa`; números inteiros de dracmas com `tabular-nums`. Fuso de referência: America/Recife (as datas de calendário da API já são `AAAA-MM-DD`, **não** converta fuso nelas).

---

## 3. Cliente HTTP e autenticação

Crie `src/api/cliente.ts` com **uma** função de requisição usada por todas as telas:

1. Envia `Authorization: Bearer <accessToken>` quando houver sessão; `Content-Type: application/json`. **Sem cookies** (`credentials: 'omit'`).
2. **Timeout de 90 s** (a API dorme após 15 min sem uso e a primeira chamada demora). Se passar de 3 s, mostre "Acordando o sistema…". Ao dar timeout, "O sistema demorou a responder. Tente de novo."
3. Respostas de erro seguem o formato da seção 4.2: lance um erro tipado com `status`, `codigo`, `detalhes`, `erros[]`. Falha de rede ⇒ erro `SEM_CONEXAO`.
4. **Tokens:** `accessToken` **só em memória** (15 min). `refreshToken` em `sessionStorage` (envolva em `try/catch`; se falhar, guarde em memória). Nunca em `localStorage`, nunca em URL, nunca em log.
5. **`401` em chamada autenticada:** **uma** tentativa de `POST /auth/refresh {refreshToken}`; se vier `200`, **substitua os dois tokens** (o refresh é rotativo: o antigo deixa de valer), repita a chamada original **uma vez**. Se o refresh falhar (`REFRESH_INVALIDO`, `TOKEN_JA_USADO`, `TOKEN_REUTILIZADO`), limpe a sessão e vá a `/entrar` com "Sessão expirada". **Serialize** os refreshes (várias chamadas ao mesmo tempo compartilham uma só tentativa).
6. **Ao abrir o app:** se houver `refreshToken` guardado, chame o refresh e depois `GET /me`; senão, o usuário é convidado.
7. **`403 TROCA_SENHA_OBRIGATORIA`** (ou `usuario.deveTrocarSenha = true` no login): leve a `/trocar-senha` e bloqueie o resto até concluir. Depois da troca, a resposta traz **novos tokens**: substitua-os.
8. **Sair:** `POST /auth/logout` e limpe a sessão (mesmo se a chamada falhar).
9. Guardas de rota por perfil são só conveniência; a API é quem autoriza.

---

## 4. Contrato da API REST (`/api/v1`)

### 4.0 Adendo: a API REAL (prevalece sobre o resto desta seção)

**Vale este adendo sobre a seção 4 do documento do front-end.** Onde os dois divergirem, siga o adendo. Fonte: o OpenAPI gerado pelo back-end já implementado.

#### Regras gerais do cliente HTTP
1. Criações e ações respondem **200** (não 201/204), e muitas **sem corpo**. Aceite **qualquer 2xx** e só chame `.json()` se houver corpo (leia como texto e converta apenas se não estiver vazio).
2. Paginação: `{content, page, size, totalElements, totalPages}`. Alguns envelopes **não trazem `last`**; calcule `last = page + 1 >= totalPages`.
3. **Sem paginação (lista simples):** notificações, versículos, decisões de visitantes, aulas, períodos, produtos, critérios.

#### Diferenças de formato
| Endpoint | Real |
| :-- | :-- |
| `GET /aulas/{aulaId}/frequencias` | **Array** `[{alunoId, nomeUsuario, situacao, criterios[]}]`. **Não há** `aula`, `nome`, `fotoUrl` nem `dracmasDaAula`. Busque a aula em `GET /aulas/{id}`; use iniciais no lugar da foto; some as dracmas do rascunho com os valores de `GET /criterios`. |
| `GET /periodos/{id}/resultado` | **Array** `[{alunoId, nomeUsuario, posicao, pontos, presencas, percentualFrequencia, elegivel, motivoInelegivel, premiado}]`. |
| `GET /versiculos` | Array simples `[{id, referencia, texto, createdAt}]`. |
| `POST /versiculos/lote` | Corpo `{versiculos:[{referencia, texto}]}` → resposta `{criados}`. |
| `POST /aulas/gerar` | → `{criadas: n}`. |
| `GET /aulas`, `GET /aulas/{id}` | `Aula = {id, tipo, data, dataOriginal, status, ultimaDoTrimestre, temRegistros}`. |
| `PUT /periodos/{id}` | Corpo **só** `{dataInicio, dataFim}`. `POST /periodos`: `{rotulo, dataInicio, dataFim}`. |
| `POST /produtos` | `{nome, descricao?, tipo: FISICO\|DIGITAL, precoDracmas?, imagemUrl?}` (**sem** `ativo`; URL só `https://`). `PUT`: `{nome, descricao?, precoDracmas?, imagemUrl?, ativo}` (**sem** `tipo`). |
| `POST /visitas` | `{aulaId, alunoId, visitanteId?` **ou** `novoVisitante:{nome, convertido}}` → `{visitaId, creditouDracmas, dracmas, visitasNoTrimestre, decisaoPendenteId}`. |
| Dracmas | `POST /alunos/{id}/dracmas` `{tipo, valor, motivo}`; `/ajustes` e `/remocoes` `{valor, motivo}`; `/saldo-inicial` `{valor, confirmar?}`; `/dracmas/extras-restantes` → `{noTop3, limite, concedidos, extrasRestantes}`. |
| Login | `usuario = {id, nomeUsuario, nome, perfil, deveTrocarSenha, fotoUrl}`. `trocar-senha` e `refresh` devolvem **só** os tokens (sem `usuario`): depois da troca, chame `GET /me`. |

#### Pontos a confirmar (não assuma)
- **`POST /aniversario/resgatar` NÃO existe** na API. **Não implemente o cartão de aniversário** por ora.
- **`PATCH /me`:** o OpenAPI mostra um corpo `{campos: …}`, formato incerto. Teste com `{bio, fotoUrl, nomeUsuario}` direto; se der erro, tente `{campos:{…}}`.
- **Itens do ranking:** o OpenAPI mostra o schema errado (colisão do nome `Item` com o da frequência). Use o formato da seção 4.4 (`posicao, alunoId, nomeUsuario, fotoUrl, valor, destaque, inativo`) e **confira na primeira chamada real**; se vier diferente, anote em "Pedidos ao back-end".

### 4.1 Convenções

- **Base** `/api/v1`. O front-end (este projeto) é **outra origem**; o back-end já libera o CORS. Defina a URL em **um único lugar** (`API_BASE_URL`, seção 2). JSON UTF-8, `camelCase`, enumerados em MAIÚSCULAS (os valores dos `CHECK`). Datas de calendário `AAAA-MM-DD`; instantes ISO-8601 com fuso. Dracmas, preços, pontos: **inteiros**.
- **IDs** são `uuid`. Onde a rota tem `{alunoId}`, o literal **`me`** vale para o aluno do token; o aluno só acessa o **próprio**; o professor acessa qualquer um. Recurso de outro aluno responde `404` (não revela existência) quando indicado.
- **Paginação** (`page` base 0, `size` padrão 20, máx. 100) nas listas que crescem: alunos, extrato, justificativas, auditoria, visitantes. Envelope: `{content, page, size, totalElements, totalPages, last}`. Coleções pequenas (rankings, calendário do mês, períodos, critérios, produtos) voltam como lista completa.
- O servidor devolve `X-Request-Id`; mostre-o discretamente em telas de erro 500 (ajuda a achar o problema).
- **Autorização:** `Público` (sem token), `Autenticado` (ALUNO ou PROFESSOR), `PROFESSOR`, `ALUNO`, `PROFESSOR ou próprio aluno`. Sem token em rota restrita: `401`; perfil errado: `403 SEM_PERMISSAO`.  **A autorização é sempre do back-end**: a tela só esconde botões; trate `401` e `403` mesmo assim.
- **Partida a frio:** a API fica em hospedagem gratuita que dorme após 15 min; a primeira chamada pode levar **mais de 1 minuto**. O cliente usa timeout de **90 s** e mostra "Acordando o sistema…" se passar de 3 s.

### 4.2 Formato de erro (único)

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
- `404 NAO_ENCONTRADO`, `409` = regra de negócio violada (o `codigo` diz qual e `detalhes` traz números úteis), `423 CONTA_BLOQUEADA`, `500 ERRO_INTERNO` (sem detalhes). Falha de rede (sem resposta) é tratada à parte: "Sem conexão. Tente de novo."
- A SPA decide pelo **`codigo`**, nunca pelo texto da mensagem; o texto exibido vem de `mensagens.ts` (seção 6.5).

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

### 4.3 Autenticação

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

### 4.4 Endpoints do MVP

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
| POST | `/alunos` | PROFESSOR | cria aluno (`CriarAlunoRequest`, seção 4.5) → `201` | 001 |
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
| GET | `/notificacoes`, `/notificacoes/contagem` | Autenticado | do usuário logado; `contagem → {naoLidas}` (opcional) | 038 |
| POST | `/notificacoes/{id}/ler`, `/notificacoes/ler-todas` | Autenticado | marca como lida | 038 |

**Os nomes de campo, os códigos de erro e as formas de resposta desta seção são o contrato.** Não invente endpoints nem campos. Se algo necessário não existir, **anote em "Pedidos ao back-end" (seção 10)** e siga com o que existe.

### 4.5 Tipos TypeScript (coloque em `src/api/tipos.ts`)

```ts
export type Perfil = 'ALUNO' | 'PROFESSOR';
export type Situacao = 'P' | 'F' | 'FJ';
export type TipoAula = 'EBD' | 'DOUTRINA';

export interface UsuarioLogado { id: string; nomeUsuario: string; nome: string; perfil: Perfil;
  deveTrocarSenha: boolean; fotoUrl: string | null; dataNascimento?: string; bio?: string | null; }

export interface LoginResposta { accessToken: string; refreshToken: string; tokenType: 'Bearer';
  expiresIn: number; usuario: UsuarioLogado; }
export interface RefreshResposta { accessToken: string; refreshToken: string; tokenType: 'Bearer'; expiresIn: number; }

export interface Pagina<T> { content: T[]; page: number; size: number; totalElements: number; totalPages: number; last: boolean; }

export interface ErroApi { timestamp: string; status: number; error: string; codigo: string; message: string;
  path: string; erros: { campo: string; mensagem: string }[]; detalhes?: Record<string, unknown>; }

// Requisições
export interface CriarAlunoRequest { nomeUsuario: string /* ^[A-Za-z0-9._-]{3,30}$ */; nome: string /* ≤100 */;
  dataNascimento: string /* AAAA-MM-DD, no passado */; senhaTemporaria: string /* 8–72 */; }
export interface RegistrarFrequenciaRequest { itens: { alunoId: string; situacao: Situacao; semAjusteDeDracmas?: boolean }[]; /* ≤100 */ }
export interface LancarCriteriosRequest { lancamentos: { alunoId: string; criterio: string /* codigo do critério */ }[]; /* ≤200 */ }
export interface ConcederDracmasRequest { tipo: 'EXTRA' | 'DESAFIO'; valor: number /* ≥1 */; motivo: string /* ≤200 */; }
export interface JustificarFaltaRequest { texto: string /* ≤5000 */; }
export interface ProdutoRequest { nome: string; descricao?: string; tipo: 'FISICO' | 'DIGITAL';
  precoDracmas?: number | null /* ≥0 ou nulo */; imagemUrl?: string | null /* ^https?:// ≤500; obrigatória se digital */; ativo?: boolean; }

// Respostas
export interface Aula { id: string; tipo: TipoAula; data: string; status: 'ATIVA' | 'CANCELADA'; ultimaDoTrimestre: boolean; }
export interface Evento { id: string; titulo: string; data: string; descricao: string | null; cor: string | null; categoria: string | null; }
export interface CalendarioMes { mes: string; aulas: Aula[]; eventos: Evento[]; }
export interface Periodo { id: string; rotulo: string; dataInicio: string; dataFim: string; encerradoEm: string | null; atual: boolean; }
export interface Criterio { id: string; codigo: string; nome: string; grupo: string; dracmas: number; }
export interface ItemFrequencia { alunoId: string; nomeUsuario: string; nome: string; fotoUrl: string | null;
  situacao: Situacao | null; criterios: string[]; dracmasDaAula: number; }
export interface FrequenciasDaAula { aula: Aula; itens: ItemFrequencia[]; }
export interface ItemRanking { posicao: number | null; alunoId: string; nomeUsuario: string; fotoUrl: string | null;
  valor: number | null; destaque: boolean; inativo: boolean; }
export interface Ranking { tipo: 'DRACMAS' | 'DESEMPENHO'; escopo: 'GERAL' | 'TRIMESTRE_ATUAL';
  periodo: { id: string; rotulo: string; dataInicio: string; dataFim: string } | null; atualizadoEm: string; itens: ItemRanking[]; }
export interface Produto { id: string; nome: string; descricao: string | null; tipo: 'FISICO' | 'DIGITAL';
  precoDracmas: number | null; situacaoPreco: 'COM_PRECO' | 'GRATUITO' | 'EM_BREVE'; imagemUrl: string | null; ativo: boolean; }
export interface ItemExtrato { id: string; origem: string; valor: number; dataCompetencia: string;
  descricao: string | null; motivo: string | null; aulaId: string | null; createdAt: string; }
```

Para as respostas que só aparecem como JSON de exemplo na seção 4.4 (visita, desempenho, extras restantes, aniversário, decisões, justificativas, resultado do trimestre), **crie as interfaces seguindo os campos escritos lá**. Onde a tabela listar só os campos, **use apenas esses**.

**Resultado do trimestre** (`GET /periodos/{id}/resultado`, professor): se o back-end ainda não tiver detalhado o formato, trate a resposta como `{periodo, premiados: [{categoria, alunoId, nomeUsuario, valor, ...}], inelegiveis: [...]}` e **exiba o que vier**, sem presumir campos; registre em "Pedidos ao back-end" qualquer dúvida.

---

## 5. Regras de negócio que a interface precisa respeitar

A API aplica todas as regras e rejeita as violações com um `codigo` (seção 4.2); a interface existe para **evitar o erro e explicá-lo**. Resumo do que muda a tela:

- **Perfis.** Convidado (sem login): rankings, calendário e catálogo. Aluno: o que o convidado vê + perfil próprio, saldo, extrato, justificativas e aniversário. Professor: tudo, mais os cadastros e lançamentos. O aluno só abre o **próprio** extrato (use `me` no lugar do id).
- **Privacidade.** Rankings e perfis públicos **nunca** mostram o `nome` cadastrado nem a data de nascimento: use sempre `nomeUsuario` (e a foto, ou as iniciais). Só o professor vê o `nome`.
- **Senha temporária.** O aluno criado pelo professor entra com a senha temporária e **é obrigado** a trocá-la. 5 falhas bloqueiam a conta por 30 min (`CONTA_BLOQUEADA`, com `minutosRestantes`).
- **Frequência.** Situações `P`, `F`, `FJ`. Presença rende **1 dracma**. Os botões de critério só valem para quem está **P**. Trocar `P` por `F`/`FJ` **retira** a presença e os critérios daquele aluno; avise antes. `SALDO_INSUFICIENTE` nesse caso: ofereça "Corrigir sem ajuste e remover dracmas à parte" (reenvia com `semAjusteDeDracmas: true`).
- **Critérios.** Cada critério vale dracmas e pontos (vêm de `GET /criterios`; **não fixe valores no código**). **Pontualidade é exclusiva** (culto 2 ou aula 1). Lançar duas vezes o mesmo critério ⇒ `CRITERIO_DUPLICADO` (mostre como aviso).
- **Visitantes.** Registrar uma visita credita dracmas a quem trouxe **uma vez por trimestre** (`creditouDracmas` diz se creditou; avise quando não). Na 3ª visita no trimestre surge uma **decisão pendente** (aprovar cria o aluno; manter encerra sem conta).
- **Dracmas extras.** Extra e desafio exigem `valor ≥ 1` e motivo. **Extras** de quem está no top 3 têm teto no trimestre (`extrasRestantes`; consulte antes de enviar e mostre o limite). **Remoção** nunca passa do saldo (`SALDO_INSUFICIENTE`). Saldo inicial é lançado uma vez (`SALDO_INICIAL_JA_LANCADO` ⇒ peça confirmação e reenvie com `confirmar: true`).
- **Rankings.** `posicao = null` e `inativo = true` ⇒ aluno em cinza ao final, **sem número** (frequência baixa). Top 3 (`destaque`) com borda, número e medalha (nunca só cor). Desempate já vem resolvido; **não reordene**.
- **Desempenho e elegibilidade.** Frequência `null` ⇒ "n/d". A elegibilidade (≥ 80% e sem falta injustificada nas 3 últimas aulas) é sempre do **trimestre atual**; mostre o `motivoInelegivel`.
- **Calendário e trimestres.** Aula cancelada mantém o histórico (símbolo "✕"). Aula com registros não pode ser removida (`AULA_COM_REGISTROS`: sugira cancelar). Realocar só dentro do mesmo trimestre. **Encerrar** o trimestre apenas arquiva o resultado e pode ser **reaberto**; trimestre encerrado bloqueia lançamentos (`PERIODO_ENCERRADO`).
- **Justificativas.** O aluno justifica uma falta (`F`); o professor aceita (vira `FJ`) ou rejeita; após 3 rejeições o aluno não pode mais enviar (`JUSTIFICATIVA_LIMITE_REJEICOES`).
- **Aniversário.** No primeiro acesso do dia de um aluno, chame `POST /aniversario/resgatar`; se `resgatou`, mostre um cartão de parabéns com as dracmas e o versículo (se houver). É silencioso quando `resgatou = false`.
- **Produtos.** `situacaoPreco`: `COM_PRECO` mostra o preço em dracmas; `GRATUITO` mostra "Gratuito"; `EM_BREVE` mostra "Em breve". Produto digital exige `imagemUrl` ao cadastrar. O tipo não muda depois de criado. **Qualquer imagem que falhar ao carregar volta a um padrão** (iniciais ou ícone).

---

## 6. Telas

### 6.1 Princípios

- **Mobile-first** (360 px sem rolagem horizontal) e adaptável ao PC; alvo de toque **≥ 44 px**; fonte de campo 16 px (evita zoom no iOS).
- Todo dado vem do **servidor** via o cliente HTTP da seção 3, com cache simples (TanStack Query, se estiver disponível; senão `useEffect` + estado); toda tela tem os estados **carregando** (skeleton), **erro** (mensagem + "Tentar de novo"), **vazio** (texto orientando o próximo passo). Primeira chamada: indicador "Acordando o sistema…" se passar de 3 s.
- Erros tratados pelo **`codigo`** com os textos de `mensagens.ts` (6.5). Botões de ação ficam **desabilitados** durante o envio (evita duplo clique).
- Sessão: `accessToken` em memória; `refreshToken` em `sessionStorage` (seção 3). Ao carregar a página, se houver `refreshToken` guardado, chame `POST /auth/refresh` para restaurar a sessão. `401` em chamada: **uma** tentativa de refresh e repete; se falhar, vai ao login com o aviso "Sessão expirada".
- Aluno **não** vê dados do professor, e vice-versa; o guarda de rota é só conveniência.

### 6.2 Rotas e navegação

| Rota | Tela | Acesso | Conteúdo |
| :-- | :-- | :-- | :-- |
| `/entrar` | **UI-01 Login** | Público | usuário e senha; link "Entrar como convidado" leva a `/ranking`; mensagem de bloqueio com minutos restantes |
| `/trocar-senha` | **UI-02 Troca de senha** | Autenticado | senha atual, nova, confirmação; obrigatória no primeiro acesso (redireciona tudo para cá enquanto `deveTrocarSenha`) |
| `/ranking` | **UI-03 Rankings** | Público | abas **Dracmas / Desempenho**; filtro **Geral / Trimestre atual**; lista com posição, foto (ou iniciais), `nomeUsuario`, valor; top 3 com borda de 3 px + medalha + número; inativo em cinza com "?? dracmas"; toque na linha abre `/perfil/:id` (só logado) |
| `/loja` | **UI-04 Loja** | Público | saldo no topo (aluno); chips **Todos / Físico / Digital**; cartões com imagem, nome, preço (ou "Gratuito" / "Em breve"); aviso "A compra será liberada em breve"; **sem botão de compra** |
| `/calendario` | **UI-06 Calendário** | Público (ações só PROFESSOR) | ver 6.4 |
| `/desempenho` | **UI-09 Desempenho** (reduzido) | ALUNO | cartão de **saldo** (`font-display`) com link ao extrato; **frequência do trimestre** (%), **últimas 3 aulas** (P/F/FJ), aviso de elegibilidade (ex.: "Você tem falta sem justificativa nas 3 últimas aulas: isso impede o prêmio"), **pontos e posição**; link "Minhas faltas" |
| `/saldo` | **UI-08 Saldo e extrato** | ALUNO | saldo e extrato paginado com a origem de cada linha (ícone + texto + valor ±); vazio: "Você ainda não tem lançamentos" |
| `/faltas` | **UI-10 Minhas faltas** | ALUNO | lista de faltas `F`; botão "Justificar" abre diálogo com contador de 5.000 caracteres; mostra `PENDENTE`, `REJEITADA` (com tentativas restantes) e `ACEITA`; após 3 rejeições: "Procure o professor pelo WhatsApp" |
| `/perfil` | **UI-13 Perfil** | Autenticado | foto (por URL), bio, `nomeUsuario`, trocar senha, sessões (**Sair deste aparelho** / **Sair de todos**) |
| `/perfil/:alunoId` | **UI-14 Perfil de colega** | Autenticado | `nomeUsuario`, foto, bio, posições |
| modal | **UI-07 Aniversário** | ALUNO | no primeiro acesso do dia chame `POST /aniversario/resgatar` (guarde a data da última chamada em `sessionStorage`); se `resgatou`, mostre versículo e "+N dracmas" |
| `/painel` | **UI-16 Painel** | PROFESSOR | cartões com contagens (do `totalElements`/tamanho): justificativas pendentes, decisões de visitantes, próxima aula; atalhos |
| `/alunos` | **UI-17 Alunos** | PROFESSOR | lista com busca e filtro ativo/inativo; "Novo aluno"; ações por linha: editar, **nova senha temporária**, **encerrar sessões**, remover foto, **desativar/reativar**; link para a ficha |
| `/alunos/:id` | **UI-18 Ficha** (reduzida) | PROFESSOR | dados, saldo, extrato, frequências com justificativas, desempenho reduzido |
| `/aulas/lancar` | **UI-19 Lançamento da aula** | PROFESSOR | ver 6.3 |
| `/visitantes` | **UI-20 Visitantes** | PROFESSOR | registrar visita (aula, aluno que trouxe, visitante novo ou existente, convertido), lista com visitas e **alterar convertido**, **decisões pendentes** com "Aprovar como aluno" (abre o formulário de aluno com o nome preenchido) e "Manter visitante" |
| `/dracmas` | **UI-21 Dracmas** | PROFESSOR | escolher aluno; **Extra/Desafio** (mostra extras restantes se top 3); **Saldo inicial**; **Ajuste (crédito)**; **Remoção**; mensagens de limite e saldo |
| `/justificativas` | **UI-22 Justificativas** | PROFESSOR | cards pendentes com texto, aluno, aula, rejeições; **Aceitar** / **Rejeitar** |
| `/periodos` | **UI-23 Períodos** | PROFESSOR | lista de trimestres e semestres derivados; criar; editar datas (mostra o efeito no vizinho); **Encerrar** (confirma) e **Reabrir** |
| `/premiacao` | **UI-24 Premiação e histórico** | PROFESSOR | escolher trimestre; top 3 elegíveis destacados; tabela do ranking com frequência, elegibilidade e motivo; trimestres encerrados mostram o arquivo |
| `/produtos` | **UI-25 Produtos** | PROFESSOR | lista (inclui inativos), criar/editar (nome, tipo, preço vazio = "em breve", 0 = gratuito, URL da imagem; digital exige imagem), desativar |
| `/caixa` | **UI-15 Caixa de entrada** | Autenticado | **opcional** (fatia F9) |
| `/auditoria` | **UI-31 Auditoria** | PROFESSOR | **opcional**: tabela do log com filtros |
| qualquer | **UI-32 Estados globais** | — | acesso negado, sessão expirada, "acordando", erro de rede, 404 |

**Navegação:**
- **Convidado:** barra inferior **Ranking · Loja · Entrar**; calendário por ícone no cabeçalho.
- **Aluno:** barra inferior (64 px + área segura) com 4 abas: **Ranking · Desempenho · Loja · Perfil**; cabeçalho com **Calendário** (e **Caixa** se existir).
- **Professor:** menu lateral no PC e gaveta no celular, agrupado: **Painel**; **Aula** (Calendário, Lançar aula, Visitantes); **Alunos** (Lista, Dracmas, Justificativas); **Trimestre** (Períodos, Premiação); **Loja** (Produtos); **Auditoria**.
- Após o login: aluno → `/desempenho`; professor → `/painel`.

### 6.3 Lançamento da aula (UI-19), a tela principal do professor

```
+--------------------------------------+
| [<] Lançar aula   EBD · dom 20/12    |
| Aula: [EBD 20/12 v]                  |
| [Marcar todos P] [Repetir critérios da aula anterior]|
+--------------------------------------+
| Buscar: [______________]  P:14 F:3 -- |
+--------------------------------------+
| pedro.silva                          |
|  ( P )  ( F )  ( FJ )                |
|  [Bíblia 4] [Perguntas 3] [Interação 3]|
|  [Pontual: culto 2 | aula 1] [Aula 6] |
+--------------------------------------+
| ... (um cartão por aluno ativo)      |
+--------------------------------------+
| [Visitante da aula]                  |
| Resumo: 14 P · 3 F · 1 FJ · 62 dracmas|
| [ Salvar frequência ]  [ Salvar critérios ]|
+--------------------------------------+
```

- Escolher a aula: lista de `GET /aulas?de&ate` (padrão: a aula de hoje ou a mais próxima passada). Carrega `GET /aulas/{id}/frequencias`.
- **Situação primeiro**: os botões de critério só ficam habilitados para quem está **P** (na tela, mesmo antes de salvar). "Marcar todos P" preenche o rascunho. **Pontualidade** é exclusiva (culto 2 ou aula 1).
- **"Salvar frequência"** → `PUT /aulas/{id}/frequencias` (envie **só os alunos que mudaram**). Ao trocar `P` por `F`/`FJ`, avise: "A presença e os critérios deste aluno serão retirados". Se vier `SALDO_INSUFICIENTE`, ofereça **"Corrigir sem ajuste e remover dracmas à parte"** (reenvia com `semAjusteDeDracmas: true`).
- **"Salvar critérios"** → `POST /aulas/{id}/criterios` (**só** critérios novos marcados no rascunho; os já lançados aparecem marcados e bloqueados). `CRITERIO_DUPLICADO` vira aviso, não erro.
- **"Repetir critérios da aula anterior"** → `GET /aulas/{id}/criterios/anterior`; copia para o **rascunho** só dos alunos `P` hoje; mostra "Copiado da aula de DD/MM: N alunos; M ausentes hoje ficaram de fora". Nada é gravado até "Salvar critérios".
- O **resumo fixo no rodapé** soma `P/F/FJ` e as dracmas do rascunho. A tela guarda o rascunho e **avisa ao sair sem salvar**.
- Se a aula salva é a marcada como **última do trimestre**, depois de salvar pergunte: "Quer encerrar o trimestre agora?" (leva a `/periodos`).
- **PC:** tabela com uma linha por aluno e os critérios em colunas.

### 6.4 Calendário (UI-06)

```
+--------------------------------------+
| [<]   Dezembro 2026   [>]   [Gerar aulas]*|
+--------------------------------------+
| D   S   T   Q   Q   S   S            |
| 6●  7   8▲  9   10  11  12◆          |
| ...                                  |
+--------------------------------------+
| ● EBD   ▲ Doutrina   ◆ Evento   ✕ Cancelada|
| Dia 20: EBD   [Cancelar] [Realocar] [Lançar aula]*|
|        Evento: Passeio da juventude  |
+--------------------------------------+
```
(\* só professor)

- `GET /calendario?mes=`. Tocar no dia abre um painel com a aula e os eventos; o professor **cria aula** (EBD/Doutrina) ou **evento** no dia vazio, e usa **Cancelar** (pede confirmação), **Realocar** (escolhe nova data), **Marcar como última do trimestre**, **Remover** (só sem registros; senão mostra `AULA_COM_REGISTROS`) e **Lançar aula** (leva à 6.3). Aula cancelada mostra "✕" e "Cancelada". Aluno e convidado: painel só leitura. A cor do evento, se houver, tinge o marcador. Os marcadores nunca dependem **só** da cor (símbolo + texto).
- **PC:** o painel do dia fica ao lado do mês.

### 6.5 Mensagens (UX writing) em `mensagens.ts`

Um único arquivo `src/mensagens.ts` com `codigo → texto` em português; o servidor devolve o `codigo` e eventuais `detalhes` (use `{chave}` nos textos). Tom: curto, direto, sem culpar. Exemplos obrigatórios:

| `codigo` | Texto |
| :-- | :-- |
| `CREDENCIAIS_INVALIDAS` | Usuário ou senha incorretos. |
| `CONTA_BLOQUEADA` | Muitas tentativas. Tente de novo em {minutosRestantes} minutos. |
| `TROCA_SENHA_OBRIGATORIA` | Defina uma nova senha para continuar. |
| `SESSAO_REVOGADA` / `TOKEN_EXPIRADO` | Sua sessão expirou. Entre de novo. |
| `SEM_PERMISSAO` | Você não tem acesso a esta área. |
| `NOME_USUARIO_EM_USO` | Esse nome de usuário já está em uso. |
| `AULA_DUPLICADA` | Já existe uma aula deste tipo nesta data. |
| `AULA_COM_REGISTROS` | Esta aula já tem registros e não pode ser removida. Cancele-a. |
| `AULA_PASSADA` | Aula que já passou não muda de data. |
| `SEM_PERIODO_PARA_DATA` | Essa data não está em nenhum trimestre cadastrado. |
| `PERIODO_ENCERRADO` | Este trimestre está encerrado. Reabra-o para lançar. |
| `PERIODO_NAO_CONTIGUO` | O trimestre precisa começar no dia seguinte ao fim do anterior. |
| `ALUNO_NAO_PRESENTE` | Só quem está presente (P) recebe critérios. |
| `CRITERIO_DUPLICADO` | Este critério já foi lançado para o aluno nesta aula. |
| `LIMITE_EXTRAS_EXCEDIDO` | Este aluno está no top 3 e só pode receber mais {extrasRestantes} dracmas extras neste trimestre. |
| `SALDO_INSUFICIENTE` | O saldo do aluno ({saldo}) não cobre esse valor. |
| `SALDO_INICIAL_JA_LANCADO` | Este aluno já tem saldo inicial. Confirme para lançar outro. |
| `VISITA_DUPLICADA` | Este visitante já foi registrado nesta aula. |
| `JUSTIFICATIVA_LIMITE_REJEICOES` | Você chegou ao limite de tentativas. Fale com o professor. |
| `JUSTIFICATIVA_JA_DECIDIDA` | Esta justificativa já foi decidida. |
| `VALIDACAO` | Confira os campos destacados. |
| `ERRO_INTERNO` | Algo deu errado. Tente de novo em instantes. |

Sucessos: "Aluno cadastrado", "Frequência salva", "Critérios lançados: +N dracmas", "Dracmas concedidas", "Justificativa enviada".

---


## 7. Design system

### 7.1 Tokens e tema

- Cores da marca: **Azul Profundo `#003366`** (primária), **Verde Escuro `#006633`** (secundária), **Cinza Ardósia `#333333`** (texto), **Off-white `#F5F5F0`** (fundo). A seção 7.4 traz as variáveis CSS do tema claro e do escuro. O tema escuro vale por `prefers-color-scheme: dark` (S5). Se usar Tailwind, aponte as cores do tema para essas variáveis (`primary: 'var(--color-primary)'` …); caso contrário, use as variáveis CSS direto.
- Tipografia **Montserrat** (400, 500, 600, 700) (pelo pacote `@fontsource/montserrat` ou pelo Google Fonts, o que o projeto permitir). Escala: `display 32/700` (saldo), `h1 26/700`, `h2 20/600`, `h3 16/600`, `body 16/400`, `body-sm 14/400`, `caption 12/500`, botão `15/600`; **números** (dracmas, pontos, posições) com `tabular-nums`.
- Espaçamento `4 / 8 / 16 / 24 / 32 / 48 px`. Raios: campos e selos 4, botões e cartões de produto 8, cartões de ranking, modais e painel de saldo 16, avatar e chips `full`. Largura máxima do conteúdo no PC: 1280 px; margens laterais 16 (celular), 24 (tablet), 32 (PC).
- **Contraste e cor:** nada se comunica **só** por cor (top 3 = borda + número + medalha; status = ícone + texto). Foco visível (`--color-focus`) em tudo que é clicável.

### 7.2 Componentes (pasta própria, `PascalCase`, com estados normal/erro/vazio/carregando)

`Button` (primário, secundário, perigo, desabilitado, carregando), `TextField`/`PasswordField`/`TextArea` (rótulo sempre visível, erro abaixo), `Select`, `Chips` (filtros), `Tabs` (Radix), `Dialog` (Radix; confirmações), `Toast`, `Skeleton`, `EmptyState`, `Avatar` (foto por URL; falha de carga ⇒ iniciais), `RankingRow` (posição, avatar, nome, valor, destaque top 3, inativo cinza), `StatusBadge` (`P`, `F`, `FJ`, `PENDENTE`, `ACEITA`, `REJEITADA`, `EM_BREVE`, `GRATUITO`), `ProductCard`, `MonthCalendar`, `DayPanel`, `StudentAttendanceCard` (situação + critérios), `ExtratoItem`, `BottomNav`, `SideMenu`, `PageHeader`.

### 7.3 Imagens

Qualquer `<img>` que falhar volta à imagem padrão (avatar com iniciais; produto com ícone). Sem upload no MVP (S1).

### 7.4 Tokens CSS (`src/design-system/tokens.css`)

Importe este arquivo uma vez no ponto de entrada da aplicação e aponte o tema do Tailwind para estas variáveis. No bloco `@media (prefers-color-scheme: dark)`, repita **os mesmos valores** do bloco `[data-theme="dark"]` (copie-os), de modo que o tema escuro valha pela preferência do sistema.

```css
/* tokens.css — tema claro (padrão) */
:root {
  --color-primary: #003366; /* Marca: Azul Profundo */
  --color-primary-dark: #002244;
  --color-secondary: #006633; /* Marca: Verde Escuro */
  --color-text: #333333; /* Marca: Cinza Ardósia */
  --color-text-muted: #595954;
  --color-bg: #f5f5f0; /* Marca: Off-white */
  --color-surface: #ffffff;
  --color-surface-muted: #e4e4de;
  --color-border: #cfcfc8;
  --color-border-input: #767670;
  --color-success: #006633;
  --color-warning: #8a5a00;
  --color-error: #b3261e;
  --color-info: #0b5cad;
  --color-panel: #003366;
  --color-focus: #0b5cad;
  --color-rank-gold: #a67c00;
  --color-rank-silver: #6b7280;
  --color-rank-bronze: #b45309;
  --gradient-brand: linear-gradient(135deg, #003366 0%, #006633 100%);

  --font-family:
    "Montserrat", system-ui, -apple-system, "Segoe UI", Roboto, Arial,
    sans-serif;
  --font-display: 700 2rem/1.1 var(--font-family);
  --font-h1: 700 1.625rem/1.2 var(--font-family);
  --font-h2: 600 1.25rem/1.3 var(--font-family);
  --font-h3: 600 1rem/1.35 var(--font-family);
  --font-body: 400 1rem/1.5 var(--font-family);
  --font-body-sm: 400 0.875rem/1.45 var(--font-family);
  --font-caption: 500 0.75rem/1.4 var(--font-family);

  --space-xxs: 0.25rem;
  --space-xs: 0.5rem;
  --space-sm: 1rem;
  --space-md: 1.5rem;
  --space-lg: 2rem;
  --space-xl: 3rem;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;
  --radius-full: 9999px;
  --shadow-sm: 0 1px 2px rgba(51, 51, 51, 0.1);
  --shadow-md: 0 4px 12px rgba(51, 51, 51, 0.12);
  --shadow-lg: 0 12px 32px rgba(51, 51, 51, 0.18);
  --touch-target: 44px;
}

/* tema escuro: explícito ou pela preferência do sistema, se o usuário não escolheu */
:root[data-theme="dark"] {
  --color-primary: #7fb2e5;
  --color-primary-dark: #9cc4ec;
  --color-secondary: #5fc48a;
  --color-text: #f5f5f0;
  --color-text-muted: #b8c0c8;
  --color-bg: #16191d;
  --color-surface: #20252a;
  --color-surface-muted: #2e343a;
  --color-border: #3a4148;
  --color-border-input: #8a939c;
  --color-success: #5fc48a;
  --color-warning: #e6b84c;
  --color-error: #ff8a80;
  --color-info: #7fb2e5;
  --color-panel: #14283d;
  --color-focus: #7fb2e5;
  --color-rank-gold: #d4af37;
  --color-rank-silver: #a8b0b8;
  --color-rank-bronze: #e08a4a;
  --shadow-sm: none;
  --shadow-md: none;
  --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.5);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme]) {
    /* mesmos valores do bloco [data-theme="dark"] */
  }
}
```

---

## 8. Modo simulado (opcional, para trabalhar antes de o back-end estar pronto)

Com `VITE_USAR_MOCK=true`, o cliente HTTP **não** chama a rede: devolve **fixtures tipadas** (`src/api/mock/`) com **os mesmos formatos da seção 4** (incluindo `Pagina<T>`, `ErroApi`, ranking com `inativo`, frequências por aula). Requisitos:

- Fixtures pequenas e realistas (1 professor, 6 alunos, 1 trimestre, 4 aulas, 5 critérios, 3 produtos), **sem dados reais de ninguém**.
- Simular alguns erros do catálogo (`CRITERIO_DUPLICADO`, `SALDO_INSUFICIENTE`, `CONTA_BLOQUEADA`) para testar as mensagens.
- Login simulado: `prof` / `qualquer` (professor), `ana` / `qualquer` (aluno).
- O modo simulado **não é segurança** e **sai de produção** (F10).

---

## 9. Plano de implementação em fatias (13/12 a 24/12/2026)

Cada fatia termina com **telas funcionando na pré-visualização, contra a API real (ou o modo simulado) e exportadas para o GitHub**. A coluna "Depende do back-end" diz qual fatia do back-end (documento irmão) já precisa estar **publicada**. Se ainda não estiver, use o modo simulado e troque depois.

| Dia | Fatia | O que construir | Depende do back-end |
| :-- | :-- | :-- | :-- |
| 13 | **F0. Base** | projeto, `config.ts`, cliente HTTP, `mensagens.ts`, tokens CSS, componentes base, modo simulado, layout com navegação por perfil | — |
| 13–14 | **F1. Acesso** | UI-01 login, UI-02 troca de senha, sessão e refresh, convidado, sair | B1 |
| 14 | **F2. Alunos** | lista, cadastro, ficha, editar, desativar, senha temporária, encerrar sessões, foto por URL, perfil próprio | B2 |
| 15 | **F3. Calendário** | UI-06 mês e painel do dia, criar/cancelar/realocar/remover, eventos, trimestres | B3 |
| 16 | **F4. Lançar aula** | UI-19 (frequência, critérios, repetir da aula anterior) | B4 |
| 17 | **F5. Visitantes e dracmas** | registrar visita, decisões da 3ª visita, extras/desafio, saldo inicial, ajustes, remoções, extrato | B5 |
| 18 | **F6. Rankings e desempenho** | UI-03 rankings, perfil público, desempenho reduzido e elegibilidade | B6 |
| 19 | **F7. Encerrar trimestre** | encerrar, reabrir, resultado e premiados | B7 |
| 20 | **F8. Justificativas e produtos** | justificativa do aluno, fila do professor, catálogo e cadastro de produtos | B8 |
| 21 | **F9. Extras** | cartão de aniversário, versículos, caixa de notificações e auditoria (opcionais) | B9 |
| 22 | **F10. Produção** | trocar `API_BASE_URL`, revisar telas nos 3 perfis, acessibilidade e partida a frio, publicar | B10 |
| 23–24 | **Folga** | correções | — |

Se atrasar, **corte nesta ordem:** notificações e auditoria → aniversário → versículos. **Nunca corte:** login, lançar aula, rankings, extrato.

### 9.1 Prompts por fatia (cole o da fatia + as seções indicadas)

**F0 — Base** (cole as seções 2, 3, 7 e o `mensagens.ts` da 6.5)
> Crie a base da SPA: `src/config.ts` (como na seção 2), `src/api/cliente.ts` (conforme a seção 3: Bearer, timeout 90 s, "Acordando o sistema…", erro tipado com `codigo`, refresh serializado), `src/api/tipos.ts` (cole os tipos da seção 4.5), `src/mensagens.ts` (cole a tabela da 6.5 com `{chave}` para detalhes), `src/design-system/tokens.css` (seção 7.4) e os componentes base da 7.2 (Button, TextField, Dialog, Toast, Skeleton, EmptyState, Avatar com fallback de iniciais, StatusBadge). Crie também o layout com `BottomNav` (celular) e `SideMenu` (PC) que muda por perfil (convidado, aluno, professor). Implemente o **modo simulado** da seção 8 (fixtures tipadas e `USAR_MOCK`). Nada de Firebase nem Gemini.

**F1 — Acesso** (seções 3, 4.3 e as telas UI-01 e UI-02 da 6.2)
> Implemente as telas UI-01 (login, com bloqueio e minutos restantes, e "Entrar como convidado") e UI-02 (troca de senha: atual, nova, confirmação; 8 a 72 caracteres; diferente da atual). Use `POST /auth/login`, `/auth/refresh`, `/auth/logout` e `/auth/trocar-senha` exatamente como na 4.3, guarde o `refreshToken` em `sessionStorage` e o `accessToken` em memória, e redirecione tudo para `/trocar-senha` enquanto `deveTrocarSenha` for verdadeiro. Restaure a sessão ao abrir o app.

**F2 — Alunos** (6.2, linhas dos alunos, e 4.4 "Perfil e alunos")
> Implemente as telas do professor para alunos: lista paginada com busca (`q`) e filtro de ativos, cadastro (`POST /alunos`, validando `nomeUsuario`), ficha e edição, desativar/reativar, definir nova senha temporária, encerrar sessões e remover foto; e o perfil próprio (`GET/PATCH /me`, `fotoUrl` por URL `https://`, `bio` ≤ 300). Sem upload de arquivo.

**F3 — Calendário** (6.4, 4.4 "Calendário, trimestres, aulas, eventos")
> Implemente o calendário mensal (UI-06) conforme o wireframe da 6.4, com `GET /calendario?mes=`. Para o professor: criar aula (EBD/Doutrina) ou evento, cancelar (com confirmação), realocar, marcar última do trimestre, remover, e a tela de trimestres (listar, criar, editar datas). Símbolo e texto além da cor.

**F4 — Lançar aula** (6.3 inteira e 4.4 "Frequência, critérios…")
> Implemente a tela UI-19 de **Lançamento da aula** exatamente como a 6.3: escolha da aula, cartões por aluno com P/F/FJ e botões de critério (habilitados só para P), pontualidade exclusiva, "Marcar todos P", "Repetir critérios da aula anterior", resumo fixo no rodapé, rascunho com aviso ao sair, "Salvar frequência" (só os que mudaram) e "Salvar critérios" (só os novos). Trate `SALDO_INSUFICIENTE` com a opção "Corrigir sem ajuste…" e `CRITERIO_DUPLICADO` como aviso. No PC, tabela.

**F5 — Visitantes e dracmas** (seção 5 e 4.4 "Frequência…visitantes" e "Dracmas")
> Implemente: botão "Visitante da aula" (buscar/cadastrar visitante e `POST /visitas`, avisando se não creditou); lista de decisões da 3ª visita (aprovar com o formulário de aluno, ou manter); na ficha do aluno: saldo, extrato paginado, conceder extra/desafio (consultando `extras-restantes`), saldo inicial, ajuste e remoção, todos com confirmação e mensagens da 6.5.

**F6 — Rankings** (UI-03 da 6.2, seção 5 "Rankings", 4.4 "Rankings e desempenho")
> Implemente UI-03: abas Dracmas/Desempenho, filtro Geral/Trimestre atual, `RankingRow` com top 3 destacado (borda, número e medalha) e inativos em cinza sem posição; perfil público do colega (`GET /perfis/{id}`); e a tela de desempenho reduzido com frequência (n/d), elegibilidade e motivo.

**F7 — Encerrar trimestre** (4.4 "periodos")
> Implemente "Encerrar trimestre" (com a pergunta ao salvar a última aula), "Reabrir" e a tela de resultado com os premiados e inelegíveis (exiba o que a API devolver).

**F8 — Justificativas e produtos** (6.2 e 4.4)
> Implemente: o aluno justifica uma falta; a fila do professor (aceitar/rejeitar) e o limite de 3 rejeições; o catálogo de produtos (com `situacaoPreco`, aviso "A compra será liberada em breve" e imagem com fallback) e o cadastro/edição do professor (tipo não editável; digital exige `imagemUrl`).

**F9 — Extras (opcional)** 
> Não existe `POST /aniversario/resgatar` na API: **ignore o aniversário**. Implemente só a tela de versículos do professor (lista simples e carga em lote) e, se quiser, a caixa de notificações e a tela de auditoria, usando os formatos do adendo 4.0.

**F10 — Produção**
> Revise todas as telas nos três perfis, em 360 px e no PC; confirme foco visível, alvos de toque ≥ 44 px, estados de carregando/erro/vazio e a mensagem "Acordando o sistema…". Aponte `API_BASE_URL` para a API de produção e **desligue o modo simulado**. Garanta que nenhum token apareça em log ou URL.

### 9.2 Checklist de aceite do front-end

- [ ] Nenhuma tela chama `fetch` fora do cliente; nenhuma URL de API fora de `config.ts`.
- [ ] Sem Firebase, Gemini ou lógica de negócio em servidor Node; sem chaves no código.
- [ ] `accessToken` só em memória; `refreshToken` só em `sessionStorage`; nada em `localStorage` nem em log.
- [ ] Aluno e convidado não veem telas nem botões do professor; as rotas redirecionam.
- [ ] Rankings e perfis públicos não mostram o `nome` cadastrado.
- [ ] Todos os `codigo` do catálogo (4.2) têm texto em `mensagens.ts`; erro desconhecido cai em mensagem genérica.
- [ ] Todo botão de envio fica desabilitado enquanto envia; todas as telas têm carregando, erro e vazio.
- [ ] Modo simulado desligado em produção.

---

## 10. Pendências e "Pedidos ao back-end"

| # | Pendência | Efeito |
| :-- | :-- | :-- |
| 1 | **URL pública da API** (Render) ainda não existe até a fatia B0 do back-end. | Trabalhe com o modo simulado e troque `API_BASE_URL`. |
| 2 | **Origem do AI Studio** (pré-visualização e publicação) precisa estar em `CORS_ORIGENS` no back-end. | Se o navegador mostrar "blocked by CORS policy… origin X", **envie X ao Autor** para ele repassar ao back-end. |
| 3 | Formato exato do resultado do trimestre e de algumas respostas listadas só por campos. | Exiba o que vier; registre dúvidas abaixo. |
| 4 | Serviço de imagens ainda **A DEFINIR**: no MVP toda imagem é URL. | Quando houver upload, as telas de foto e produto ganham um seletor de arquivo. |
| 5 | Refresh token em `sessionStorage` (XSS) é aceito no MVP. | Trocar por cookie quando front e API estiverem na mesma origem. |

**Pedidos ao back-end** (preencha durante o trabalho; o Autor repassa ao Claude Code):

| Data | Fatia | Pedido |
| :-- | :-- | :-- |
| | | |

---

