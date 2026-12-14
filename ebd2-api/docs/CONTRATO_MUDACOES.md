# Mudanças de contrato

## B3 - Calendário

- `GET /api/v1/calendario?mes=AAAA-MM` é público.
- A resposta contém `mes`, `aulas` e `eventos`.
- CRUD de eventos usa `POST /api/v1/eventos` e `PUT/DELETE /api/v1/eventos/{eventoId}`.
- A listagem de aulas é limitada a 200 registros.
- `PUT /api/v1/periodos/{periodoId}` recebe apenas `dataInicio` e `dataFim`; `rotulo` não é alterado nesta rota.
- `encerrar`, `reabrir` e resultado trimestral não fazem parte desta fatia.
