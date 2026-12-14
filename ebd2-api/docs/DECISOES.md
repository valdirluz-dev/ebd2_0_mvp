# Decisões

- B1 acessa por JDBC as tabelas `usuario`, `sessao` e `refresh_token` já existentes, sem criar ou alterar migrações.
- B2 aceita apenas URLs HTTPS em `foto_caminho`; upload de imagem não faz parte desta fatia.
- Posições de ranking no perfil público ficam nulas até a regra e o serviço de ranking serem implementados.
- A listagem de alunos usa `page=0`, `size=20` por padrão e limita `size` a 100.
- `JWT_SECRET` é lido de `app.JWT_SECRET` (`${JWT_SECRET}` em `application.yml`, sem padrão: produção falha sem a variável). O perfil `local` define um padrão fictício sobrescrevível por `JWT_SECRET`, só para desenvolvimento; o Spring Boot não carrega `.env` automaticamente, então o `.env.example` é apenas referência para exportar as variáveis no shell.
- B3 usa JDBC nativo para calendário, aulas, eventos, períodos e semestres; as entidades JPA não saem pela API e os gatilhos PostgreSQL existentes continuam responsáveis pelas invariantes de contiguidade e competência das datas.
- Na fatia B3, calendário mensal é público; detalhes de aula, períodos e semestres seguem o contrato de autorização da API.
- B4 expõe critérios por código; o histórico de frequência retorna `justificativa: null` até a fatia de justificativas.
- B5 grava visitantes e dracmas por JDBC; notificações aguardam a implementação da camada de comunicação.
- B6 considera os motivos de inelegibilidade nesta prioridade: sem frequência, frequência abaixo do mínimo e falta injustificada nas três últimas aulas.
- B7 arquiva o cálculo ao encerrar, consulta ao vivo enquanto aberto e remove o snapshot ao reabrir.
