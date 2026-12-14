# Decisões

- B1 acessa por JDBC as tabelas `usuario`, `sessao` e `refresh_token` já existentes, sem criar ou alterar migrações.
- B1 retorna `fotoUrl` nulo: o schema guarda `foto_caminho`, não uma URL pública.
- `JWT_SECRET` é lido de `app.JWT_SECRET` (`${JWT_SECRET}` em `application.yml`, sem padrão: produção falha sem a variável). O perfil `local` define um padrão fictício sobrescrevível por `JWT_SECRET`, só para desenvolvimento; o Spring Boot não carrega `.env` automaticamente, então o `.env.example` é apenas referência para exportar as variáveis no shell.
