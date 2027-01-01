# Progresso dos prompts da API

Baseline: branch `feature/prompts-api`; `./mvnw verify` passou em 01/01/2027 (158 testes, incluindo Testcontainers). A migration V21 já existia e o teste de encerramento passou. A alteração preexistente de fim de arquivo em `docs/14_prompts_api.md` foi preservada.

| Prompt | Estado | Commit | Observações |
|---|---|---|---|
| I01 | Concluído | `feat(imagem): armazenamento e upload de imagens (I01)` | Migration de materiais V2; `API_URL_PUBLICA`; upload de professor e leitura pública testados. |
| I02 | Concluído | `feat(usuario): foto própria com limpeza segura (I02)` | Upload, remoção, proteção do PATCH e limpeza pós-commit verificados. |
| I03 | Concluído | `feat(usuario): foto do aluno definida pelo professor (I03)` | Upload e URL HTTPS; campos em listagem/detalhe e ator de auditoria verificados. |
| I04 | Concluído | `feat(imagem): validação compartilhada e liberação segura (I04)` | URLs em produtos/perfis/materiais; referências compartilhadas e preview pós-commit verificados. |
| I05 | Bloqueado | `docs(progress): registra bloqueio de backup do I05` | Não há workflows de backup neste repositório. O backup semanal cifrado precisa de credencial do banco e segredo de criptografia, além de destino privado; não configurei nem criei código sem esse acesso. Reconciliação I05 ainda não implementada. |
| P01 | Pendente | — | |
| P02 | Pendente | — | |
| P03 | Pendente | — | |
| P04 | Pendente | — | |
| P05 | Pendente | — | |
| P06 | Pendente | — | |
| P07 | Pendente | — | |
| P08 | Pendente | — | |
| P09 | Pendente | — | |
| P10 | Pendente | — | |
| P11 | Pendente | — | |
| P12 | Pendente | — | |
| P13 | Pendente | — | |
| P14 | Pendente | — | |
| P15 | Pendente | — | |
| P16 | Pendente | — | |
| P17 | Pendente | — | |
| P18 | Pendente | — | |
| I06 | Fora do escopo | — | Front-end |
| P21 | Fora do escopo | — | Front-end |
