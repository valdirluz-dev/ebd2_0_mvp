# Decisões

- B1 acessa por JDBC as tabelas `usuario`, `sessao` e `refresh_token` já existentes, sem criar ou alterar migrações.
- B2 aceita apenas URLs HTTPS em `foto_caminho`; upload de imagem não faz parte desta fatia.
- Posições de ranking no perfil público ficam nulas até a regra e o serviço de ranking serem implementados.
- A listagem de alunos usa `page=0`, `size=20` por padrão e limita `size` a 100.
- `JWT_SECRET` é lido de `app.JWT_SECRET` (`${JWT_SECRET}` em `application.yml`, sem padrão: produção falha sem a variável). O perfil `local` define um padrão fictício sobrescrevível por `JWT_SECRET`, só para desenvolvimento; o Spring Boot não carrega `.env` automaticamente, então o `.env.example` é apenas referência para exportar as variáveis no shell.
