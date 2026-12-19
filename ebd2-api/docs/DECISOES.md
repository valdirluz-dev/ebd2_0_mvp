# Decisões

- B1 acessa por JDBC as tabelas `usuario`, `sessao` e `refresh_token` já existentes, sem criar ou alterar migrações.
- B2 aceita apenas URLs HTTPS em `foto_caminho`; upload de imagem não faz parte desta fatia.
- Posições de ranking no perfil público ficam nulas até a regra e o serviço de ranking serem implementados.
- A listagem de alunos usa `page=0`, `size=20` por padrão e limita `size` a 100.
- `JWT_SECRET` é lido de `app.JWT_SECRET` (`${JWT_SECRET}` em `application.yml`, sem padrão: produção falha sem a variável). O perfil `local` define um padrão fictício sobrescrevível por `JWT_SECRET`, só para desenvolvimento; o Spring Boot não carrega `.env` automaticamente, então o `.env.example` é apenas referência para exportar as variáveis no shell.
- B3 usa JDBC nativo para calendário, aulas, eventos, períodos e semestres; as entidades JPA não saem pela API e os gatilhos PostgreSQL existentes continuam responsáveis pelas invariantes de contiguidade e competência das datas.
- Na fatia B3, calendário mensal é público; detalhes de aula, períodos e semestres seguem o contrato de autorização da API.
- B4 expõe critérios por código; a fatia B8 preenche no histórico de frequência a última justificativa e a contagem de rejeições.
- B5 grava visitantes e dracmas por JDBC; notificações aguardam a implementação da camada de comunicação.
- B6 considera os motivos de inelegibilidade nesta prioridade: sem frequência, frequência abaixo do mínimo e falta injustificada nas três últimas aulas.
- B7 arquiva o cálculo ao encerrar, consulta ao vivo enquanto aberto e remove o snapshot ao reabrir.
- B8 grava justificativas e produtos pelo esquema existente; o limite de rejeições fica a cargo do gatilho do banco, e notificações aguardam a camada de comunicação.
- B9 parte 2 lista versículos autenticados, recebe lotes como `{versiculos:[...]}` e mantém notificações isoladas pelo destinatário; datas de auditoria incluem os dias informados.
- O Spring Boot 4 registra apenas o bean `JsonMapper` do Jackson 3 (`tools.jackson`); o módulo de auditoria usa esse bean em vez do `ObjectMapper` do Jackson 2 (`com.fasterxml.jackson`), que não é registrado pela autoconfiguração.
- B10 mantém os critérios de uma aula em lançamentos compensatórios quando a frequência retorna de falta para presença.
- Materiais usam banco separado apenas por JDBC, com pool máximo de 2; o segundo Flyway é executado separadamente e a reconciliação expõe `GET /api/v1/materiais/arquivos/orfaos` e `DELETE /api/v1/materiais/arquivos/orfaos`.
- O `jdbcTemplate` nomeado é primário para tabelas de sistema; o `materiaisJdbcTemplate` atende somente o banco de arquivos, persistindo `PDF`/`application/pdf` e `PAGINA`/`text/html`.
- B11 padroniza os metadados de materiais em `DadosMaterialRequest`; `ordem` ausente vale `0`, `ativo` ausente vale `true`, a listagem pública exibe apenas materiais ativos, e o PUT substitui todos os metadados, preservando o arquivo somente quando o tipo não muda e nenhum novo arquivo é enviado.
