# EBD 2.0

**Versão do documento:** 1.1 \| **Data:** 11/12/2026  
**Documento:** Especificação de User Interface (UI) & Design System  
*Documento complementar aos Requisitos (03 v2.6), às Estórias (04 v2.1), ao Design de API (07 v3.0) e à Especificação de UX (08\_1 v1.2). A stack do front-end vem do 03\. Alimenta a implementação do front-end e os testes de interface do 09\.*

---

## Equipe de desenvolvimento

- **Desenvolvedor, Product Owner e Professor (único usuário professor):** Valdir Zeferino Lourenço da Luz

---

> **Fontes:** **03** \= `03_analise_requisitos.md` v2.6; **04** \= `04_estorias_backlog.md` v2.1; **05** \= `05_planejamento_infra.md` v3.4; **07** \= `07_design_api.md` v3.0; **08\_1** \= `08_1_especificacao_ux.md` v1.2 (telas `UI-01` a `UI-32`, wireframes e mensagens); **Marca** \= imagem "IEADALPE \- Official Brand Colors" anexada pelo Autor em 05/11/2026 (logotipo, 4 cores oficiais com hexadecimal, tipografia e exemplo de aplicação); **Aut.** \= esclarecimentos do Autor. Itens sem fonte são **\[SUPOSIÇÃO\]**; decisões de design minhas que o Autor ainda não validou são **\[PROPOSTA\]**; onde falta informação, está escrito **A DEFINIR**.

> **O que mudou na v1.1 (alinhamento ao 08\_1 v1.2 e ao 07 v3.0):** novos componentes de **carrinho** da loja (ícone com contador, linha de item com "−" e "+", total e aviso de 2 pedidos); cartão de produto com "Adicionar"; pedido com lista de itens; ação "Remover badge"; aviso de **serviço de imagens fora do ar**; campo de imagem como URL devolvida pela API; badges de decisão de visitante `APROVADO` e `MANTIDO`; telas UI-17, UI-23, UI-25, UI-27 e UI-30 com as ações novas. **Tokens, contrastes e identidade visual não mudaram.**

> **Identidade visual (fonte: Marca).** O projeto é feito para a IEADALPE (Brief §3) e usa a identidade da igreja. Os valores **oficiais** são: Azul Profundo `#003366`, Verde Escuro `#006633`, Off-white `#F5F5F0` e Cinza Ardósia `#333333`; logotipo em arco com pomba, livro aberto com globo e chama, dentro de um anel em degradê azul para verde; tipografia sem serifa geométrica, que identifiquei visualmente como **Montserrat \[PROPOSTA; o Autor confirma\]**. **Tudo o que não é um desses quatro valores** (tons escuros do tema escuro, cores de feedback, tons de apoio, medalhas) é **\[PROPOSTA\]**, derivado da marca e com o contraste calculado na seção 4\. O texto do cartão de visita da imagem está ilegível e foi ignorado.

> **Escopo de acessibilidade (decisão do Autor, 03 RNF-010; 08\_1 §1; US-071 *Won't have*).** A conformidade formal com o WCAG está fora desta versão. Mesmo assim, o prompt deste documento pede o cálculo dos contrastes: eles estão calculados e a meta de projeto é **atender ao AA como boa prática de custo baixo**, sem compromisso de conformidade nem auditoria. Onde este documento diz "AA", leia "meta de projeto, não requisito".

---

## 1\. Guia de Estilo

### 1.1 Paleta de Cores (tokens)

O sistema tem **dois temas** (claro e escuro, RF-024, US-043, seletor no canto superior direito de todas as telas, 08\_1 §1). Os tokens têm o mesmo nome nos dois temas; o valor muda.

#### Tema claro

| Token | Hex | Uso | Contraste (calculado) |
| :---- | :---- | :---- | :---- |
| `color-primary` | `#003366` (Marca: Azul Profundo) | Ações principais, títulos, ícones ativos, painel de resumo | 12,61:1 com texto branco; 11,53:1 com `color-bg` |
| `color-primary-dark` | `#002244` **\[PROPOSTA\]** | Hover e pressionado do botão primário | 16,00:1 com texto branco |
| `color-secondary` | `#006633` (Marca: Verde Escuro) | Ações secundárias, links de destaque, sucesso, "pontos fortes" | 7,12:1 com texto branco; 6,51:1 com `color-bg` |
| `color-text` | `#333333` (Marca: Cinza Ardósia) | Texto principal | 11,55:1 sobre `color-bg`; 12,63:1 sobre `color-surface` |
| `color-text-muted` | `#595954` **\[PROPOSTA\]** | Texto de apoio, legendas, valores secundários | 6,44:1 sobre `color-bg`; 7,04:1 sobre `color-surface` |
| `color-bg` | `#F5F5F0` (Marca: Off-white) | Fundo das telas | — |
| `color-surface` | `#FFFFFF` **\[PROPOSTA\]** | Cartões, modais, campos | — |
| `color-surface-muted` | `#E4E4DE` **\[PROPOSTA\]** | Aluno inativo (cinza), linhas de apoio, skeleton | texto `color-text-muted` com 5,52:1; `color-text` com 9,90:1 |
| `color-border` | `#CFCFC8` **\[PROPOSTA\]** | Divisores e bordas decorativas (sem função de informação) | decorativo, sem exigência |
| `color-border-input` | `#767670` **\[PROPOSTA\]** | Borda de campos e controles | 4,18:1 sobre `color-bg`; 4,57:1 sobre `color-surface` |
| `color-success` | `#006633` (= secundária) | Feedback de sucesso, presença (P) | 6,51:1 sobre `color-bg` |
| `color-warning` | `#8A5A00` **\[PROPOSTA\]** | Aviso (pendente, loja bloqueada) | 5,42:1 sobre `color-bg`; 5,93:1 sobre `color-surface` |
| `color-error` | `#B3261E` **\[PROPOSTA\]** | Erro, falta (F), ação destrutiva | 5,98:1 sobre `color-bg`; 6,54:1 com texto branco |
| `color-info` | `#0B5CAD` **\[PROPOSTA\]** | Informação, falta justificada (FJ), pedido "feito" | 6,10:1 sobre `color-bg`; 6,67:1 com texto branco |
| `color-panel` | `#003366` (= primária) | Painel escuro de resumo do Desempenho (UI-09, Wire.) | `#F5F5F0` sobre ele: 11,53:1; `#C9D6E3` (texto de apoio): 8,53:1 |
| `color-focus` | `#0B5CAD` **\[PROPOSTA\]** | Anel de foco | 6,10:1 sobre `color-bg` |
| `color-rank-gold` | `#A67C00` **\[PROPOSTA\]** | Borda do 1º lugar | 3,49:1 sobre `color-bg`; 3,82:1 sobre `color-surface` |
| `color-rank-silver` | `#6B7280` **\[PROPOSTA\]** | Borda do 2º lugar | 4,42:1 sobre `color-bg`; 4,83:1 sobre `color-surface` |
| `color-rank-bronze` | `#B45309` **\[PROPOSTA\]** | Borda do 3º lugar (laranja do wireframe) | 4,59:1 sobre `color-bg`; 5,02:1 sobre `color-surface` |

#### Tema escuro

Derivado do Cinza Ardósia da marca, mais escuro, para o texto Off-white da marca ter contraste alto. Todos os valores abaixo são **\[PROPOSTA\]**, exceto o texto Off-white (Marca).

| Token | Hex | Uso | Contraste (calculado) |
| :---- | :---- | :---- | :---- |
| `color-primary` | `#7FB2E5` | Ações principais (azul-claro derivado do Azul Profundo) | 7,89:1 sobre `color-bg`; texto `#16191D` sobre ele: 7,89:1 |
| `color-primary-dark` | `#9CC4EC` | Hover do botão primário (mais claro, pois o fundo é escuro) | calculado na implementação, ≥ 7:1 esperado **\[SUPOSIÇÃO\]** |
| `color-secondary` | `#5FC48A` | Ações secundárias, sucesso, "pontos fortes" | 8,19:1 sobre `color-bg`; texto `#16191D` sobre ele: 8,19:1 |
| `color-text` | `#F5F5F0` (Marca: Off-white) | Texto principal | 16,12:1 sobre `color-bg`; 14,12:1 sobre `color-surface` |
| `color-text-muted` | `#B8C0C8` | Texto de apoio | 9,58:1 sobre `color-bg`; 8,39:1 sobre `color-surface` |
| `color-bg` | `#16191D` | Fundo das telas | — |
| `color-surface` | `#20252A` | Cartões, modais, campos | — |
| `color-surface-muted` | `#2E343A` | Aluno inativo, skeleton | `color-text-muted` com 6,84:1 |
| `color-border` | `#3A4148` | Divisores decorativos | decorativo |
| `color-border-input` | `#8A939C` | Borda de campos | 5,65:1 sobre `color-bg`; 4,95:1 sobre `color-surface` |
| `color-success` | `#5FC48A` | Sucesso, presença (P) | 8,19:1 sobre `color-bg` |
| `color-warning` | `#E6B84C` | Aviso | 9,51:1 sobre `color-bg`; 8,33:1 sobre `color-surface` |
| `color-error` | `#FF8A80` | Erro, falta (F), destrutivo | 7,72:1 sobre `color-bg`; 6,77:1 sobre `color-surface` |
| `color-info` | `#7FB2E5` | Informação, FJ, pedido "feito" | 7,89:1 sobre `color-bg`; 6,92:1 sobre `color-surface` |
| `color-panel` | `#14283D` | Painel de resumo do Desempenho | `#F5F5F0`: 13,71:1; `#C9D6E3`: 10,15:1 |
| `color-focus` | `#7FB2E5` | Anel de foco | 7,89:1 sobre `color-bg` |
| `color-rank-gold` | `#D4AF37` | Borda do 1º lugar | 8,39:1 sobre `color-bg` |
| `color-rank-silver` | `#A8B0B8` | Borda do 2º lugar | 8,03:1 sobre `color-bg` |
| `color-rank-bronze` | `#E08A4A` | Borda do 3º lugar | 6,64:1 sobre `color-bg` |

#### Fundos de apoio dos badges de status (par texto \+ fundo)

Usados na seção 2 (badge de status). O texto do badge usa a cor do estado; o fundo é um tom claro (tema claro) ou escuro (tema escuro) da mesma família.

| Estado | Claro: texto sobre fundo | Razão | Escuro: texto sobre fundo | Razão |
| :---- | :---- | :---- | :---- | :---- |
| Primário | `#003366` sobre `#E8EEF5` | 10,80:1 | `#7FB2E5` sobre `#14283D` | 6,71:1 |
| Sucesso | `#006633` sobre `#E3F1E9` | 6,11:1 | `#5FC48A` sobre `#163324` | 6,36:1 |
| Informação | `#0B5CAD` sobre `#E3EEF9` | 5,67:1 | `#7FB2E5` sobre `#14283D` | 6,71:1 |
| Aviso | `#8A5A00` sobre `#FBF1DC` | 5,28:1 | `#E6B84C` sobre `#3A2E10` | 7,18:1 |
| Erro | `#B3261E` sobre `#FBE7E5` | 5,50:1 | `#FF8A80` sobre `#3A1B19` | 6,81:1 |
| Neutro | `#595954` sobre `#E4E4DE` | 5,52:1 | `#B8C0C8` sobre `#2E343A` | 6,84:1 |

#### Degradê da marca

`--gradient-brand: linear-gradient(135deg, #003366 0%, #006633 100%)`, inspirado no anel do logotipo (azul para verde). É **decorativo**: faixa do cabeçalho, tela de partida a frio (UI-32) e fundo do selo "Aluno acima da média". Texto sobre o degradê usa `#F5F5F0`, com no mínimo 6,51:1 (pior ponto, na extremidade verde). Não é usado em texto corrido nem em controles.

> **Regra de uso (Marca):** o Azul Profundo é a cor dominante; o Verde Escuro é de apoio e de sucesso. Não criar novas cores de marca: qualquer cor nova entra neste documento, com contraste calculado, antes de ir para o código. Texto normal exige ≥ 4,5:1 e texto grande ou ícone ≥ 3:1, como **meta de projeto** (RNF-010, seção "Escopo de acessibilidade" acima). Cor nunca é o único sinal de estado (08\_1 §1).

### 1.2 Tipografia (em px/rem, sem misturar pt)

Família: **Montserrat** (Marca; **\[PROPOSTA\]** a confirmar), com fallback `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`. Base de 16 px \= 1 rem. Os tamanhos abaixo valem para o celular (mobile-first); no PC, `font-h1` sobe para 30 px **\[PROPOSTA\]**.

| Token | Tamanho | Peso | Line height | Uso |
| :---- | :---- | :---- | :---- | :---- |
| `font-display` | 32px (2rem) | 700 | 1.1 | Saldo de dracmas no painel de resumo e na Loja (UI-09, UI-04) |
| `font-h1` | 26px (1.625rem) | 700 | 1.2 | Títulos de página ("Ranking de dracmas", "Materiais da EBD") |
| `font-h2` | 20px (1.25rem) | 600 | 1.3 | Seções (pontos fortes, sugestão, badges) |
| `font-h3` | 16px (1rem) | 600 | 1.35 | Título de cartão, nome de usuário nos rankings |
| `font-body` | 16px (1rem) | 400 | 1.5 | Texto corrido e campos (16 px evita o zoom automático do iOS nos campos) |
| `font-body-sm` | 14px (0,875rem) | 400 | 1.45 | Textos de apoio, linhas do extrato, notificações |
| `font-caption` | 12px (0,75rem) | 500 | 1.4 | Rótulos, badges, legendas dos ícones da barra inferior |
| `font-button` | 15px (0,9375rem) | 600 | 1.2 | Texto de botões |
| `font-numeric` | herda | 600, `tabular-nums` | — | Dracmas, posições e pontos (alinhamento de colunas) |

Pesos usados: 400, 500, 600, 700\. Fonte carregada **junto com a aplicação** (pacote npm `@fontsource/montserrat`, só os pesos acima, subconjunto latino com acentos), sem chamada a servidor externo **\[PROPOSTA\]**: a partida a frio da Render já é lenta (05, ADR-001), e uma fonte externa a pioraria. `font-display: swap`. Texto de interface em português, com acentos.

### 1.3 Espaçamento e Grid

`space-xxs 4 | xs 8 | sm 16 | md 24 | lg 32 | xl 48` (px; em `rem`: 0,25 / 0,5 / 1 / 1,5 / 2 / 3).

- **Grid:** 4 colunas no celular, 8 no tablet e 12 no PC; margem lateral de 16 px (celular), 24 px (tablet) e 32 px (PC); calha de 16 px. Conteúdo com `max-width: 1280px` no PC.  
- **Raios:** `radius-sm 4px` (campos, badges), `radius-md 8px` (botões, cartões de produto), `radius-lg 16px` (cartões de ranking, modais, painel de resumo), `radius-full 9999px` (avatar, chips de filtro).  
- **Sombras** (só no tema claro; no escuro, a elevação vem do `color-surface`):  
  - `shadow-sm`: `0 1px 2px rgba(51,51,51,0.10)` (cartões)  
  - `shadow-md`: `0 4px 12px rgba(51,51,51,0.12)` (cabeçalho fixo, barra inferior)  
  - `shadow-lg`: `0 12px 32px rgba(51,51,51,0.18)` (modais)  
- **Alvos de toque:** mínimo de 44 × 44 px (08\_1 §1), com 8 px entre alvos vizinhos.  
- **Borda do top 3:** 3 px (a cor sozinha não basta: leva também número e ícone de medalha, 08\_1 §5.1).  
- **Barra inferior do aluno:** 64 px de altura mais a área segura do aparelho (`env(safe-area-inset-bottom)`).

### 1.4 Ícones

Biblioteca **Lucide** (`lucide-react`), traço de 2 px, cantos arredondados, 24 px por padrão (20 px dentro de badges e 16 px em texto) **\[PROPOSTA\]**. Todo ícone que carrega significado tem rótulo de texto ou `aria-label`; ícone decorativo leva `aria-hidden`. Mapeamento fixo:

| Significado | Ícone Lucide | Observação |
| :---- | :---- | :---- |
| Aba Ranking | `bar-chart-3` | Wire.: "gráfico de barras" |
| Aba Desempenho | `line-chart` | Wire.: "gráfico de linha" |
| Aba Materiais | `book-open` | Wire.: "livro" |
| Aba Loja | `home` | Wire.: "casa", lida como Loja (08\_1 §5.1, **\[SUPOSIÇÃO\]**); `store` é a alternativa se o Autor preferir |
| Aba Perfil | `settings` | Wire.: "engrenagem" |
| Calendário | `calendar` | cabeçalho |
| Caixa de entrada | `bell` | com contador |
| Tema claro/escuro | `sun` / `moon` | seletor |
| Medalhas do top 3 | `medal` (1, 2, 3 dentro do ícone) | com número |
| Ponto forte / a melhorar | `arrow-up` / `arrow-down` | verde / vermelho \+ seta |
| Sugestão | `lightbulb` | Wire. |
| Câmera da foto | `camera` | Wire. |
| Presença / falta / justificada | `check` / `x` / `file-check` | além de P, F e FJ em texto |
| Alerta, erro, sucesso, informação | `alert-triangle`, `alert-circle`, `check-circle`, `info` | feedback |

O **logotipo** (arco com pomba, livro com globo e chama, anel em degradê) vem do arquivo da igreja: **A DEFINIR: arquivo vetorial (SVG) do logotipo e versão para fundo escuro.** Enquanto não existir, o protótipo usa a imagem da Marca. Regras de uso **\[PROPOSTA\]**: altura mínima de 40 px; área de respiro igual à largura do "I" de "IEADALPE" ao redor; no tema escuro, o logotipo vai sobre uma pastilha `#F5F5F0` (as letras azuis do logotipo não têm contraste suficiente sobre `#16191D`); não recolorir, não girar, não esticar.

---

## 2\. Componentes e Estados

Todos os componentes existem nos dois temas e usam só os tokens da seção 1\. Estados mínimos: normal, hover (só PC), foco, pressionado, desabilitado e, onde couber, carregando e erro. O texto de cada mensagem vem do 08\_1 §7.

| Componente | Variações | Estados | Notas |
| :---- | :---- | :---- | :---- |
| Botão | primário (`color-primary`, texto branco), secundário (`color-secondary`), outline (borda `color-primary`), perigo (`color-error`), texto | normal, hover (escurece 8%; no escuro, clareia), foco, pressionado, desabilitado (opacidade 45%, sem sombra, `aria-disabled`), carregando (spinner e texto mantido) | Altura 48 px (celular) e 44 px (PC); "Confirmar" da compra desabilita no primeiro toque (US-029, 07 §9). Botão desabilitado por regra (loja bloqueada) mostra o motivo ao toque (08\_1 §6.3), por isso usa `aria-disabled` e não `disabled` |
| Campo de entrada | texto, senha (com mostrar/ocultar), texto longo (justificativa, contador até 5.000), select, checkbox, radio, data, busca, arquivo (foto e imagens: até 50 MB na escolha; a SPA reduz e a API devolve a URL) | padrão, foco, preenchido, erro (ícone \+ texto \+ borda `color-error`), desabilitado | Rótulo sempre visível acima do campo; erro inline abaixo, ligado por `aria-describedby`; fonte 16 px |
| Chip de filtro (seletor) | "Dracmas / Desempenho", "Geral / Trimestre atual", "Todos / Físicos / Digitais" | selecionado (fundo `color-primary`, texto invertido e ícone `check`), não selecionado (outline), foco | Grupo de opções exclusivas (`role="radiogroup"`); usado em UI-03, UI-04, UI-09, UI-26 |
| Barra de navegação inferior | aluno (5 abas: Ranking, Desempenho, Materiais, Loja, Perfil); convidado (Ranking, Materiais, Loja, Entrar) | aba ativa (ícone e rótulo em `color-primary` \+ indicador de 3 px), inativa, foco | Ícone com rótulo de 12 px sempre visível; fixa na base, 64 px; vira menu superior a partir de 1024 px (08\_1 §6.2) |
| Cabeçalho | com calendário, sino com contador e seletor claro/escuro | sino sem aviso, com contador (número em `color-error` com texto branco, "9+" a partir de 10), foco | Presente em todas as telas (08\_1 §4); faixa fina com `gradient-brand` **\[PROPOSTA\]** |
| Cartão de ranking | normal, do próprio aluno logado (realçado com fundo `color-surface-muted` e rótulo "você"), top 1/2/3 (borda 3 px \+ medalha \+ número), inativo (cinza) | normal, top 3, inativo, tocável (aluno) ou não tocável (convidado), foco | Mostra o `background` do aluno atrás do cartão (com película `color-surface` a 85% sobre a imagem, para o texto manter contraste), foto em círculo de 48 px, nome de usuário (`font-h3`) e valor com "Dracmas" (`font-numeric`). Inativo: `color-surface-muted`, "Jovem que não frequenta a EBD" e "?? Dracmas", sem posição (08\_1 §7) |
| Painel escuro de resumo | com elegibilidade cumprida, em risco | carregando (skeleton), sucesso, aviso | Fundo `color-panel`, texto `#F5F5F0`; saldo em `font-display`; "Últimas 3 aulas" com ícones `check`/`x`/`file-check` \+ texto; link "Ver extrato". Raio 16 px |
| Gráfico de teia (7 eixos) | com e sem média da turma | vazio, carregando | Série do aluno em `color-primary` (traço cheio) e média da turma em `color-text-muted` (traço tracejado), diferença também por padrão de linha, não só por cor; rótulos dos 7 eixos em `font-caption`; tabela equivalente oculta com os valores (`aria-describedby`). Biblioteca: Recharts `RadarChart` **\[PROPOSTA\]** |
| Lista de pontos fortes e a melhorar | fortes (`arrow-up`, `color-success`), a melhorar (`arrow-down`, `color-error`) | vazia ("sem dados") | Cada item: ícone \+ nome do critério em texto |
| Caixa de sugestão | sugestão (`lightbulb`), incentivo ("Aluno acima da média") | sem mensagem (não aparece, RF-018) | Fundo `color-surface`, borda esquerda de 4 px em `color-warning` |
| Selo e badge de conquista | 100% presença, Aluno modelo, Professor, Presença única, Aluno acima da média, personalizados | conquistado (colorido), bloqueado (não exibido; só os conquistados aparecem, 08\_1 §6.6) | Imagem circular de 56 px \+ nome em `font-caption` abaixo; imagens vêm do professor (RF-019). "Aluno acima da média" tem aro com `gradient-brand` |
| Ação "Remover badge" (professor) | botão de texto com ícone `x` ao lado do badge, na ficha do aluno (UI-18) e em UI-27 | normal, confirmação (modal destrutivo), carregando | Remove só do aluno; o badge removido não volta sozinho (RF-019). Mensagem do 08\_1 §7 |
| Cartão de produto | físico, digital, **grátis**, **em breve**, **já adquirido**, bloqueado, inativo (só professor) | normal, bloqueado (botão `aria-disabled`), no carrinho (botão vira "No carrinho" com "−" e "+"), foco | Imagem 1:1 (URL da API), nome, preço em dracmas com `font-numeric`, botão ("Adicionar", "Obter", "Você já tem"); rótulos "grátis" e "em breve" como badge neutro. Digital: sem "+" (sempre 1). Grade de 2 colunas no celular, 3 a 4 no PC |
| Carrinho (ícone e janela de confirmação) | ícone com contador no topo da Loja; janela com lista de itens, total, saldo antes e depois e aviso "2 pedidos" | vazio, com itens, saldo insuficiente (texto com quanto falta), bloqueado, carregando (botão "Confirmar" desabilitado após o 1º toque) | Cada linha: miniatura, nome, `quantidade × preço = subtotal` em `font-numeric`, "−" e "+" de 44 px (só físico) e remover; total em `font-h2`; aviso com `info` e ícone `info`. O carrinho existe só na SPA até a confirmação (08\_1 §6.3) |
| Banner de aviso | loja bloqueada, loja fechada na semana, elegibilidade em risco, partida a frio, navegador não suportado | visível, dispensável (só informativos) | Ícone \+ texto \+ link de ação; `role="status"` (ou `alert` se for erro); cor do estado \+ ícone (08\_1 §7) |
| Aviso de serviço de imagens fora do ar | inline sob o campo de arquivo (foto, produto, badge, material) | visível, com "Tentar de novo" | Usa `color-error` \+ ícone `alert-circle`; mantém o resto do formulário preenchido (`ARMAZENAMENTO_INDISPONIVEL`, 07 §6) |
| Badge de status | **Pedido:** FEITO (info), COMPRADO (aviso), ENTREGUE (sucesso), CANCELADO (neutro), CONCLUIDO (sucesso); o pedido mostra a lista de itens e o total. **Justificativa:** PENDENTE (aviso), ACEITA (sucesso), REJEITADA (erro). **Frequência:** P (sucesso), F (erro), FJ (info). **Aluno:** INATIVO (neutro). **Decisão de visitante:** PENDENTE (aviso), APROVADO (sucesso), MANTIDO (neutro) | — | **Cor \+ ícone \+ texto** (nunca só cor); pares de cor da seção 1.1; texto em caixa normal ("Feito", "Comprado"), não em maiúsculas |
| Cartão de aluno do lançamento (UI-19) | presente (P), falta (F), falta justificada (FJ), sem situação | critérios habilitados só com P; critério marcado; erro por linha (`ALUNO_NAO_PRESENTE`, `CRITERIO_DUPLICADO`) | Três botões de situação (segmento) com 44 px; critérios como chips alternáveis com a dracma ao lado ("Bíblia 4"); resumo fixo no rodapé com total de dracmas; no PC vira linha de tabela |
| Atalhos em lote | "Marcar todos P", "Repetir critérios da aula anterior" | normal, carregando, sem aula anterior (aviso), concluído (toast \+ resumo) | Botões outline lado a lado; o resumo diz quantos alunos foram preenchidos e quantos ficaram de fora (08\_1 §6.1) |
| Calendário mensal | mês com marcações: EBD (círculo), doutrina (triângulo), evento (losango), cancelada (✕) | dia vazio, dia com aula, dia com evento, dia selecionado, hoje (anel), dia de outro mês (texto `color-text-muted`) | A forma da marcação, além da cor, identifica o tipo (legenda fixa abaixo); o evento pode ter cor do professor (`cor`), só como destaque: o título aparece em texto no painel do dia; painel do dia abaixo no celular e ao lado no PC |
| Tabela | simples, ordenável (professor: alunos, pedidos, auditoria, justificativas) | vazia, carregando (skeleton), linha selecionada | Vira lista de cartões abaixo de 640 px; cabeçalho fixo no PC; rolagem horizontal só dentro do contêiner da tabela, nunca da página |
| Modal / Confirmação | padrão (aniversário, confirmar compra, rascunho não salvo), destrutivo (cancelar pedido, remover aula) | aberto, carregando, fechado | Foco preso dentro do modal, `Esc` fecha, foco volta ao botão de origem; fundo escurecido a 60% de `#16191D`; botão "Confirmar" desabilitado após o primeiro toque; modal de aniversário com confete decorativo desligado se `prefers-reduced-motion` |
| Toast / Alerta | sucesso, erro, aviso, informação | visível 5 s, com ação "Desfazer" quando existir | `aria-live="polite"` (sucesso e info) ou `assertive` (erro); posição acima da barra inferior; não some sozinho se tiver ação |
| Item de notificação | não lida (negrito \+ marcador de 8 px, **não só cor**), lida | com origem (leva à tela UI-12 ou UI-10) | Data (`font-caption`), valor "+25" em `font-numeric`, texto da mensagem (UI-15) |
| Paginação / Filtros / Busca | paginação por página, "Carregar mais" no celular, filtro por status, busca por usuário | primeira página, última página, vazia | Segue o envelope de página do 07 §5 (`page`, `size`, `totalElements`, `totalPages`, `last`); tamanho padrão 20, máximo 100 |
| Estados vazio e carregando | skeleton, ilustração \+ CTA, tela de "acordando o sistema" | — | Mensagens do 08\_1 §7; skeleton com `color-surface-muted`, animação de brilho de 1,2 s (desligada com `prefers-reduced-motion`); partida a frio: banner após 5 s com "Estamos acordando o sistema..." sobre `gradient-brand` (UI-32) |
| Avatar | com foto (URL), sem foto (imagem padrão com iniciais do usuário), com `background` (URL da imagem do produto digital) | normal, imagem não carregou (volta à imagem padrão) | Círculo de 48 px (ranking), 96 px (perfil), com câmera de 36 px no canto no perfil do próprio aluno (UI-13). `<img>` com `loading="lazy"`, `width` e `height` e `onError` para a imagem padrão |
| Menu do professor | menu lateral fixo (PC), gaveta (celular) | item ativo, recolhido, com contador (justificativas e pedidos pendentes) | Estrutura do mapa do 08\_1 §4; no celular, abre por botão no cabeçalho |

---

## 3\. Telas Principais e Protótipo

As telas e seus IDs são os do inventário do 08\_1 §5. Todas as telas do aluno seguem os wireframes do Autor (08\_1 §5.1 e §6); as do professor e do convidado seguem as propostas aprovadas por ele.

- **Link do protótipo (Figma):** **A DEFINIR: o protótipo de alta fidelidade ainda não existe.** Até lá, a especificação desta seção e os tokens da seção 6 são a referência. O link entra aqui quando o Autor criar o arquivo no Figma.  
- **Fidelidade:** wireframes de baixa fidelidade (08\_1 §6) \+ esta especificação; protótipo clicável em **alta fidelidade A DEFINIR**. \| **Fluxos cobertos:** 3.1 a 3.9 do 08\_1.

### 3.1 Telas e aplicação do design system

Cada linha diz o que a tela usa do design system. Telas marcadas com ★ cobrem estórias *Must have* (04) e têm prioridade de implementação: a coluna "Estórias" repete a do 08\_1 §5 e o conjunto completo está na matriz do 04\.

| ID | Tela | Layout e componentes principais | Estórias *Must* cobertas |
| :---- | :---- | :---- | :---- |
| UI-01 ★ | Login | Logotipo (80 px) sobre `gradient-brand` \+ cartão com campos usuário e senha, botão primário, link "Entrar como convidado"; estados: bloqueado (aviso de tempo) e partida a frio | US-002 |
| UI-02 ★ | Troca de senha | Cartão central, 2 campos de senha com regra visível (8 a 72 caracteres), botão primário; sem navegação (obrigatória) | US-003 |
| UI-03 ★ | Rankings (Wire.) | Cabeçalho, título, dois grupos de chips (ranking e escopo), lista de cartões de ranking (top 3 com borda, medalha e número), barra inferior; duas colunas no PC | US-021, US-022, US-046, US-047 |
| UI-04 ★ | Loja (Wire.) | Foto (atalho ao Perfil) \+ saldo em `font-display`, link "Meus pedidos", ícone do carrinho, chips de tipo, banner de acesso, grade de cartões de produto, janela do carrinho (UI-11) | US-026 a US-029 (aluno), US-047 |
| UI-05 | Materiais (Wire.) | Três cartões grandes (revistas, vídeos, ebooks) → lista de previews da categoria; link abre em nova aba | US-007 (Should) |
| UI-06 ★ | Calendário | Calendário mensal, legenda, painel do dia; professor: botões "Gerar aulas", "Cancelar", "Realocar", "Lançar aula" | US-008, US-009 |
| UI-07 | Presente de aniversário | Modal com versículo (`font-h3`, itálico não usado) e dracmas em `font-display` | — (Could, US-020) |
| UI-08 ★ | Saldo e extrato | Saldo no topo, lista paginada de lançamentos (origem com ícone, valor com sinal e cor \+ sinal "+" ou "−" em texto), filtro por origem | US-019 |
| UI-09 (Wire.) | Desempenho | Painel escuro de resumo, chips Geral/Trimestre atual, teia, pontos fortes e a melhorar, caixa de sugestão | US-024 (Should), US-047 |
| UI-10 ★ | Minhas faltas e justificativas | Lista de faltas com badge de status, campo de texto longo com contador (5.000), botão "Enviar justificativa" | US-011 |
| UI-11 ★ | Confirmar compra | Modal do carrinho: itens com quantidade, total, saldo antes e depois, aviso de 2 pedidos, botões "Cancelar" e "Confirmar" | US-029, US-048 |
| UI-12 ★ | Meus pedidos | Lista de pedidos com itens, total e badge de status e botão "Cancelar pedido" (só em "Feito") | US-029, US-031 |
| UI-13 (Wire.) | Perfil e configurações | `background` \+ foto com câmera, nome de usuário, nome cadastrado (só o próprio), bio, badges, menu "Minha conta" | US-047 |
| UI-14 | Perfil de um aluno | Igual à UI-13, sem câmera, nome cadastrado e menu | — (Must só no 046, coberto na UI-03) |
| UI-15 (Wire.) | Caixa de entrada | Lista de itens de notificação, "Ler todas"; professor: botão "Nova mensagem" | — (Should) |
| UI-16 ★ | Painel do professor | Cartões de pendências com contador (justificativas, pedidos, visitantes, ausentes) e estado "Tudo em dia" | US-042 (Should) |
| UI-17 ★ | Alunos (lista e cadastro) | Tabela/cartões com busca e badge de inativo; formulário de cadastro com senha temporária; ação "Desativar" e "Reativar" com confirmação | US-001, US-004 |
| UI-18 ★ | Ficha do aluno | Abas (Desempenho, Extrato, Frequência, Pedidos, Perfil) reaproveitando os componentes do aluno, com chips Geral/Trimestre | US-019 |
| UI-19 ★ | Lançamento da aula | Lista de cartões de aluno, atalhos em lote, resumo fixo no rodapé, botões "Salvar frequência" e "Salvar critérios"; tabela no PC | US-010, US-013, US-047 |
| UI-20 ★ | Visitantes | Lista, formulário de visita, pendências da 3ª visita com botões "Aprovar como aluno" e "Manter" | US-014 |
| UI-21 ★ | Dracmas | Formulário (aluno, tipo, valor, motivo), indicador de extras restantes, saldo inicial, ajuste a crédito e remoção limitada ao saldo | US-017 |
| UI-22 ★ | Justificativas | Lista de pendentes com texto, botões "Aceitar" e "Rejeitar" | US-012 |
| UI-23 ★ | Períodos e encerramento | Lista de trimestres (semestres derivados só como informação), formulário com início e fim (início \= dia seguinte ao fim do anterior), botões "Encerrar trimestre" e "Reabrir" com modal | US-062 |
| UI-24 ★ | Premiação e histórico | Top 3 elegíveis com frequência e status, lista de trimestres arquivados | US-023 |
| UI-25 ★ | Produtos e backgrounds | Tabela de produtos, formulário com preço (vazio \= "em breve", 0 \= grátis), envio de imagem (obrigatória no digital; é o background) | US-026 |
| UI-26 ★ | Pedidos (professor) | Chips "A comprar / Comprados / Todos", consolidado por produto, cartões por aluno com ações | US-032, US-033 |
| UI-27 | Badges | Lista e formulário (nome, descrição, imagem), concessão manual e remoção do badge de um aluno | — (Could) |
| UI-28 | Materiais (gestão) | Tabela com ordenação, formulário (título, categoria, link, preview) | — (Should) |
| UI-29 | Estatísticas da turma | Gráficos de frequência e dracmas por critério, listas de ausentes e inativos | — (Should) |
| UI-30 | Configurações | Valores dos critérios, parâmetros (pontos, visitante, limites), mensagens de sugestão, carga em lote de mensagens e versículos | — (Should) |
| UI-31 ★ | Auditoria | Tabela paginada (quem, quando, o quê, antes e depois) | US-045 |
| UI-32 ★ | Estados globais e erros | Telas cheias de acordando, sessão expirada, sem permissão, indisponível e navegador não suportado | US-044 |

---

## 4\. Acessibilidade (meta de projeto, WCAG 2.1 AA — RNF-010)

**Escopo:** a conformidade formal está fora desta versão (03 RNF-010, 08\_1 §1, US-071, Aut.). Esta seção registra as práticas de custo baixo e os contrastes **calculados** (fórmula de luminância relativa do WCAG 2.1), para o front-end sair com uma base boa.

### 4.1 Contraste

Combinações principais do tema claro e do tema escuro. As combinações dos badges de status estão na seção 1.1.

| Combinação | Cores | Razão calculada | Conformidade (AA como meta) |
| :---- | :---- | :---- | :---- |
| Texto principal sobre fundo (claro) | `#333333` sobre `#F5F5F0` | 11,55:1 | AA (texto normal) |
| Texto principal sobre cartão (claro) | `#333333` sobre `#FFFFFF` | 12,63:1 | AA |
| Texto de apoio sobre fundo (claro) | `#595954` sobre `#F5F5F0` | 6,44:1 | AA |
| Texto de apoio sobre cartão (claro) | `#595954` sobre `#FFFFFF` | 7,04:1 | AA |
| Botão primário (claro) | `#FFFFFF` sobre `#003366` | 12,61:1 | AA |
| Botão primário em hover (claro) | `#FFFFFF` sobre `#002244` | 16,00:1 | AA |
| Botão secundário (claro) | `#FFFFFF` sobre `#006633` | 7,12:1 | AA |
| Botão de perigo (claro) | `#FFFFFF` sobre `#B3261E` | 6,54:1 | AA |
| Link/azul de destaque (claro) | `#003366` sobre `#F5F5F0` | 11,53:1 | AA |
| Verde de destaque e sucesso (claro) | `#006633` sobre `#F5F5F0` | 6,51:1 | AA |
| Aviso (claro) | `#8A5A00` sobre `#F5F5F0` | 5,42:1 | AA |
| Erro (claro) | `#B3261E` sobre `#F5F5F0` | 5,98:1 | AA |
| Informação (claro) | `#0B5CAD` sobre `#F5F5F0` | 6,10:1 | AA |
| Texto no painel de resumo (claro) | `#F5F5F0` sobre `#003366` | 11,53:1 | AA |
| Texto de apoio no painel (claro) | `#C9D6E3` sobre `#003366` | 8,53:1 | AA |
| Texto sobre o degradê (extremidade verde) | `#F5F5F0` sobre `#006633` | 6,51:1 | AA |
| Aluno inativo (claro) | `#595954` sobre `#E4E4DE` | 5,52:1 | AA |
| Borda de campo (claro) | `#767670` sobre `#F5F5F0` | 4,18:1 | AA para componente de interface (≥ 3:1) |
| Anel de foco (claro) | `#0B5CAD` sobre `#F5F5F0` | 6,10:1 | AA para componente de interface (≥ 3:1) |
| Borda do 1º lugar (claro) | `#A67C00` sobre `#F5F5F0` | 3,49:1 | AA para componente de interface (≥ 3:1) |
| Borda do 2º lugar (claro) | `#6B7280` sobre `#F5F5F0` | 4,42:1 | AA para componente de interface |
| Borda do 3º lugar (claro) | `#B45309` sobre `#F5F5F0` | 4,59:1 | AA para componente de interface |
| Texto principal sobre fundo (escuro) | `#F5F5F0` sobre `#16191D` | 16,12:1 | AA |
| Texto principal sobre cartão (escuro) | `#F5F5F0` sobre `#20252A` | 14,12:1 | AA |
| Texto de apoio sobre fundo (escuro) | `#B8C0C8` sobre `#16191D` | 9,58:1 | AA |
| Texto de apoio sobre cartão (escuro) | `#B8C0C8` sobre `#20252A` | 8,39:1 | AA |
| Botão primário (escuro) | `#16191D` sobre `#7FB2E5` | 7,89:1 | AA |
| Botão secundário (escuro) | `#16191D` sobre `#5FC48A` | 8,19:1 | AA |
| Botão de perigo (escuro) | `#16191D` sobre `#FF8A80` | 7,72:1 | AA |
| Aviso (escuro) | `#E6B84C` sobre `#16191D` | 9,51:1 | AA |
| Erro (escuro) | `#FF8A80` sobre `#16191D` | 7,72:1 | AA |
| Texto no painel de resumo (escuro) | `#F5F5F0` sobre `#14283D` | 13,71:1 | AA |
| Aluno inativo (escuro) | `#B8C0C8` sobre `#2E343A` | 6,84:1 | AA |
| Borda de campo (escuro) | `#8A939C` sobre `#16191D` | 5,65:1 | AA para componente de interface |
| Anel de foco (escuro) | `#7FB2E5` sobre `#16191D` | 7,89:1 | AA para componente de interface |
| Borda do 1º, 2º e 3º lugar (escuro) | `#D4AF37`, `#A8B0B8`, `#E08A4A` sobre `#16191D` | 8,39:1, 8,03:1, 6,64:1 | AA para componente de interface |
| **Reprovada e descartada** | `#F5F5F0` sobre `#7FB2E5` (texto claro sobre o azul do tema escuro) | 2,04:1 | **Reprovada**: no tema escuro o texto do botão primário é `#16191D`, nunca `#F5F5F0` |
| **Reprovada e descartada** | `#767670` sobre `#F5F5F0` como cor de **texto** | 4,18:1 | **Reprovada para texto normal** (\< 4,5:1): `#767670` só serve de borda; o texto de apoio usa `#595954` |
| **Reprovada e descartada** | `#9A9A94` sobre `#F5F5F0` (cinza de apoio testado antes) | 2,59:1 | **Reprovada**: não usada em lugar nenhum |

> O texto do **botão desabilitado** e os **textos decorativos** são isentos de contraste por definição do WCAG; mesmo assim o desabilitado mantém o rótulo legível (opacidade 45% sobre os tokens acima, sem texto essencial só nesse estado).

### 4.2 Interação

- **Foco visível:** anel de 2 px (`color-focus`) com afastamento (offset) de 2 px, em todo elemento interativo; nunca `outline: none` sem substituto.  
- **Hover (só PC):** escurecimento de 8% no tema claro e clareamento de 8% no escuro; transição de 150 ms. Em celular não há estado de hover.  
- **Pressionado:** escurecimento de 12% e leve redução (`scale(0.98)`, 80 ms).  
- **Erros:** ícone \+ texto \+ `aria-describedby` ligando o campo à mensagem (nunca só cor). Erro de formulário leva o foco ao primeiro campo inválido.  
- **Estados sem depender de cor:** top 3 (número \+ medalha), ponto forte e a melhorar (seta), P/F/FJ (ícone \+ letra), pedido (ícone \+ texto), notificação não lida (negrito \+ marcador), loja bloqueada (ícone \+ texto), aluno inativo (texto "Jovem que não frequenta a EBD").  
- **Teclado:** toda ação alcançável por `Tab`, na ordem visual; `Esc` fecha modais e gaveta; modais prendem o foco e o devolvem ao fechar; atalho "pular para o conteúdo" no PC. Alvos de toque ≥ 44 px (08\_1 §1).  
- **Movimento:** respeitar `prefers-reduced-motion` (sem confete, sem animação de skeleton, transições de 0 ms).  
- **Leitores de tela (boa prática):** `aria-live` nos toasts e no contador de notificações; gráfico de teia com tabela equivalente oculta; `lang="pt-BR"` no documento; imagens de foto e badge com `alt` (nome de usuário ou nome do badge); imagens decorativas com `alt=""`.  
- **Tema:** segue a preferência do sistema na primeira visita (`prefers-color-scheme`) e guarda a escolha do usuário (RF-024; na conta, para quem tem login, e no navegador, para o convidado); se o armazenamento falhar, vale o tema claro padrão (RF-024).

---

## 5\. Responsividade (Mobile-First)

Todas as telas funcionam a partir de **360 px, sem rolagem horizontal** (RNF-010, US-047). O CSS é escrito do menor para o maior.

| Mobile (\<640px) | Tablet (640–1023px) | Desktop (≥1024px) |
| :---- | :---- | :---- |
| Coluna única; margem de 16 px; barra inferior de 5 abas (aluno) ou 4 (convidado); gaveta para o menu do professor; tabelas viram cartões; modais em tela cheia (folha inferior, com alça); grade da Loja com 2 colunas; Ranking com 1 coluna; painel do dia do calendário abaixo do mês | 2 colunas onde couber (Ranking, Desempenho: teia ao lado das listas); margem de 24 px; barra inferior mantida; modais com 80% da largura (máx. 560 px); grade da Loja com 3 colunas | 3 a 4 colunas; barra inferior vira menu superior (aluno e convidado) e o professor usa menu lateral fixo; Ranking em 2 colunas; tabelas completas (Lançamento da aula em uma linha por aluno); calendário com painel do dia ao lado; `max-width: 1280px`; modais centralizados |

- **Breakpoints:** `sm 640px`, `lg 1024px` (e `xl 1280px` só para o limite de largura).  
- **Imagens:** fotos servidas já reduzidas (≈ 512 px, 05 ADR-003); `loading="lazy"` nas listas; `width` e `height` definidos para evitar salto de layout; as imagens são URLs de um serviço externo (A DEFINIR, 05 ADR-003) e usam o cache dele; a API responde `no-store` (07 §1).  
- **Orientação:** celular em paisagem usa o layout de tablet; a barra inferior continua visível.  
- **Texto:** não depende de largura fixa; nomes de usuário longos (até 30 caracteres) quebram com reticências em uma linha nos rankings.

---

## 6\. Entrega para o Front-end

- **Tokens exportados:** variáveis CSS (abaixo) e o mesmo conjunto em JSON (`tokens.json`), versionados no repositório do front-end. O tema escuro é aplicado por `[data-theme="dark"]` na raiz; sem atributo, vale `prefers-color-scheme`.  
- **Biblioteca de componentes:** o 03 fixa só "React com TypeScript" e **não define biblioteca de componentes**. **\[PROPOSTA\]** para o Autor aprovar e para o 03 registrar: **Tailwind CSS** (tokens como tema) \+ **Radix UI** (primitivas sem estilo, com foco, teclado e ARIA prontos para modal, gaveta e abas) \+ **lucide-react** (ícones) \+ **Recharts** (teia e barras) \+ **@fontsource/montserrat**. Os componentes da seção 2 são escritos sobre isso, sem biblioteca visual pronta (Material, Ant etc.), para manter a identidade da igreja e o pacote pequeno (RNF-007, partida a frio, 05).  
- **Convenção de nomes:** tokens em `kebab-case` com prefixo (`--color-*`, `--font-*`, `--space-*`, `--radius-*`, `--shadow-*`); componentes React em `PascalCase`, um por pasta (`RankingCard/`, `StatusBadge/`); classes utilitárias do Tailwind, sem BEM; arquivos de teste ao lado do componente (`RankingCard.test.tsx`).  
- **Testes de componentes:** conforme a stack de testes do 09 (escrito depois). **\[PROPOSTA\]** Vitest \+ Testing Library; ajuste aqui se o 09 divergir. Cada componente da seção 2 tem testes de estados (normal, erro, vazio) e de rótulos acessíveis.  
- **Estados de carregamento:** todo componente que lê dados da API tem versão skeleton (08\_1 §5).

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

&nbsp;

```json
{
  "color": {
    "light": {
      "primary": "#003366",
      "primaryDark": "#002244",
      "secondary": "#006633",
      "text": "#333333",
      "textMuted": "#595954",
      "bg": "#F5F5F0",
      "surface": "#FFFFFF",
      "success": "#006633",
      "warning": "#8A5A00",
      "error": "#B3261E",
      "info": "#0B5CAD"
    },
    "dark": {
      "primary": "#7FB2E5",
      "primaryDark": "#9CC4EC",
      "secondary": "#5FC48A",
      "text": "#F5F5F0",
      "textMuted": "#B8C0C8",
      "bg": "#16191D",
      "surface": "#20252A",
      "success": "#5FC48A",
      "warning": "#E6B84C",
      "error": "#FF8A80",
      "info": "#7FB2E5"
    }
  },
  "space": { "xxs": 4, "xs": 8, "sm": 16, "md": 24, "lg": 32, "xl": 48 },
  "radius": { "sm": 4, "md": 8, "lg": 16, "full": 9999 }
}
```

---

## 7\. Checklist

- [x] Tokens definidos (tema claro e escuro) e contrastes calculados  
- [x] Componentes com todos os estados  
- [x] Acessibilidade: meta de projeto verificada nos contrastes e na interação (conformidade formal fora do escopo, RNF-010)  
- [x] Telas com os mesmos IDs `UI-NN` do 08\_1 (UI-01 a UI-32, seção 3\)  
- [ ] Protótipo com link real *(A DEFINIR: Figma ainda não criado)*  
- [ ] Biblioteca de componentes igual à stack do 03 *(03 só define React com TypeScript; a biblioteca da seção 6 é **\[PROPOSTA\]** e precisa entrar no 03\)*  
- [ ] Fonte Montserrat e arquivo do logotipo confirmados pelo Autor

---

## Pendências

- **A DEFINIR (Autor):** confirmar se a tipografia da marca é **Montserrat** (identificada visualmente na imagem; se for outra, trocar `--font-family` e os pesos) e enviar o **logotipo em SVG**, de preferência com uma versão para fundo escuro.  
- **A DEFINIR (Autor):** criar o protótipo no Figma (ou outra ferramenta) a partir desta especificação e informar o link (seção 3).  
- **A DEFINIR (Autor), confirmação rápida:** (a) aprovar as cores **\[PROPOSTA\]** que não vêm da marca (tons do tema escuro, feedback, medalhas); (b) aprovar a biblioteca da seção 6 (Tailwind \+ Radix UI \+ lucide-react \+ Recharts); (c) o ícone da aba Loja: `home` (leitura literal do wireframe) ou `store`.  
- **Para o 03:** registrar na seção Tecnologias a biblioteca de componentes do front-end (hoje só "React com TypeScript") e, se o Autor aprovar, a decisão de servir a fonte junto com a aplicação (sem fonte externa).  
- **Para o 09:** casos E2E de interface devem rodar nos dois temas nas telas principais (UI-03, UI-04, UI-09, UI-19); testes de componente conforme a seção 6; checagem automática de contraste dos tokens (script simples sobre `tokens.json`) como etapa opcional do pipeline.  
- **A DEFINIR (Autor), carrinho:** aprovar o desenho do carrinho (08\_1 §6.3) e a regra **\[PROPOSTA\]** de 2 pedidos no carrinho misto.  
- **Para o 08\_3:** organizar o front-end em `src/design-system/` (tokens, componentes da seção 2\) separado de `src/features/` (telas); o tema escuro é o único gerenciamento de estado visual global.  
- **Para o 05/10:** a fonte e os ícones entram no build da SPA e são servidos pela própria aplicação (ADR-004); nenhuma requisição a CDN de fontes.  
- **Limitação conhecida:** as imagens vêm por URL de um serviço externo; se a URL falhar, o avatar volta à imagem padrão e o cartão de produto mostra o nome sem imagem.  
- **Limitação conhecida:** a imagem da marca recebida é uma representação (gerada) e não um arquivo de marca oficial; as cores hexadecimais nela são as adotadas aqui, mas a tipografia e o desenho do logotipo devem ser conferidos com os arquivos oficiais da IEADALPE.  
- **Limitação conhecida:** o contraste dos textos sobre `background` de aluno (imagem cadastrada pelo professor, RF-003) depende da imagem; por isso o cartão de ranking usa uma película de `color-surface` a 85% atrás do texto. O professor deve preferir imagens de baixo contraste; não há verificação automática no MVP.

## Premissas assumidas

- A identidade visual do sistema é a da IEADALPE, conforme a imagem do Autor: quatro cores oficiais, logotipo em arco com anel em degradê e tipografia sem serifa geométrica. O texto do cartão de visita da imagem foi desconsiderado por estar ilegível.  
- A tipografia é Montserrat **\[PROPOSTA\]**, por semelhança visual com a imagem.  
- Todos os valores que não são os 4 hexadecimais da marca são **\[PROPOSTA\]** e têm contraste calculado (seção 4); nenhuma cor nova entra sem esse cálculo.  
- O sistema tem tema claro e escuro (RF-024); o escuro é derivado da marca, com `#F5F5F0` como cor de texto.  
- Acessibilidade formal (WCAG) está fora desta versão (RNF-010, US-071, Aut.); os contrastes e as práticas de interação são meta de projeto, sem compromisso de conformidade.  
- O wireframe do Autor é a base das telas do aluno (08\_1 §5.1): barra inferior de 5 abas na ordem Ranking, Desempenho, Materiais, Loja e Perfil; seletor claro/escuro no topo de todas as telas; painel escuro de resumo no Desempenho. O ícone da casa é lido como Loja (**\[SUPOSIÇÃO\]**, 08\_1).  
- Dracmas, saldos e preços são inteiros e aparecem com separador de milhar do português (ex.: 1.250) e o termo "dracmas" por extenso.  
- As telas do professor e do convidado seguem as propostas aprovadas pelo Autor no 08\_1 e usam os mesmos componentes e tokens das telas do aluno.  
- O design system é próprio, construído sobre React \+ TypeScript (03); a escolha de Tailwind, Radix UI, lucide-react, Recharts e Fontsource é **\[PROPOSTA\]**.  
- A fonte é servida pela própria aplicação (05, ADR-004), sem CDN externa, por causa da partida a frio da hospedagem gratuita.  
- O carrinho existe só na SPA até a confirmação (08\_1 §6.3); a API recebe todos os itens de uma vez (07 §4.7).  
- O protótipo em alta fidelidade ainda não existe; esta especificação e os tokens da seção 6 são a referência para a implementação.