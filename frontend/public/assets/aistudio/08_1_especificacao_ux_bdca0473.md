# EBD 2.0

**Versão do documento:** 1.2 \| **Data:** 11/12/2026  
**Documento:** Especificação de UX & Design de Interface  
*Documento complementar a Personas & Jornadas (02 v1.2), Requisitos (03 v2.6), Estórias (04 v2.1), Infra (05 v3.4), Modelagem (06 v3.0) e Design de API (07 v3.0). Alimenta a Especificação de UI (08\_2) e a Estratégia de Testes (09, casos E2E de interface). Substitui a v1.1 (05/11/2026).*

---

## Equipe de desenvolvimento

- **Desenvolvedor, Product Owner e Professor (único usuário professor):** Valdir Zeferino Lourenço da Luz

---

> **Fontes:** **02** \= `02_personas_jornadas.md` v1.2; **03** \= `03_analise_requisitos.md` v2.6; **04** \= `04_estorias_backlog.md` v2.1; **05** \= `05_planejamento_infra.md` v3.4; **06** \= `06_modelagem_dados.md` v3.0; **07** \= `07_design_api.md` v3.0; **Wire.** \= wireframe dos protótipos do aluno, anexado em 05/11/2026 (telas Ranking, Desempenho, Materiais, Loja, Perfil, aviso de dracmas e barra inferior); **Aut.** \= esclarecimentos do Autor. O wireframe cobre **só as telas do aluno**. As telas do professor e do convidado não têm wireframe e seguem como **\[PROPOSTA\]**, já aprovadas pelo Autor. Itens sem fonte são **\[SUPOSIÇÃO\]**; onde falta informação, está escrito **A DEFINIR**.

> **Personas principais:** P-01 Aluno, P-02 Professor e P-03 Convidado (02). **Níveis de acesso:** Público (convidado, sem login), Aluno (`ALUNO`) e Professor (`PROFESSOR`), conforme 07 §3.

> **O que mudou na v1.2 (alinhamento ao 07 v3.0, 06 v3.0 e 03 v2.6):**

> - **Carrinho com vários itens (Aut.):** a Loja (UI-04) ganha o carrinho; a confirmação (UI-11) mostra os itens e o total e faz uma só compra. Carrinho com produto físico e digital vira **2 pedidos \[PROPOSTA\]**, e a tela avisa. Meus pedidos (UI-12) e Pedidos do professor (UI-26) mostram os itens; cancelar vale para o **pedido inteiro**. Fluxos 3.3 e 3.4 e wireframes 6.3 e 6.9 atualizados.  
> - **Imagens por URL (Aut.):** a SPA reduz a imagem, envia por `POST /imagens` ou `PUT /me/foto` e recebe a URL; some `GET /imagens/{id}`. Nova mensagem para o serviço de imagens fora do ar (`ARMAZENAMENTO_INDISPONIVEL`). O serviço é **A DEFINIR** (05, ADR-003). O background é a imagem do produto digital (UI-25).  
> - **Badge removível (RF-019):** UI-27 e a ficha do aluno (UI-18) ganham "Remover badge"; o badge removido some do perfil e não volta sozinho.  
> - **Saldo nunca negativo (03 v2.5):** a remoção de dracmas (UI-21) é limitada ao saldo; ajustes e remoções não mexem nos pontos (03 v2.6).  
> - **Telas e ações novas do 03 v2.5/v2.6:** desativar e reativar aluno (UI-17), reabrir trimestre, marcar a última aula e trimestres contíguos (UI-23, UI-06), parâmetros editáveis (UI-30), `/health/ready` (UI-32). "Repetir critérios da aula anterior" passa a usar `GET /aulas/{id}/criterios/anterior`.  
> - Mensagens da seção 7 revisadas (`NOME_USUARIO_EM_USO`, `AULA_PASSADA`, `PERIODO_NAO_CONTIGUO` e demais códigos do 07 §6); a seção 9 e as Pendências foram refeitas.

> **O que mudou na v1.1:**

> - **Wireframe do Autor adotado** como base das telas do aluno: barra inferior de 5 abas (Ranking, Desempenho, Materiais, Loja, Perfil), seletor claro/escuro no topo de todas as telas, painel escuro de resumo no Desempenho, saldo no topo da Loja, perfil com câmera, bio e badges. A conferência item a item está na seção 5.1.  
> - **Tela "Início do aluno" removida.** Não existe no wireframe. O ID `UI-07` passa a ser o modal do presente de aniversário; saldo, frequência e elegibilidade ficam no cabeçalho do Desempenho (UI-09) e na Loja (UI-04). Os demais IDs `UI-NN` não mudaram.  
> - **Atalho "Repetir critérios da aula anterior"** no lançamento da aula (UI-19), pedido pelo Autor. Não exige endpoint novo (seção 3.2 e wireframe 6.1). Exige uma estória nova no 04 (Pendências).  
> - Mensagens novas na seção 7 (repetir critérios, aluno inativo), fluxos 3.1, 3.2 e 3.6 atualizados e seção 9 refeita.  
> - Decisões do Autor incorporadas: as telas e textos **\[PROPOSTA\]** da v1.0 foram aprovados; os itens "faça como achar melhor" viraram decisões na seção Pendências.

## 1\. Introdução e Visão Geral de UX

O foco do design é dar ao **aluno** (P-01, 12 a 18 anos, predominantemente em celular) clareza imediata sobre quanto tem, de onde vieram as dracmas, onde está nos dois rankings e o que pode comprar. Ao **professor** (P-02, PC e celular, com agenda cheia), dá agilidade para lançar a aula sem depender da memória. Ao **convidado** (P-03), dá uma consulta aberta da dinâmica, sem cadastro.

Princípios de design:

- **Mobile-first (RNF-010):** todas as telas funcionam a partir de 360 px, sem rolagem horizontal. No PC, o mesmo conteúdo se expande em mais colunas, sem perder funções (US-047).  
- **Transparência (O-03):** todo número de dracmas mostra a origem a um toque de distância; todo bloqueio (loja, justificativa, limite de extras) explica o motivo e diz o que fazer.  
- **Agilidade do professor (O-05, RNF-010):** lançar frequência e critérios de 20 alunos em até 5 minutos, numa tela única, com atalhos em lote ("Marcar todos P" e "Repetir critérios da aula anterior").  
- **Privacidade (RNF-009, US-046):** telas públicas e de colegas mostram só nome de usuário, foto e background. O "Nome do aluno" dos wireframes é, nas telas públicas, o **nome de usuário**; o nome cadastrado aparece apenas ao próprio aluno e ao professor.  
- **Tema claro/escuro em todas as telas (Wire., RF-024):** o seletor fica no canto superior direito, inclusive para o convidado.  
- **Tolerância à partida a frio (05, ADR-001):** a primeira chamada pode levar 1 minuto ou mais. Toda tela tem estado de carregamento e a SPA explica a espera (UI-32).  
- **Prevenção de erro em ações financeiras:** compra com janela de confirmação, botão desabilitado após o primeiro clique e saldo visível (US-029, 07 §9).  
- **Acessibilidade formal (WCAG) fora desta versão** (RNF-010, US-071, Aut.). Mesmo assim, cor nunca é o único sinal de estado (texto e ícone acompanham; por exemplo, o ouro, a prata e o bronze do top 3 do wireframe levam também número e ícone) e os alvos de toque têm pelo menos 44 px. São boas práticas de custo baixo, sem compromisso de conformidade.

## 2\. Jornadas do Usuário (resumo)

| Jornada | Persona | Objetivo | Etapas |
| :---- | :---- | :---- | :---- |
| J-01 Participar da EBD, acompanhar e comprar com dracmas | P-01 | Ganhar dracmas, acompanhar o desempenho e comprar produtos | 1 Chegar à aula ➔ 2 Participar ➔ 3 Acompanhar ➔ 4 Justificar e estudar ➔ 5 Comprar |
| J-02 Registrar a aula, gerir as dracmas e atender pedidos | P-02 | Registrar frequência e critérios com agilidade e atender as compras | 1 Preparar ➔ 2 Registrar a aula ➔ 3 Dar dracmas e badges ➔ 4 Acompanhar e atender pedidos ➔ 5 Fechar trimestre e feira |
| J-03 Consultar a dinâmica sem login | P-03 | Ver rankings, produtos e materiais, sem criar conta | 1 Chegar ao sistema ➔ 2 Ver os rankings ➔ 3 Ver produtos e materiais |

*(detalhes de sentimento, dores e oportunidades: ver `02_personas_jornadas`)*

## 3\. Fluxos de Navegação

Apenas o caminho principal e as telas críticas. Cada fluxo cita as estórias e os endpoints do 07\.

### Fluxo 3.1 — Login e primeiro acesso (P-01, P-02)

- Início ➔ abre o endereço do sistema  
- Tela: UI-01 Login ➔ UI-02 Troca de senha (se temporária) ➔ UI-09 Desempenho (aluno, tela de entrada) ou UI-16 Painel (professor)  
- Decisão: credenciais válidas? ➔ Sim: segue \| Não: mensagem genérica; na 5ª falha, conta bloqueada por 30 min  
- Ação: `POST /auth/login` ➔ sessão criada; `POST /auth/trocar-senha` ➔ outras sessões encerradas; no primeiro acesso do dia, o aluno chama `POST /aniversario/resgatar` (UI-07 só se for o aniversário)  
- Erro: `CREDENCIAIS_INVALIDAS`, `CONTA_BLOQUEADA`  
- Estórias: US-002, US-003, US-020 \| Diagrama abaixo

```mermaid
flowchart TD
  I["Início"] --> T1["UI-01 Login"]
  T1 --> A["POST /auth/login"]
  A --> D{"Credenciais válidas?"}
  D -- Não --> E["Mensagem genérica; 5 falhas: bloqueio de 30 min"]
  E --> T1
  D -- Sim --> D2{"Senha temporária?"}
  D2 -- Sim --> T2["UI-02 Troca de senha obrigatória"]
  D2 -- Não --> D3{"Perfil"}
  T2 --> D3
  D3 -- Aluno --> B{"Aniversário e primeiro acesso do dia?"}
  B -- Sim --> M["UI-07 Modal: versículo e dracmas"]
  B -- Não --> T3["UI-09 Desempenho"]
  M --> T3
  D3 -- Professor --> T4["UI-16 Painel do professor"]
```

&nbsp;

### Fluxo 3.2 — Lançar a aula (P-02)

- Início ➔ UI-16 Painel ➔ UI-06 Calendário (confere a aula do dia; cria, cancela ou realoca, se preciso)  
- Tela: UI-19 Lançamento da aula ➔ UI-20 Visitantes (se houve visita)  
- Decisão: aula existe e está ativa? ➔ Sim: lança \| Não: cria no calendário  
- Atalhos (Aut.): "Marcar todos P" e **"Repetir critérios da aula anterior"** (`GET /aulas/{id}/criterios/anterior`), que preenche o rascunho dos presentes com os critérios da aula anterior do mesmo tipo; nada é gravado até o professor salvar  
- Ação: `PUT /aulas/{id}/frequencias` (lote atômico, presença credita 1 dracma) ➔ `POST /aulas/{id}/criterios` (lote) ➔ `POST /visitas`  
- Erro: `AULA_CANCELADA`, `ALUNO_NAO_PRESENTE`, `CRITERIO_DUPLICADO`, `SALDO_INSUFICIENTE` (correção de P para F), `PERIODO_ENCERRADO`  
- Estórias: US-008, US-009, US-010, US-013, US-014, US-073 (a criar no 04\) \| Diagrama abaixo

```mermaid
flowchart TD
  I["Início"] --> P["UI-16 Painel"]
  P --> C["UI-06 Calendário"]
  C --> D{"Aula do dia existe e está ativa?"}
  D -- Não --> N["Criar aula no dia ou gerar em lote: POST /aulas, POST /aulas/gerar"]
  N --> L
  D -- Sim --> L["UI-19 Lançamento da aula"]
  L --> F["Marcar P, F ou FJ: PUT /aulas/{id}/frequencias"]
  F --> R{"Usar Repetir critérios da aula anterior?"}
  R -- Sim --> RC["Rascunho preenchido só para os presentes; professor revisa"]
  R -- Não --> K
  RC --> K["Marcar ou ajustar critérios: POST /aulas/{id}/criterios"]
  K --> V{"Houve visitante?"}
  V -- Sim --> UV["UI-20 Visitantes: POST /visitas"]
  V -- Não --> Fim["Fim: alunos recebem aviso de dracmas"]
  UV --> Fim
```

&nbsp;

### Fluxo 3.3 — Comprar na loja (P-01)

- Início ➔ UI-04 Loja (adiciona itens ao carrinho) ➔ UI-11 Confirmar compra (itens e total) ➔ UI-12 Meus pedidos  
- Decisão: total do carrinho é 0 (só gratuitos)? ➔ Sim: obtém sem regra de acesso \| Não: acesso liberado? ➔ Sim: saldo cobre o total? ➔ Sim: confirma  
- Ação: `GET /alunos/me/acesso-loja` ➔ `POST /pedidos` (`itens`: produto e quantidade; débito, pedidos, itens e extrato na mesma transação)  
- Regras do carrinho: cada produto aparece uma vez; digital sempre quantidade 1 e só se ainda não adquirido; **carrinho com físico e digital gera 2 pedidos** na mesma compra **\[PROPOSTA\]**, e a confirmação avisa antes  
- Erro: `LOJA_BLOQUEADA` (com motivo), `SALDO_INSUFICIENTE` (com o valor que falta), `PRODUTO_DIGITAL_JA_ADQUIRIDO`, `PRODUTO_INATIVO`  
- Estórias: US-027, US-028, US-029, US-030, US-048, US-068 \| Diagrama abaixo

```mermaid
flowchart TD
  I["Início"] --> L["UI-04 Loja: GET /produtos, GET /alunos/me/acesso-loja"]
  L --> K["Adiciona itens ao carrinho (digital: 1 unidade)"]
  K --> P{"Total do carrinho é 0?"}
  P -- Sim --> M["UI-11 Obter gratuitos, sem débito"]
  P -- Não --> A{"Acesso à loja liberado?"}
  A -- Não --> B["Aviso LOJA_BLOQUEADA com o motivo"]
  A -- Sim --> S{"Saldo cobre o total?"}
  S -- Não --> E["Aviso SALDO_INSUFICIENTE: faltam N dracmas"]
  S -- Sim --> M2["UI-11 Janela de confirmação: itens e total"]
  M --> C["POST /pedidos"]
  M2 --> C
  C --> T{"Tipos no carrinho"}
  T -- Só físico --> F["1 pedido FEITO; aviso ao professor"]
  T -- Só digital --> G["1 pedido CONCLUIDO; aplicado ao perfil"]
  T -- Físico e digital --> H["2 pedidos: um físico FEITO e um digital CONCLUIDO"]
  F --> O["UI-12 Meus pedidos"]
  G --> O
  H --> O
```

&nbsp;

### Fluxo 3.4 — Atender pedidos (P-02)

- Início ➔ UI-16 Painel (aviso de novo pedido) ➔ UI-26 Pedidos  
- Decisão: pedido está em qual status? ➔ FEITO: marcar comprado ou cancelar \| COMPRADO: marcar entregue  
- Ação: `GET /pedidos/consolidado` (soma das quantidades dos itens) ➔ `POST /pedidos/{id}/comprado` ➔ `POST /pedidos/{id}/entregue` (ou `/cancelar` o **pedido inteiro**, com estorno integral)  
- Erro: `PEDIDO_NAO_CANCELAVEL`, `PEDIDO_STATUS_INVALIDO`  
- Estórias: US-031, US-032, US-033

```mermaid
flowchart LR
  I["Aviso de novo pedido"] --> T["UI-26 Pedidos: consolidado por aluno"]
  T --> S{"Status"}
  S -- FEITO --> C["Marcar comprado: aluno notificado"]
  S -- FEITO --> X["Cancelar o pedido inteiro: estorno integral"]
  C --> E["Levar à EBD seguinte e marcar entregue"]
  E --> F["Fim"]
  X --> F
```

&nbsp;

### Fluxo 3.5 — Justificar falta e decidir (P-01, P-02)

- Início ➔ UI-10 Minhas faltas (aberta pelo card "Requisitos de frequência" do Desempenho) ➔ envia justificativa ➔ UI-22 Justificativas (professor) ➔ aceita ou rejeita ➔ aluno notificado (UI-15)  
- Decisão: aceita? ➔ Sim: F vira FJ e a loja é reavaliada \| Não: aluno pode reenviar, até 3 rejeições  
- Ação: `POST /frequencias/{id}/justificativas` ➔ `POST /justificativas/{id}/aceitar` ou `/rejeitar`  
- Erro: `JUSTIFICATIVA_NAO_PERMITIDA`, `JUSTIFICATIVA_LIMITE_REJEICOES` (revisão só por WhatsApp, fora do sistema), `JUSTIFICATIVA_JA_DECIDIDA`  
- Estórias: US-011, US-012

```mermaid
flowchart TD
  I["UI-10 Minhas faltas"] --> E["Escrever justificativa até 5.000 caracteres"]
  E --> P["Pendente: POST /frequencias/{id}/justificativas"]
  P --> J["UI-22 Justificativas: professor decide"]
  J --> D{"Decisão"}
  D -- Aceita --> A["F vira FJ; acesso à loja reavaliado"]
  D -- Rejeita --> R{"Rejeições menores que 3?"}
  R -- Sim --> I
  R -- Não --> W["Falta fica F; revisão só por WhatsApp"]
  A --> N["UI-15 Aluno notificado"]
  R --> N
```

&nbsp;

### Fluxo 3.6 — Acompanhar saldo, rankings e desempenho (P-01)

- Início ➔ UI-09 Desempenho (painel com saldo, frequência e últimas 3 aulas) ➔ UI-08 Saldo e extrato \| UI-10 Minhas faltas; barra inferior leva a UI-03 Rankings  
- Decisão: filtro de ranking (dracmas ou desempenho) e escopo (geral ou trimestre atual)  
- Ação: `GET /alunos/me/saldo`, `GET /alunos/me/extrato`, `GET /rankings/...?escopo=`, `GET /alunos/me/desempenho?escopo=`  
- Erro: sem lançamentos ➔ estado vazio com orientação  
- Estórias: US-019, US-021, US-022, US-024, US-034, US-035, US-064, US-065, US-067

```mermaid
flowchart TD
  I["UI-09 Desempenho: painel de resumo"] --> S["UI-08 Saldo e extrato por origem"]
  I --> F["UI-10 Minhas faltas"]
  I --> G{"Escopo"}
  G --> D1["Geral"]
  G --> D2["Trimestre atual: elegibilidade e badge"]
  I --> R["UI-03 Rankings pela barra inferior"]
  R --> Q{"Ranking e escopo"}
  Q --> R1["Dracmas: geral ou trimestre atual"]
  Q --> R2["Desempenho: trimestre atual ou geral"]
```

&nbsp;

### Fluxo 3.7 — Consultar como convidado (P-03)

- Início ➔ abre o endereço sem login ➔ UI-03 Rankings \| UI-04 Loja \| UI-05 Materiais \| UI-06 Calendário  
- Decisão: tenta ação restrita (comprar, ver perfil, estatísticas)? ➔ Sim: vai ao login (UI-01)  
- Ação: `GET /rankings/...`, `GET /produtos`, `GET /materiais`, `GET /calendario` (todos públicos)  
- Estórias: US-007

```mermaid
flowchart LR
  I["Abre o endereço"] --> H["UI-03 Rankings"]
  H --> L["UI-04 Loja: sem botão de compra"]
  H --> M["UI-05 Materiais"]
  H --> C["UI-06 Calendário"]
  L --> D{"Ação restrita?"}
  D -- Sim --> Lg["UI-01 Login"]
  D -- Não --> H
```

&nbsp;

### Fluxo 3.8 — Cadastrar trimestre, encerrar, reabrir e premiar (P-02)

- Início ➔ UI-23 Períodos ➔ cadastra início e fim (o início é o dia seguinte ao fim do anterior) ➔ EBDs dos domingos e doutrinas das terças criadas ➔ (a qualquer momento) encerra ➔ UI-24 Premiação e histórico  
- Semestre: não se cadastra; é derivado de dois trimestres seguidos e só aparece como informação (`GET /semestres`)  
- Encerrar antes do fim previsto é permitido (marcar a última aula da EBD ajuda a escolher a data); **reabrir** (`POST /periodos/{id}/reabrir`) descarta o resultado arquivado e o refaz no próximo encerramento; badges já concedidos ficam  
- Decisão: aluno do top 3 é elegível (80% de frequência e sem F nas 3 últimas EBDs)? ➔ Não: o prêmio passa ao próximo elegível  
- Ação: `POST /periodos` ➔ `POST /periodos/{id}/encerrar` ➔ `GET /periodos/{id}/resultado` ➔ `POST /periodos/{id}/reabrir`  
- Erro: `PERIODO_SOBREPOSTO`, `PERIODO_NAO_CONTIGUO`, `PERIODO_VIZINHO_COM_LANCAMENTOS`, `PERIODO_ENCERRADO`, `PERIODO_NAO_ENCERRADO`, `SEM_PERIODO_PARA_DATA`  
- Estórias: US-022, US-023, US-025, US-036, US-062

```mermaid
flowchart TD
  I["UI-23 Períodos"] --> N["Cadastrar início e fim: POST /periodos"]
  N --> A["Sistema cria as aulas padrão do intervalo"]
  A --> U["Trimestre em andamento"]
  U --> E["Encerrar a qualquer momento: POST /periodos/{id}/encerrar"]
  E --> B["Badges de fim de trimestre concedidos; resultado arquivado"]
  B --> P["UI-24 Premiação: top 3 elegíveis"]
  B --> R["Reabrir: POST /periodos/{id}/reabrir (descarta o resultado)"]
  R --> U
```

&nbsp;

### Fluxo 3.9 — Conceder dracmas extras e desafios (P-02)

- Início ➔ UI-21 Dracmas ➔ escolhe aluno, tipo (extra ou desafio), valor e motivo  
- Decisão: tipo extra para aluno do top 3 do ranking de dracmas geral? ➔ Sim: confere o limite de 20 por trimestre  
- Ação: `GET /alunos/{id}/dracmas/extras-restantes` ➔ `POST /alunos/{id}/dracmas`  
- Erro: `LIMITE_EXTRAS_EXCEDIDO` (informa `extrasRestantes`)  
- Estórias: US-017, US-018, US-019

```mermaid
flowchart TD
  I["UI-21 Dracmas"] --> T{"Tipo"}
  T -- Desafio --> C["Crédito sem limite: POST /alunos/{id}/dracmas"]
  T -- Extra --> Q{"Aluno no top 3 do ranking de dracmas?"}
  Q -- Não --> C
  Q -- Sim --> L{"Cabe nos 20 do trimestre?"}
  L -- Sim --> C
  L -- Não --> E["Recusa e mostra os extras restantes"]
  C --> N["Aluno notificado"]
```

&nbsp;

## 4\. Arquitetura de Informação (Mapa do Site)

```
├─ Público (sem login)                       [Convidado]
│  ├─ Entrar (UI-01)
│  ├─ Ranking (UI-03)
│  ├─ Materiais (UI-05)
│  ├─ Loja (UI-04)                           (sem compra)
│  └─ Calendário (UI-06)                     (somente leitura, ícone no cabeçalho)
│     barra inferior: Ranking · Materiais · Loja · Entrar
├─ Área do Aluno  (acesso: ALUNO)
│  barra inferior, 5 abas na ordem do wireframe:
│  ├─ Ranking (UI-03)                        com filtros; toque na linha abre UI-14
│  ├─ Desempenho (UI-09)                     tela de entrada; painel de resumo
│  │  ├─ Saldo e extrato (UI-08)             pelo link do painel
│  │  └─ Minhas faltas e justificativas (UI-10)  pelo card "Requisitos de frequência"
│  ├─ Materiais (UI-05)
│  ├─ Loja (UI-04) ➔ Confirmar compra (UI-11)
│  │  └─ Meus pedidos (UI-12)                link na Loja
│  └─ Perfil (UI-13)                         ícone de engrenagem: bio, foto, usuário,
│                                            background, tema, senha, sessões, sair
│     Cabeçalho de todas as telas: Calendário (UI-06) · Caixa de entrada (UI-15) com
│     contador · seletor claro/escuro
│     Modal sobre qualquer tela: Presente de aniversário (UI-07)
└─ Painel do Professor  (acesso: PROFESSOR)  [menu lateral no PC, gaveta no celular]
   ├─ Painel (UI-16)                         pendências e avisos
   ├─ Aula
   │  ├─ Calendário (UI-06)                  aulas e eventos
   │  ├─ Lançamento da aula (UI-19)
   │  └─ Visitantes (UI-20)
   ├─ Alunos
   │  ├─ Lista e cadastro (UI-17)
   │  ├─ Ficha do aluno (UI-18)
   │  ├─ Dracmas (UI-21)
   │  └─ Justificativas (UI-22)
   ├─ Trimestre
   │  ├─ Períodos e encerramento (UI-23)
   │  ├─ Premiação e histórico (UI-24)
   │  └─ Estatísticas da turma (UI-29)
   ├─ Loja
   │  ├─ Produtos e backgrounds (UI-25)
   │  └─ Pedidos (UI-26)
   ├─ Conteúdo
   │  ├─ Badges (UI-27)
   │  ├─ Materiais (UI-28)
   │  └─ Configurações: critérios, mensagens, versículos (UI-30)
   ├─ Caixa de entrada e mensagens (UI-15)
   ├─ Auditoria (UI-31)
   └─ Rankings, Loja, Materiais, Meu perfil (telas compartilhadas)
```

*(UI-32 Estados globais e erros não aparece no mapa: é exibida sobre qualquer tela.)*

## 5\. Inventário de Telas

Os dados de cada tela vêm dos endpoints do 07 (prefixo `/api/v1`, omitido por brevidade). Todas as telas têm os estados **carregando** e **erro**; a coluna "Estados" lista os demais que importam. Telas com wireframe do Autor trazem **(Wire.)**.

| ID | Tela | Objetivo | Estórias | Dados exibidos/enviados (endpoint) | Estados |
| :---- | :---- | :---- | :---- | :---- | :---- |
| UI-01 | Login | Entrar com usuário e senha; convidado entra sem login | US-002 | `POST /auth/login`, `POST /auth/refresh` | carregando (partida a frio), erro, bloqueado |
| UI-02 | Troca de senha | Definir senha própria (obrigatória no primeiro acesso) | US-003, US-061 | `POST /auth/trocar-senha` | erro de validação, sucesso |
| UI-03 | Rankings (Wire.) | Ver ranking de dracmas ou de desempenho, geral ou do trimestre | US-007, US-021, US-022, US-046, US-047, US-051, US-064 | `GET /rankings/dracmas?escopo=`, `GET /rankings/desempenho?escopo=` (fotos e fundos vêm como URL) | vazio, aluno inativo, carregando, erro, sucesso |
| UI-04 | Loja (Wire.) | Escolher produtos, montar o carrinho, filtrar por tipo, ver saldo e acesso da semana | US-007, US-027, US-028, US-047, US-068 | `GET /produtos`, `GET /alunos/me/saldo`, `GET /alunos/me/acesso-loja` | vazio, bloqueada (com motivo), em breve, gratuito, carrinho vazio, carrinho com itens, sucesso |
| UI-05 | Materiais (Wire.) | Abrir revistas, vídeos e ebooks externos | US-007, US-040 | `GET /materiais` | vazio, erro de link, sucesso |
| UI-06 | Calendário | Ver o mês; professor cria, gera, cancela, realoca aulas, marca a última EBD do trimestre e cria eventos | US-007, US-008, US-009, US-060, US-062 | `GET /calendario?mes=`, `POST /aulas`, `POST /aulas/gerar`, `POST /aulas/{id}/cancelar`, `/realocar`, `PATCH /aulas/{id}/ultima-do-trimestre`, `DELETE /aulas/{id}`, `POST/PUT/DELETE /eventos` | vazio, conflito, aula passada (não realoca), sucesso |
| UI-07 | Presente de aniversário (modal) | Mostrar o versículo e as dracmas no primeiro acesso do dia do aniversário | US-020 | `POST /aniversario/resgatar` | aniversário, sem versículo, já resgatado (nada aparece) |
| UI-08 | Saldo e extrato | Ver o extrato por origem | US-019, US-051 | `GET /alunos/me/saldo`, `GET /alunos/me/extrato` | vazio, paginado, sucesso |
| UI-09 | Desempenho (Wire.) | Ver painel de resumo, teia, pontos fortes e a melhorar e sugestão | US-024, US-034, US-035, US-047, US-065, US-067 | `GET /alunos/me/saldo`, `GET /alunos/me/desempenho?escopo=` | vazio, sem sugestão, acima da média, falta nas 3 últimas, sucesso |
| UI-10 | Minhas faltas e justificativas | Justificar falta e reenviar após rejeição | US-011 | `GET /alunos/me/frequencias`, `POST /frequencias/{id}/justificativas` | vazio, pendente, rejeitada, limite atingido, sucesso |
| UI-11 | Confirmar compra (modal) | Confirmar itens, total e débito antes de comprar | US-028, US-029, US-030, US-048, US-068 | `POST /pedidos` (`itens`) | carregando, saldo insuficiente, bloqueada, aviso de 2 pedidos, sucesso |
| UI-12 | Meus pedidos | Acompanhar itens e status; cancelar o pedido "feito" (inteiro) | US-029, US-031, US-033 | `GET /alunos/me/pedidos`, `POST /pedidos/{id}/cancelar` | vazio, por status, sucesso |
| UI-13 | Perfil e configurações (Wire.) | Ver e editar bio, foto, nome de usuário e background; ver badges; tema, senha e sessões | US-005, US-030, US-036, US-043, US-047, US-054, US-061 | `GET /perfis/me`, `GET/PATCH /me`, `PUT/DELETE /me/foto`, `GET /alunos/me/backgrounds`, `POST /auth/logout`, `/logout-todas` | erro de imagem, serviço de imagens fora do ar, nome de usuário em uso, sem badges, sucesso |
| UI-14 | Perfil de um aluno (visão pública) | Ver usuário, bio, foto, background, badges e posições de um colega | US-036, US-046 | `GET /perfis/{alunoId}` | carregando, sucesso |
| UI-15 | Caixa de entrada (Wire.) | Ler avisos; professor também envia mensagens avulsas | US-038, US-039, US-049 | `GET /notificacoes`, `GET /notificacoes/contagem`, `POST /notificacoes/{id}/ler`, `/ler-todas`, `POST /notificacoes/mensagens` | vazio, não lida, lida, sucesso |
| UI-16 | Painel do professor | Ver pendências do dia: justificativas, pedidos, visitantes, ausentes | US-039, US-042 | `GET /justificativas?status=PENDENTE`, `GET /pedidos?status=FEITO`, `GET /visitantes/decisoes`, `GET /estatisticas/turma`, `GET /notificacoes/contagem` | tudo em dia, pendências, sucesso |
| UI-17 | Alunos (lista e cadastro) | Listar, cadastrar e editar alunos; moderar foto; definir senha temporária; desativar ou reativar | US-001, US-004, US-006, US-015 | `GET/POST /alunos`, `PUT /alunos/{id}`, `PATCH /alunos/{id}/ativo`, `DELETE /alunos/{id}/foto`, `POST /alunos/{id}/senha-temporaria` | vazio, nome de usuário em uso, validação, inativo, desativado, sucesso |
| UI-18 | Ficha do aluno | Ver o que o aluno vê, com filtro geral ou trimestre; remover badge | US-004, US-006, US-019, US-037, US-061, US-066 | `GET /perfis/{id}`, `GET /alunos/{id}/desempenho`, `/saldo`, `/extrato`, `/frequencias`, `/pedidos`, `DELETE /alunos/{id}/sessoes`, `DELETE /alunos/{id}/badges/{badgeId}` | vazio, sucesso |
| UI-19 | Lançamento da aula | Marcar P, F, FJ e critérios de todos os alunos numa tela, com atalhos em lote | US-010, US-013, US-047, US-073 | `GET /aulas?de&ate&tipo`, `GET /aulas/{id}/frequencias`, `PUT /aulas/{id}/frequencias`, `GET /criterios`, `GET /aulas/{id}/criterios/anterior`, `POST /aulas/{id}/criterios` | aula cancelada, rascunho não salvo, repetição sem aula anterior, saldo insuficiente na correção, sucesso |
| UI-20 | Visitantes | Registrar visita, alterar convertido, decidir na 3ª visita | US-014, US-015, US-016 | `GET /visitantes`, `POST /visitas`, `PATCH /visitantes/{id}`, `GET /visitantes/decisoes`, `POST .../aprovar`, `.../manter` | vazio, visita duplicada, pendência, sucesso |
| UI-21 | Dracmas | Conceder extras e desafios, lançar saldo inicial, corrigir (crédito) e remover dracmas (até o saldo) | US-017, US-018, US-019 | `POST /alunos/{id}/dracmas`, `GET .../extras-restantes`, `POST .../saldo-inicial`, `.../ajustes`, `.../remocoes` | limite excedido, já lançado, saldo insuficiente na remoção, sucesso |
| UI-22 | Justificativas | Aceitar ou rejeitar justificativas pendentes | US-012 | `GET /justificativas`, `POST .../aceitar`, `.../rejeitar` | vazio, já decidida, sucesso |
| UI-23 | Períodos e encerramento | Cadastrar trimestres (contíguos); ver semestres derivados; encerrar e reabrir o trimestre | US-022, US-036, US-062 | `GET/POST /periodos`, `PUT /periodos/{id}`, `POST /periodos/{id}/encerrar`, `POST /periodos/{id}/reabrir`, `GET /semestres` | sobreposição, fora de contiguidade, já encerrado, não encerrado, sucesso |
| UI-24 | Premiação e histórico | Ver top 3 elegíveis e trimestres arquivados | US-023, US-025 | `GET /periodos`, `GET /periodos/{id}/resultado` | vazio, ao vivo (aberto), arquivado, sucesso |
| UI-25 | Produtos e backgrounds | Cadastrar, editar e desativar produtos; no digital, a imagem do produto é o background (obrigatória) | US-026, US-054, US-063 | `GET/POST /produtos`, `PUT /produtos/{id}`, `POST /imagens` | vazio, em breve, gratuito, digital sem imagem, serviço de imagens fora do ar, sucesso |
| UI-26 | Pedidos (professor) | Ver consolidado (por produto, somando quantidades), marcar comprado e entregue, cancelar o pedido inteiro | US-031, US-032, US-033 | `GET /pedidos`, `GET /pedidos/consolidado`, `POST .../comprado`, `.../entregue`, `.../cancelar` | vazio, status inválido, sucesso |
| UI-27 | Badges | Criar badges, concedê-los e removê-los manualmente | US-037 | `GET/POST /badges`, `PUT /badges/{id}`, `POST /alunos/{id}/badges`, `DELETE /alunos/{id}/badges/{badgeId}`, `POST /imagens` | vazio, já concedido, removido, sucesso |
| UI-28 | Materiais (gestão) | Cadastrar, ordenar e remover previews e links | US-041 | `GET/POST /materiais`, `PUT/DELETE /materiais/{id}`, `POST /imagens` | vazio, link inválido, sucesso |
| UI-29 | Estatísticas da turma | Ver frequência, dracmas por critério, evolução, ausentes e inativos | US-042 | `GET /estatisticas/turma`, `GET /alunos?ativo=` | vazio, sucesso |
| UI-30 | Configurações | Ajustar valores dos critérios e os parâmetros (pontos, valores do visitante, limites); gerir mensagens de sugestão; carregar versículos em lote | US-020, US-035, US-053, US-067 | `GET/PUT /criterios`, `GET/PUT /parametros`, `GET/POST/PUT /mensagens-sugestao`, `POST /mensagens-sugestao/lote`, `GET /versiculos`, `POST /versiculos/lote` | vazio, lote recusado (linhas com erro), sucesso |
| UI-31 | Auditoria | Consultar o log imutável de alterações | US-045 | `GET /auditoria` | vazio, paginado, sucesso |
| UI-32 | Estados globais e erros | Tratar acesso negado, sessão expirada, partida a frio, excesso de requisições, indisponibilidade e navegador não suportado | US-044, US-055, US-069 | erros `401`, `403`, `429`, `503` (07 §6); `GET /health` e `GET /health/ready` | acordando, sessão expirada, sem permissão, indisponível |

*(a Ficha do aluno (UI-18) e o Painel (UI-16) só reúnem dados de endpoints que já existem; os contadores de pendência vêm do `totalElements` das listas paginadas)*

### 5.1 Conferência com os wireframes do Autor

| Item do wireframe | Tela | Decisão |
| :---- | :---- | :---- |
| Seletor "claro/escuro" no canto superior direito de todas as telas | todas | Adotado, inclusive para o convidado (RF-024, US-043). |
| Barra inferior com 5 ícones: gráfico de barras, gráfico de linha, livro, casa e engrenagem | todas do aluno | Adotada na ordem Ranking, Desempenho, Materiais, Loja, Perfil, pela ordem das telas do wireframe. O ícone da casa é lido como Loja e a engrenagem como Perfil e configurações **\[SUPOSIÇÃO\]**. Não há aba "Início". |
| Ranking de dracmas: cartões com foto, "Nome do aluno" e "200 Dracmas"; top 3 com borda dourada, prateada e laranja | UI-03 | Adotado. Cada cartão do top 3 ganha também número e ícone de medalha (cor nunca é o único sinal). "Nome do aluno" é o nome de usuário (RNF-009). |
| Aluno inativo em cinza, "Jovem que nao frequenta a EBD" e "?? Dracmas" | UI-03 | Adotado. Mostra o nome de usuário e, abaixo, "Jovem que não frequenta a EBD"; sem posição nem valor (07 §3.7). |
| Ranking sem filtros | UI-03 | **Acrescentei** os filtros de ranking e escopo acima da lista, exigidos pela US-064 (Aut.). |
| Painel escuro: nome, "Trimestre atual", frequência 83,3%, saldo de dracmas, últimas 3 aulas, "Sem faltas não justificadas", link "ver dracmas extras", "Requisitos de frequência" | UI-09 | Adotado como cabeçalho. O link vai para o extrato (UI-08), pois o extrato mostra extras e desafios com a origem **\[SUPOSIÇÃO\]**. O texto "Aparentemente cumpridos..." do wireframe é exemplo; o texto final está na seção 7\. |
| "Trimestre atual" como rótulo fixo | UI-09 | Vira seletor Geral e Trimestre atual (US-065). A elegibilidade continua sempre do trimestre atual. |
| Teia com 10 eixos "critério x" | UI-09 | Teia com **7 eixos**, os 7 critérios do desempenho (RF-018, 06). O número 10 do wireframe é ilustrativo. |
| Pontos fortes (ícones verdes), pontos a melhorar (ícones vermelhos) e caixa "sugestão" com lâmpada | UI-09 | Adotado. Verde e vermelho levam também ícone de seta para cima ou para baixo. |
| Materiais: cartões grandes "revistas", "Vídeos" e "Ebooks" | UI-05 | Adotado, um cartão por categoria; ao tocar, abre a lista de previews da categoria. |
| Loja: foto do aluno no canto, saldo "\$ 127", "físicos/digitais \+ filtros", grade de 2 colunas de "produto x" | UI-04 | Adotado. A foto no canto é atalho para o Perfil **\[SUPOSIÇÃO\]**. Entram o aviso de loja bloqueada e os rótulos "grátis" e "em breve". |
| Perfil: background atrás da foto, câmera para trocar a foto, nome, "pequena descrição opcional (bio)", badges (100% presença, Aluno modelo, professor, presença única) | UI-13 | Adotado. Acrescenta "Aluno acima da média" e os badges criados pelo professor, e o menu da conta (tema, senha, sessões, pedidos, extrato, sair). |
| Aviso "dia xx/xx/xx, \+25, você ganhou o desafio\! parabéns" e dois cartões cinza vazios | UI-15 | Adotado como lista da caixa de entrada. O wireframe não mostra como abri-la; **proponho** o ícone de sino com contador no cabeçalho. |
| Calendário, extrato, faltas, pedidos | UI-06, UI-08, UI-10, UI-12 | Sem wireframe. Acesso por ícone no cabeçalho (calendário), link do painel do Desempenho (extrato e faltas) e link na Loja (pedidos) **\[PROPOSTA\]**. |
| Telas do professor e do convidado | UI-16 a UI-31 | Sem wireframe; seguem as propostas aprovadas pelo Autor. O convidado usa as mesmas telas públicas do aluno, sem as abas Desempenho e Perfil. |

## 6\. Wireframes de Baixa Fidelidade

Estrutura apenas, sem cor. As telas do aluno (6.2 a 6.7) seguem os wireframes do Autor; as do professor (6.1, 6.8 e 6.9) são propostas. Todas pensadas primeiro para 360 px.

### Wireframe 6.1 — Lançamento da aula (UI-19)

```
+--------------------------------------+
| [<] Lançar aula   EBD · dom 08/11    |
| Aula: [EBD 08/11 v]                  |
| [Marcar todos P] [Repetir critérios da aula anterior]|
+--------------------------------------+
| Buscar: [______________]  P:14 F:3 -- |
+--------------------------------------+
| pedro.silva                          |
|  ( P )  ( F )  ( FJ )                |
|  [Bíblia 4] [Perguntas 3] [Interação 3]|
|  [Pontual: culto 2 | aula 1] [Aula 6] |
+--------------------------------------+
| maria.s                              |
|  ( P )  ( F )  ( FJ )                |
|  [Bíblia 4] ...                      |
+--------------------------------------+
| ... (um cartão por aluno ativo)      |
+--------------------------------------+
| [Visitante da aula]                  |
| Resumo: 14 P · 3 F · 1 FJ · 62 dracmas|
| [ Salvar frequência ]  [ Salvar critérios ]|
+--------------------------------------+
```

- **Hierarquia:** situação (P, F, FJ) primeiro; critérios só habilitam para quem está em P. O resumo fica fixo no rodapé.  
- **"Marcar todos P":** preenche o lote e o professor corrige as exceções.  
- **"Repetir critérios da aula anterior" (Aut.):** chama `GET /aulas/{id}/criterios/anterior`, que acha a aula anterior **do mesmo tipo**, ativa e com critérios lançados, e devolve os critérios por aluno sem gravar nada. Copia **todos** os critérios de participação lançados a cada aluno (bíblia, perguntas, interação, pontualidade e aula ministrada) para o rascunho desta aula, **só dos alunos marcados P hoje**. Presença não é copiada (já é automática) e visitantes têm fluxo próprio (UI-20). Nada é gravado até o professor tocar em "Salvar critérios". Antes de salvar, o resumo mostra o total de dracmas e o professor pode desmarcar qualquer item.  
- **Resultado do atalho:** aparece um aviso com a data da aula usada e quantos alunos foram preenchidos e quantos ficaram de fora por estarem ausentes hoje. Critérios já lançados hoje são mantidos e não duplicam (`CRITERIO_DUPLICADO`).  
- **Outros comportamentos:** a tela guarda o rascunho enquanto o lote não for enviado e avisa se houver saída sem salvar. Trocar P por F ou FJ mostra o aviso de que a presença será retirada; se o aluno já gastou as dracmas (`SALDO_INSUFICIENTE`), oferece "Corrigir sem ajuste e remover dracmas à parte".  
- **Responsivo:** no PC, tabela com uma linha por aluno e critérios em colunas.

### Wireframe 6.2 — Ranking (UI-03) (Wire.)

```
+--------------------------------------+
| [📅] [🔔2]            claro/escuro   |
| Ranking de dracmas                   |
| ( Dracmas ) ( Desempenho )           |
| ( Geral ) ( Trimestre atual )        |
+--------------------------------------+
| ╔══════════════════════════════════╗ |
| ║ 🥇 1  [foto]  pedro.silva        ║ | borda dourada
| ║              200 Dracmas         ║ |
| ╚══════════════════════════════════╝ |
| ┌──────────────────────────────────┐ |
| │ 🥈 2  [foto]  maria.s            │ | borda prateada
| │              180 Dracmas         │ |
| ┌──────────────────────────────────┐ |
| │ 🥉 3  [foto]  ana.lima           │ | borda laranja
| │              151 Dracmas         │ |
| │    4  [foto]  davi_r             │ |
| │              120 Dracmas         │ |
| │   --  [foto]  joao.k   (em cinza)│ |
| │      Jovem que não frequenta a EBD|
| │              ?? Dracmas          │ |
+--------------------------------------+
| [Ranking][Desemp.][Materiais][Loja][Perfil]|
+--------------------------------------+
```

- **Hierarquia:** título e filtros no topo, lista abaixo. O top 3 tem borda colorida, medalha e número. O fundo (background) do aluno aparece atrás do cartão.  
- **Comportamentos:** o título muda para "Ranking de desempenho" quando esse ranking é escolhido, e o escopo padrão dele é "Trimestre atual". A linha do próprio aluno logado fica realçada. Aluno logado toca numa linha para abrir o perfil do colega (UI-14); o convidado vê as linhas sem toque. Aluno inativo fica no fim, sem posição e sem valor.  
- **Convidado:** a barra inferior mostra Ranking, Materiais, Loja e Entrar.  
- **Responsivo:** no PC, a barra vira menu superior e a lista usa duas colunas.

### Wireframe 6.3 — Loja, carrinho e confirmação de compra (UI-04 e UI-11) (Wire.)

```
+--------------------------------------+
| [foto]            $ 127  claro/escuro|
| Meus pedidos >              [🛒 2]   |
| [ Todos ] [ Físicos ] [ Digitais ]   |
+--------------------------------------+
| (!) Você faltou à EBD desta semana.  |
|     Produtos com preço estão bloqueados.|
|     Produtos gratuitos continuam liberados.|
+--------------------------------------+
| [img]            [img]               |
| produto x  30    produto x  80       |
| [Adicionar]      [Adicionar]         |
| [img]            [img]               |
| Fundo Aurora 50  Fundo padrão grátis |
| [Adicionar]      [Obter]             |
| [img]                                |
| Camiseta  em breve                   |
+--------------------------------------+
| [Ranking][Desemp.][Materiais][Loja][Perfil]|
+--------------------------------------+

  ┌── Seu carrinho ──────────────────┐
  │ Pipoca        2 × 30 = 60        │
  │ Fundo Aurora  1 × 50 = 50        │
  │ Total: 110                       │
  │ Saldo: 127  ➔  depois: 17       │
  │ (i) Como há produto físico e     │
  │     digital, serão 2 pedidos.    │
  │ [ Cancelar ]   [ Confirmar ]     │
  └──────────────────────────────────┘
```

- **Hierarquia:** saldo e aviso de acesso antes da grade; nome, preço e botão em cada cartão. A foto no canto abre o Perfil. O ícone do carrinho mostra a quantidade de itens e abre a janela de confirmação.  
- **Comportamentos:** o carrinho vive na SPA até a confirmação (nada é gravado antes). Cada produto aparece uma vez; no físico, os botões "−" e "+" ajustam a quantidade; produto digital é sempre 1 e, se o aluno já o tem, mostra "Você já tem". Com a loja bloqueada, "Adicionar" de produto com preço fica desabilitado e o toque mostra o motivo; os gratuitos seguem liberados. "Confirmar" desabilita no primeiro toque e chama `POST /pedidos` uma só vez para todo o carrinho. Se o carrinho mistura físico e digital, a janela avisa que serão 2 pedidos. Saldo que não cobre o total mostra quanto falta. Para o convidado, o saldo, o carrinho e os botões de compra não aparecem.  
- **Responsivo:** grade de 2 colunas no celular e 3 ou 4 no PC; no PC, o carrinho é um painel lateral.

### Wireframe 6.4 — Desempenho (UI-09) (Wire.)

```
+--------------------------------------+
| [📅] [🔔2]            claro/escuro   |
+--------------------------------------+
| ■■ painel escuro ■■■■■■■■■■■■■■■■■■■ |
| pedro.silva · ( Geral )( Trimestre atual )|
| Saldo de dracmas   127 ●    Frequência 83,3%|
| Últimas 3 aulas  ✔ ✔ ✔  Sem faltas não justificadas|
| [ Ver extrato > ]                    |
| ✔ Requisitos de frequência: cumpridos|
|   (toque abre Minhas faltas)         |
+--------------------------------------+
|         [ gráfico de teia ]          |
|   7 critérios: você x média da turma |
+--------------------------------------+
| Pontos fortes      | Pontos a melhorar|
| ▲ frequência       | ▼ interação na aula|
| ▲ critério x       | ▼ critério x    |
+--------------------------------------+
| sugestão 💡                          |
| Faça mais perguntas :)               |
| Sua interação é importante e pode te |
| render mais dracmas!                 |
+--------------------------------------+
| [Ranking][Desemp.][Materiais][Loja][Perfil]|
+--------------------------------------+
```

- **Hierarquia:** painel de resumo (saldo, frequência, últimas 3 aulas e elegibilidade), depois teia, depois pontos fortes e a melhorar, e por fim a sugestão.  
- **Comportamentos:** com falta sem justificativa nas 3 últimas aulas, o painel troca "cumpridos" por um aviso de que isso impede o prêmio, com link para Minhas faltas. Se o aluno está acima da média em tudo, aparece o selo "Aluno acima da média" e mensagens de incentivo no lugar da sugestão. A elegibilidade sempre usa o trimestre atual, mesmo com "Geral" marcado, e a tela diz isso.  
- **Responsivo:** no PC, teia e listas ficam lado a lado.

### Wireframe 6.5 — Materiais (UI-05) (Wire.)

```
+--------------------------------------+
| [📅] [🔔2]            claro/escuro   |
| Materiais da EBD                     |
+--------------------------------------+
| [ ▢ ]  revistas                      |
| [ ▶ ]  Vídeos                        |
| [ 📖 ] Ebooks                        |
+--------------------------------------+
| [Ranking][Desemp.][Materiais][Loja][Perfil]|
+--------------------------------------+
```

- **Comportamentos:** cada cartão abre a lista de previews da categoria; tocar num preview abre o link externo em nova aba. Link com problema mostra a mensagem de erro sem tirar o aluno do sistema. O convidado vê a mesma tela.

### Wireframe 6.6 — Perfil (UI-13) (Wire.)

```
+--------------------------------------+
| [📅] [🔔2]            claro/escuro   |
| [ fundo (background) ..............] |
|        (  foto  )[📷]                |
|        pedro.silva                   |
|   nome cadastrado: Pedro da Silva    | (só o próprio aluno vê)
|   Pequena descrição opcional (bio)   |
|   [ Editar perfil ]                  |
| badges                               |
| (●) (●) (●) (●)                      |
| 100%   Aluno   Professor  Presença   |
| presença modelo           única      |
| Minha conta                          |
|  Saldo e extrato · Meus pedidos      |
|  Minhas faltas · Trocar senha        |
|  Encerrar sessões · Sair             |
+--------------------------------------+
| [Ranking][Desemp.][Materiais][Loja][Perfil]|
+--------------------------------------+
```

- **Comportamentos:** o ícone de câmera abre a escolha de arquivo (até 50 MB); a SPA reduz a imagem e a envia (`PUT /me/foto`); a API a guarda no serviço de imagens e devolve a URL. Serviço fora do ar: mensagem própria, sem perder o resto da edição. Só aparecem os badges **não removidos**. O background só oferece os que o aluno comprou (`GET /alunos/me/backgrounds`). Sem badges: "Você ainda não tem badges. Participe das aulas para conquistá-los\!". O perfil de um colega (UI-14) tem o mesmo desenho, sem a câmera, o nome cadastrado e o menu "Minha conta".

### Wireframe 6.7 — Caixa de entrada (UI-15) (Wire.)

```
+--------------------------------------+
| [<] Caixa de entrada   [Ler todas]   |
+--------------------------------------+
| dia 01/11/2026                  +25 ●|
| Você ganhou o desafio! Parabéns      |
+--------------------------------------+
| dia 25/10/2026                       |
| Pedido "Pipoca" comprado             |
+--------------------------------------+
| dia 18/10/2026                       |
| Sua justificativa foi aceita         |
+--------------------------------------+
```

- **Comportamentos:** avisos não lidos ficam em destaque (negrito e marcador, não só cor); ao abrir, passam a lidos. Avisos de pedido e de justificativa levam à tela de origem (UI-12 ou UI-10). O professor tem, nesta tela, o botão "Nova mensagem" (a um aluno ou à turma).

### Wireframe 6.8 — Calendário (UI-06)

```
+--------------------------------------+
| [<]   Novembro 2026   [>]   [Gerar aulas]*|
+--------------------------------------+
| D   S   T   Q   Q   S   S            |
| 1●  2   3▲  4   5   6   7            |
| 8●  9   10▲ 11  12  13  14◆          |
| ...                                  |
+--------------------------------------+
| ● EBD   ▲ Doutrina   ◆ Evento   ✕ Cancelada|
| Dia 8: EBD   [Cancelar] [Realocar] [Lançar aula]*|
|        Evento: Passeio da juventude  |
+--------------------------------------+
```

(\*só professor)

- **Comportamentos:** tocar no dia abre um painel com aula e evento. O professor cria aula ou evento no dia vazio e usa as ações sobre aulas existentes. Aula cancelada mostra "✕" e o texto "Cancelada". Para alunos e convidados, o painel é só leitura.  
- **Responsivo:** no PC, o painel do dia fica ao lado do mês.

### Wireframe 6.9 — Pedidos do professor (UI-26)

```
+--------------------------------------+
| Pedidos      [ A comprar | Comprados | Todos ]|
+--------------------------------------+
| O que comprar (total por produto)    |
|  Pipoca ×5 · Revista ×1              |
+--------------------------------------+
| pedro.silva                          |
|  Pedido FEITO · total 60             |
|   Pipoca  2 × 30                     |
|  [Marcar comprado]  [Cancelar pedido]|
| maria.s                              |
|  Pedido COMPRADO · total 80          |
|   Revista  1 × 80                    |
|  [Marcar entregue]                   |
+--------------------------------------+
```

- **Comportamentos:** o consolidado soma a quantidade dos itens de todos os pedidos pendentes. Cancelar vale para o pedido inteiro, pede confirmação e informa que haverá estorno integral do total. Depois de "comprado", o botão "Cancelar pedido" some.

## 7\. Estados e Mensagens (UX Writing)

Textos aprovados pelo Autor, em tom direto e amigável, adequado a jovens de 12 a 18 anos. As mensagens de erro correspondem aos códigos do formato global do 07 §6; a SPA trata o `codigo`, não o texto do servidor.

| Situação | Mensagem | Componente |
| :---- | :---- | :---- |
| Vazio: extrato sem lançamentos | "Você ainda não tem dracmas. Participe da próxima EBD para começar a ganhar\!" | ilustração \+ CTA "Ver calendário" |
| Vazio: loja sem produtos | "A loja ainda está sendo abastecida. Volte em breve\!" | ilustração |
| Vazio: pedidos | "Você ainda não fez pedidos. Que tal conferir a loja?" | ilustração \+ CTA "Ir à loja" |
| Vazio: desempenho sem dados | "Seus gráficos aparecem depois da primeira aula com lançamentos." | ilustração |
| Vazio: badges no perfil | "Você ainda não tem badges. Participe das aulas para conquistá-los\!" | texto |
| Vazio: caixa de entrada | "Nenhum aviso por enquanto." | ilustração |
| Vazio: painel do professor | "Tudo em dia. Nenhuma pendência." | texto \+ ícone |
| Requisitos de frequência cumpridos | "Requisitos de frequência cumpridos até agora." | painel do UI-09 |
| Requisitos de frequência em risco | "Você faltou sem justificativa em uma das 3 últimas aulas. Isso impede o prêmio deste trimestre. Se foi justificada, envie sua justificativa." | painel \+ link para UI-10 |
| Elegibilidade sempre do trimestre | "A elegibilidade ao prêmio considera sempre o trimestre atual." | texto de apoio |
| Aluno inativo no ranking | "Jovem que não frequenta a EBD" e "?? Dracmas" | cartão em cinza, com texto |
| Carregando | "Carregando..." | skeleton |
| Carregando, primeira chamada lenta (partida a frio) | "Estamos acordando o sistema. Isso pode levar até 1 minuto, só na primeira vez." | banner \+ indicador (após 5 s) |
| Erro de validação (`VALIDACAO`) | "Confira o campo \[nome do campo\]: \[mensagem do servidor\]." | inline |
| Sucesso (genérico) | "Pronto\! Salvo com sucesso." | toast |
| Sucesso: frequência e critérios lançados | "Aula registrada. Os alunos já foram avisados das dracmas." | toast |
| Repetir critérios: preenchido | "Critérios da \[tipo\] de \[data\] copiados para \[N\] alunos. Revise e salve." | toast \+ resumo |
| Repetir critérios: alunos de fora | "\[N\] alunos ficaram de fora por estarem ausentes hoje." | aviso no resumo |
| Repetir critérios: sem aula anterior | "Não há aula anterior com critérios lançados para copiar." | toast |
| Repetir critérios: já há lançamentos | "Esta aula já tem critérios lançados. Os repetidos foram mantidos, sem duplicar." | aviso no resumo |
| Rascunho não salvo | "Você tem lançamentos que ainda não foram salvos. Sair mesmo assim?" | modal |
| Erro de servidor (`ERRO_INTERNO`) | "Algo deu errado do nosso lado. Tente de novo em instantes." | banner \+ "Tentar de novo" |
| Indisponível (`503`) | "O sistema está fora do ar no momento. Tente de novo em alguns minutos." | tela cheia (UI-32) |
| Excesso de requisições (`LIMITE_REQUISICOES`, `429`) | "Muitas tentativas seguidas. Aguarde \[N\] segundos." | toast, usa `Retry-After` |
| Login inválido (`CREDENCIAIS_INVALIDAS`) | "Usuário ou senha incorretos." | inline (não diz qual campo) |
| Conta bloqueada (`CONTA_BLOQUEADA`) | "Muitas tentativas. Tente de novo em \[N\] minutos ou peça ao professor uma nova senha." | inline \+ contagem |
| Senha temporária (`TROCA_SENHA_OBRIGATORIA`) | "Crie uma senha só sua para continuar." | tela UI-02 |
| Nova senha igual à atual ou curta | "A nova senha deve ter de 8 a 72 caracteres e ser diferente da atual." | inline |
| Sessão revogada ou expirada (`SESSAO_REVOGADA`, `TOKEN_EXPIRADO`) | "Sua sessão terminou. Entre de novo." | modal \+ CTA "Entrar" |
| Reuso suspeito de credencial (`TOKEN_REUTILIZADO`) | "Por segurança, encerramos suas sessões. Entre de novo." | modal |
| Sem permissão (`SEM_PERMISSAO`) | "Você não tem acesso a esta área." | tela UI-32 |
| Ação restrita para convidado | "Entre para usar esta função." | modal \+ CTA "Entrar" |
| Presente de aniversário | "Feliz aniversário, \[usuário\]\! Você ganhou \[N\] dracmas." e o versículo sorteado | modal UI-07 |
| Loja bloqueada (`LOJA_BLOQUEADA`, motivo `FALTA_EBD`) | "Você faltou à EBD desta semana e não pode comprar produtos com preço. Se a falta foi justificada, envie a justificativa." | banner \+ link para UI-10 |
| Loja bloqueada (aula cancelada ou semana sem aula) | "Esta semana a loja está fechada porque uma aula foi cancelada ou não está marcada." | banner |
| Produtos gratuitos com a loja bloqueada | "Produtos gratuitos continuam liberados." | texto no banner |
| Saldo insuficiente (`SALDO_INSUFICIENTE`) | "Faltam \[N\] dracmas para esta compra." | modal |
| Remoção maior que o saldo (`SALDO_INSUFICIENTE`) | "O aluno tem só \[N\] dracmas. Remova no máximo esse valor." | inline |
| Produto digital já adquirido (`PRODUTO_DIGITAL_JA_ADQUIRIDO`) | "Você já tem este item." | toast |
| Produto sem preço (`PRODUTO_SEM_PRECO`) | "Este produto chega em breve." | rótulo no cartão |
| Compra concluída (físico) | "Pedido feito\! Você pode cancelar enquanto ele estiver como 'feito'." | toast \+ link para UI-12 |
| Compra concluída (físico e digital) | "Compra feita em 2 pedidos: um físico, que o professor vai buscar, e um digital, já aplicado ao seu perfil." | toast \+ link para UI-12 |
| Carrinho com físico e digital | "Como há produto físico e digital, a compra vira 2 pedidos." | aviso na janela UI-11 |
| Carrinho vazio | "Seu carrinho está vazio. Escolha um produto na loja." | texto |
| Compra concluída (digital) | "Item aplicado ao seu perfil." | toast |
| Pedido não cancelável (`PEDIDO_NAO_CANCELAVEL`) | "Este pedido já foi comprado e não pode mais ser cancelado. O cancelamento vale para o pedido inteiro." | toast |
| Justificativa não permitida (`JUSTIFICATIVA_NAO_PERMITIDA`) | "Não é possível justificar esta falta agora." | inline |
| Limite de rejeições (`JUSTIFICATIVA_LIMITE_REJEICOES`) | "Você atingiu o limite de 3 tentativas. Para pedir revisão, fale com o professor pelo WhatsApp." | banner |
| Justificativa já decidida (`JUSTIFICATIVA_JA_DECIDIDA`) | "Esta justificativa já foi decidida: \[decisão\]." | toast |
| Limite de extras (`LIMITE_EXTRAS_EXCEDIDO`) | "Este aluno está no top 3 e só pode receber mais \[N\] dracmas extras neste trimestre." | inline |
| Aluno ausente na aula (`ALUNO_NAO_PRESENTE`) | "Só é possível lançar critérios para quem está presente." | inline na linha |
| Critério repetido (`CRITERIO_DUPLICADO`) | "Este critério já foi lançado para o aluno nesta aula." | inline |
| Aula cancelada (`AULA_CANCELADA`) | "Esta aula está cancelada e não aceita lançamentos." | banner |
| Aula duplicada (`AULA_DUPLICADA`) | "Já existe uma aula deste tipo nesta data." | inline |
| Aula com registros (`AULA_COM_REGISTROS`) | "Esta aula já tem lançamentos e não pode ser removida. Você pode cancelá-la." | modal |
| Realocação entre trimestres (`REALOCACAO_ENTRE_TRIMESTRES`) | "A nova data fica em outro trimestre. Aulas com lançamentos precisam ficar no mesmo trimestre." | inline |
| Sem trimestre para a data (`SEM_PERIODO_PARA_DATA`) | "Não há trimestre cadastrado para esta data. Cadastre um em Períodos." | banner \+ link para UI-23 |
| Período sobreposto (`PERIODO_SOBREPOSTO`) | "Este período se sobrepõe a outro." | inline |
| Período fora de contiguidade (`PERIODO_NAO_CONTIGUO`) | "O trimestre precisa começar no dia seguinte ao fim do anterior." | inline |
| Vizinho com lançamentos (`PERIODO_VIZINHO_COM_LANCAMENTOS`) | "Essa mudança tiraria do trimestre vizinho dias que já têm lançamentos." | inline |
| Trimestre não encerrado (`PERIODO_NAO_ENCERRADO`) | "Este trimestre não está encerrado." | toast |
| Reabrir trimestre | "Reabrir descarta o resultado arquivado; ele será refeito quando você encerrar de novo. Os badges já dados ficam. Reabrir?" | modal com confirmação |
| Aula passada (`AULA_PASSADA`) | "Aula que já passou não muda de data. Você pode cancelá-la." | inline |
| Última aula só para EBD (`AULA_NAO_EBD`) | "Só a EBD pode ser marcada como a última do trimestre." | toast |
| Período encerrado (`PERIODO_ENCERRADO`) | "Este trimestre já foi encerrado e não aceita novos lançamentos." | banner |
| Saldo inicial já lançado (`SALDO_INICIAL_JA_LANCADO`) | "O saldo inicial deste aluno já foi lançado. Deseja lançar de novo?" | modal com confirmação |
| Visita duplicada (`VISITA_DUPLICADA`) | "Este visitante já foi registrado nesta aula." | inline |
| Nome de usuário em uso (`NOME_USUARIO_EM_USO`) | "Este nome de usuário já está em uso. Escolha outro." | inline |
| Background não adquirido (`BACKGROUND_NAO_ADQUIRIDO`) | "Você só pode usar fundos que já comprou." | toast |
| Badge já concedido (`BADGE_JA_CONCEDIDO`) | "Este aluno já tem este badge." | toast |
| Badge removido | "Badge removido de \[usuário\]. Ele não volta sozinho; você pode concedê-lo de novo." | toast |
| Imagem grande (`IMAGEM_GRANDE_DEMAIS`) | "A imagem é grande demais. Escolha outra (até 50 MB; a redução é automática)." | inline |
| Serviço de imagens fora do ar (`ARMAZENAMENTO_INDISPONIVEL`) | "Não conseguimos guardar a imagem agora. Tente de novo em instantes." | inline \+ "Tentar de novo" |
| Produto digital sem imagem | "Produto digital precisa de uma imagem: ela é o fundo do perfil." | inline |
| Imagem inválida (`IMAGEM_INVALIDA`) | "Use uma imagem JPEG, PNG ou WebP." | inline |
| Carga em lote recusada (`VALIDACAO`, linhas com erro) | "Nada foi salvo. Corrija as linhas indicadas e envie de novo." | lista de erros por linha |
| Navegador não suportado | "Seu navegador pode não funcionar bem com o sistema. Use a versão mais recente do Chrome, Safari ou Edge." | banner **\[SUPOSIÇÃO: US-055\]** |

## 8\. Teste de Usabilidade

Plano a executar com o protótipo (08\_2) ou com a primeira versão em `staging`, com dados fictícios (05 §4, RNF-009).

| Item | Definição |
| :---- | :---- |
| Participantes | 5: 3 alunos de 14 a 16 anos (P-01), 1 convidado (adulto da igreja, P-03) e o Autor, que é o professor (P-02). O professor é o próprio desenvolvedor e pode enviesar os resultados; se possível, incluir outra pessoa que lance aulas. A DEFINIR: quem participa. |
| Tarefas | **Aluno:** (1) entrar e trocar a senha temporária; (2) dizer quantas dracmas tem e de onde vieram; (3) dizer sua posição nos dois rankings e a diferença entre eles; (4) tentar comprar um produto com a loja bloqueada e dizer o que precisa fazer; (5) justificar uma falta; (6) comprar um produto físico e depois cancelar o pedido; (7) trocar a foto e o background do perfil. **Convidado:** (8) achar quem lidera o ranking e ver os produtos, sem login. **Professor:** (9) lançar frequência e critérios de 20 alunos, uma vez do zero e outra usando "Repetir critérios da aula anterior"; (10) registrar um visitante; (11) conceder dracmas extras a um aluno do top 3; (12) marcar um pedido como comprado e entregue. |
| Métricas | Taxa de conclusão por tarefa; tempo por tarefa (meta: tarefa 9 em até 5 minutos, O-05, comparando as duas formas); número de erros e de ajuda pedida; satisfação (1 a 5). Participantes usam celular para as tarefas de aluno e PC ou celular para as do professor. |

&nbsp;

| Problema | Gravidade (1–4) | Frequência | Ajuste | Status |
| :---- | :---- | :---- | :---- | :---- |
| A DEFINIR (preencher depois do teste) |  |  |  | \[ \] |

## 9\. Rastreabilidade e Lacunas de API

Este documento **não mantém matriz própria**. A matriz mestre está no 04\.

**Preenchimento da coluna "Tela (UX)" da matriz do 04** (copie estas linhas para lá). "—" indica estória sem tela própria: infraestrutura, documentação ou *Won't have*. A US-073 é nova e ainda não existe no 04 (ver Pendências).

| Estória | Tela(s) |
| :---- | :---- |
| US-001 | UI-17 |
| US-002 | UI-01 |
| US-003 | UI-02 |
| US-004 | UI-17, UI-18 |
| US-005 | UI-13 |
| US-006 | UI-17, UI-18 (inclui desativar e reativar) |
| US-007 | UI-03, UI-04, UI-05, UI-06 |
| US-008 | UI-06 |
| US-009 | UI-06 |
| US-010 | UI-19 |
| US-011 | UI-10 |
| US-012 | UI-22 |
| US-013 | UI-19 |
| US-014 | UI-20 |
| US-015 | UI-20, UI-17 |
| US-016 | UI-20 |
| US-017 | UI-21 |
| US-018 | UI-21 |
| US-019 | UI-08, UI-18, UI-21 |
| US-020 | UI-07, UI-30 |
| US-021 | UI-03 |
| US-022 | UI-03, UI-23 |
| US-023 | UI-24 |
| US-024 | UI-09 |
| US-025 | UI-24 |
| US-026 | UI-25 |
| US-027 | UI-04 |
| US-028 | UI-04, UI-11 |
| US-029 | UI-04 (carrinho), UI-11, UI-12 |
| US-030 | UI-11, UI-13 |
| US-031 | UI-12, UI-26 |
| US-032 | UI-26 |
| US-033 | UI-12, UI-26 |
| US-034 | UI-09 |
| US-035 | UI-09, UI-30 |
| US-036 | UI-23, UI-13, UI-14 |
| US-037 | UI-27, UI-18 |
| US-038 | UI-15 |
| US-039 | UI-15, UI-16 |
| US-040 | UI-05 |
| US-041 | UI-28 |
| US-042 | UI-16, UI-29 |
| US-043 | UI-13 (e seletor no cabeçalho de todas as telas) |
| US-044 | UI-32 |
| US-045 | UI-31 |
| US-046 | UI-03, UI-14 |
| US-047 | UI-03, UI-04, UI-09, UI-13, UI-19 (requisito transversal a todas as telas) |
| US-048 | UI-11 |
| US-049 | UI-15 |
| US-050 | — (Swagger/OpenAPI é documentação do desenvolvedor, fora das telas do produto) |
| US-051 | UI-03, UI-08 |
| US-052 | — (infraestrutura, 05 ADR-008) |
| US-053 | UI-30 (critérios e parâmetros) |
| US-054 | UI-13, UI-25 |
| US-055 | UI-32 |
| US-056 | — (*Won't have*) |
| US-057 | — (*Won't have*) |
| US-058 | — (*Won't have*) |
| US-059 | — (*Won't have*) |
| US-060 | UI-06 |
| US-061 | UI-13, UI-18 |
| US-062 | UI-23, UI-06 |
| US-063 | UI-25 |
| US-064 | UI-03 |
| US-065 | UI-09 |
| US-066 | UI-18 |
| US-067 | UI-09, UI-30 |
| US-068 | UI-04, UI-11 |
| US-069 | UI-32 |
| US-070 | — (infraestrutura, 05 ADR-001 e ADR-008) |
| US-071 | — (*Won't have*) |
| US-072 | — (*Won't have*) |
| US-073 (nova) | UI-19 |

**Lacunas de API:** liste aqui qualquer dado ou ação de tela sem endpoint correspondente. Cada item exige reabrir o 07 (nova versão) antes de fechar este documento.

| Tela | Dado/ação necessário | Endpoint existente? | Ação |
| :---- | :---- | :---- | :---- |
| UI-19 | "Repetir critérios da aula anterior": achar a aula anterior e ler os critérios lançados por aluno | Sim: `GET /aulas/{id}/criterios/anterior` (07 v3.0), só leitura, sem gravar | nenhuma |
| UI-03 | Convidado abrir o perfil de um aluno | Não (`GET /perfis/{alunoId}` exige login) | nenhuma: no MVP, as linhas do ranking não são tocáveis para o convidado (coerente com RNF-009) |
| UI-16 | Contadores de pendências (justificativas, pedidos, decisões de visitante) | Sim, derivados do `totalElements` das listas paginadas | nenhuma |
| UI-17 | Desativar ou reativar aluno | Sim: `PATCH /alunos/{id}/ativo` (07 v3.0) | nenhuma |
| UI-30 | Editar ou remover um versículo individual | Não (só `POST /versiculos/lote` e `GET`) | nenhuma: a tela lista e carrega em lote; correção de versículo é decisão futura |
| UI-15 | Abrir o item que originou o aviso (pedido, justificativa) | Parcial: a rota existe, e o 06 guarda `referencia_tipo` e `referencia_id`, mas o 07 não descreve o schema da resposta | nenhuma: conferir que o OpenAPI gerado inclui `referenciaTipo` e `referenciaId` |
| UI-06 | Ações sobre aulas e eventos pelo `id` | Parcial: o 07 não lista os campos da resposta do calendário | nenhuma: conferir que `GET /calendario` devolve o `id` de aulas e eventos |
| UI-09 | Painel de resumo (saldo, frequência, últimas 3 aulas, elegibilidade) | Sim: `GET /alunos/me/saldo` e `GET /alunos/me/desempenho` | nenhuma |
| Demais telas | Todos os dados e ações do inventário (seção 5\) | Sim | nenhuma |

Nenhuma lacuna exige reabrir o 07 nesta versão. O carrinho vive só na SPA (não há endpoint de carrinho); a compra é uma chamada a `POST /pedidos`.

## 10\. Checklist

- [x] Todo Must have coberto por tela e fluxo (US-044, US-045, US-047 e US-048, de requisitos não funcionais, aparecem nas telas UI-32, UI-31, telas principais e UI-11)  
- [x] Estados vazio/erro/carregando definidos  
- [x] Todo dado de tela mapeado a um endpoint do 07 (sem lacunas abertas)  
- [x] Wireframes do Autor conferidos e incorporados (seção 5.1)  
- [x] Coluna "Tela (UX)" da matriz do 04 preenchida (seção 9, para copiar)  
- [ ] Teste feito e ajustes aplicados *(plano na seção 8; execução A DEFINIR)*

---

## Pendências

- **A DEFINIR (Autor):** executar o teste de usabilidade (seção 8), escolher os participantes e registrar os problemas. Incluir uma tarefa de compra com carrinho de vários itens e outra com carrinho misto (físico e digital).  
- **A DEFINIR (Autor), confirmação rápida:** (a) o link "ver dracmas extras" do painel do Desempenho foi lido como "Ver extrato" completo; se a intenção era mostrar só extras e desafios, o extrato ganha um filtro por origem (o 07 já aceita o parâmetro `origem`); (b) o ícone da casa na barra inferior foi lido como Loja e a engrenagem como Perfil; (c) o aluno inativo mostra o nome de usuário com o texto "Jovem que não frequenta a EBD" abaixo.  
- **A DEFINIR (Autor), imagens:** o serviço de armazenamento (05, ADR-003) ainda não foi escolhido. A UI só precisa da URL; se as imagens de menores forem privadas, a tela de foto e o ranking passam a usar URL assinada, sem mudar o desenho.  
- **\[PROPOSTA\] a confirmar (Autor):** carrinho misto vira 2 pedidos e o cancelamento é do pedido inteiro (03 RF-016). Se o Autor preferir um pedido único com tipos mistos, a UI-11, a UI-12 e o wireframe 6.9 mudam.  
- **Confirmar (Autor):** a remoção de `usuario.avatar` do 06 (a foto fica em `fotoUrl`).  
- **Para o 04 (nova estória, pedida pelo Autor):** acrescentar a **US-073**, Should have, origem RF-006, jornada J-02 etapa 2 (O-05): *Como Professor, quero repetir os critérios da aula anterior, para lançar a aula em menos tempo.* Critérios de aceite sugeridos: (1) **dado** uma aula anterior do mesmo tipo com critérios lançados, **quando** toco em "Repetir critérios da aula anterior", **então** o rascunho é preenchido com todos os critérios de participação dos alunos marcados P hoje e nada é gravado até eu salvar; (2) **dado** um aluno que faltou hoje, **quando** repito os critérios, **então** ele é ignorado e o resumo informa quantos ficaram de fora; (3) **dado** que já existem critérios lançados na aula de hoje, **quando** repito, **então** nenhum critério é duplicado; (4) **dado** que não existe aula anterior com critérios, **quando** toco no atalho, **então** vejo uma mensagem e nada muda. Endpoint: `GET /aulas/{id}/criterios/anterior` (07 v3.0). Teste: caso E2E no 09\. Atualizar também a Matriz do 04 e o RF-006 do 03 (o 03 v2.5 já descreve o atalho; conferir o texto).  
- **Para o 04 (conferir):** as estórias de desativar aluno, reabrir trimestre, marcar a última aula, parâmetros e remoção de badge precisam constar na Matriz (UI-17, UI-23, UI-06, UI-30, UI-27); o 04 v2.1 só ajustou as estórias de imagem e de pedido.  
- **Para o 08\_2:** componentes novos ou alterados: carrinho (ícone com contador, linha de item com "−" e "+", total, aviso de 2 pedidos), cartão de produto com "Adicionar", badge de status de pedido sem mudança (o pedido tem itens), ação "Remover badge", indicador de serviço de imagens fora do ar, badges de decisão de visitante `APROVADO` e `MANTIDO`.  
- **Para o 09 (decidido, a escrever no 09):** transformar os fluxos 3.1 a 3.9 em casos E2E de interface, priorizando: login e primeiro acesso (3.1); lançar aula com e sem "Repetir critérios" (3.2); comprar com carrinho de vários itens, carrinho misto, loja bloqueada e produto gratuito (3.3); justificar e decidir, com reenvio e limite de 3 rejeições (3.5); rankings e desempenho com os filtros de escopo (3.6); convidado sem login (3.7). Os demais fluxos (3.4, 3.8 e 3.9) entram como Should. Os E2E em `staging` esperam a partida a frio com *timeout* de 90 s na primeira chamada e nova tentativa antes de falhar (05 §4).  
- **Para o 07 (decidido, sem reabertura):** ao gerar o OpenAPI, conferir que as notificações trazem `referenciaTipo` e `referenciaId`, que `GET /calendario` devolve o `id` de aulas e eventos e que `GET /aulas/{id}/criterios/anterior` devolve o código de cada critério por aluno (necessário ao atalho da UI-19).  
- **Para o 04 e o 03 (decidido):** a US-055 (navegador não suportado) fica como **\[SUPOSIÇÃO\]** e o aviso está na UI-32. Nenhuma mudança de texto é necessária.

## Premissas assumidas

- As telas do aluno seguem o wireframe do Autor. As telas do professor e do convidado, o calendário, o extrato, as faltas, os pedidos e a caixa de entrada não têm wireframe e seguem as propostas aprovadas pelo Autor; os pontos de entrada novos (sino e calendário no cabeçalho, links do Desempenho e da Loja) são **\[PROPOSTA\]**.  
- A barra inferior do aluno tem 5 abas na ordem Ranking, Desempenho, Materiais, Loja e Perfil. A tela de entrada do aluno é o Desempenho, pois reúne saldo, frequência e elegibilidade **\[PROPOSTA\]**. O convidado entra pelo Ranking.  
- A tela "Início do aluno" da v1.0 foi removida; o ID `UI-07` é o modal do presente de aniversário.  
- A SPA reduz as imagens no navegador antes do envio (05 ADR-003; 07 §3.3); a tela aceita arquivos de até 50 MB na escolha e informa o limite. A API devolve a URL da imagem no serviço de armazenamento (A DEFINIR); a tela exibe URLs e nunca ids de imagem.  
- A interface é a mesma SPA para os três perfis (07 §1); o menu e as ações visíveis mudam conforme o perfil, e a autorização de verdade é sempre do back-end (RNF-004).  
- O convidado vê calendário, rankings, produtos e materiais (07 §3.4, Aut.), só com nome de usuário nos rankings.  
- Nas telas públicas, o "Nome do aluno" do wireframe é o nome de usuário (RNF-009, US-046).  
- O atalho "Repetir critérios da aula anterior" copia todos os critérios de participação lançados na aula anterior do mesmo tipo (Aut.), só para os presentes hoje, sem gravar até o professor salvar; usa os endpoints que já existem.  
- Acessibilidade formal (WCAG) está fora desta versão (RNF-010, US-071, Aut.). Aplicam-se apenas as boas práticas da seção 1, sem compromisso de conformidade.  
- O fuso e o dia da semana (domingo a sábado) da loja são os do 07 (`America/Recife`); a SPA exibe as datas já no fuso local.  
- O carrinho da loja existe só na SPA até a confirmação; a compra é uma chamada a `POST /pedidos` com todos os itens (07 §4.7).  
- A SPA consulta `GET /notificacoes/contagem` de tempos em tempos e chama `POST /aniversario/resgatar` uma vez por dia (07, Pendências para o 08\_1). A frequência exata é **\[PROPOSTA\]** (sugestão: a cada 60 s com a aba ativa).  
- Em UI-19, o lançamento de frequência e o de critérios são dois envios separados (`PUT .../frequencias` e `POST .../criterios`), como no 07; o critério só é permitido a quem já está com P salvo.  
- O professor é o único com acesso a telas de gestão e à auditoria (US-044, 07 §3).  
- Dados de alunos reais não aparecem em protótipos, telas de teste nem em `staging` (RNF-009).