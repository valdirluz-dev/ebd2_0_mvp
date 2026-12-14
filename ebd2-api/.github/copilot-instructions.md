# Instruções do repositório (EBD 2.0, API)

Projeto: API REST de gamificação de uma Escola Bíblica Dominical. Java 21, Spring Boot, Spring Security (JWT), JPA, Flyway, PostgreSQL 16. Sem front-end neste repositório.

## Como trabalhar
- A especificação está em `docs/MVP_BACKEND.md`. **Leia só as seções que o pedido citar**, não o arquivo inteiro.
- Trabalhe **uma fatia por vez** (seção 7 do documento). Não adiante fatias seguintes.
- **Nunca leia nem edite** `src/main/resources/db/migration/*`. O banco já traz gatilhos e restrições; não os duplique no código.
- Não invente regra de negócio: escolha o caminho mais simples e anote uma linha em `docs/DECISOES.md`.
- O contrato da API (seção 5) é consumido por um front-end externo. Mudou campo, rota ou código de erro? Anote em `docs/CONTRATO_MUDANCAS.md`.

## Regras fixas
- Camadas Controller → Service → Repository; entidade JPA nunca sai pela API; DTOs são `record`; sem MapStruct.
- Autorização com `@PreAuthorize`. Mensagens de erro em português; formato de erro único (seção 5.2).
- Toda escrita transacional define `SET LOCAL ebd.ator_id` (seção 4.2).
- **Segredos só por variável de ambiente.** Nunca registre em log senha, token, corpo de requisição nem o nome cadastrado do aluno.
- Sem cookies: o refresh token vai no corpo da resposta. CORS por `CORS_ORIGENS`.
- Commits pequenos, em português, no imperativo.
