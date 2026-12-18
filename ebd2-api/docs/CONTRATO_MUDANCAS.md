# Mudanças no contrato

- B8: `409 JUSTIFICATIVA_JA_PENDENTE` ao tentar criar uma segunda justificativa pendente para a mesma falta. A tentativa de reenvio após três rejeições continua retornando `409 JUSTIFICATIVA_LIMITE_REJEICOES`.
- B9 parte 2: `GET /versiculos` lista `{id, referencia, texto, createdAt}`; `POST /versiculos/lote` recebe `{versiculos:[{referencia,texto}]}` e retorna `{criados}`. `GET /notificacoes` lista `{id, tipo, titulo, mensagem, referenciaTipo, referenciaId, lidaEm, createdAt}`; marcar notificações retorna `204`.
- Materiais: `GET /api/v1/materiais/arquivos/orfaos` lista IDs de arquivos sem material; `DELETE /api/v1/materiais/arquivos/orfaos` remove esses arquivos e retorna `{removidos}`.
