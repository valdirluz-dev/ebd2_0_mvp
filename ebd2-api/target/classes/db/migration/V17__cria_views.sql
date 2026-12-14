-- Pontos trimestrais: só critérios, visitantes e as correções deles (conta_pontos) (RF-026)
CREATE VIEW vw_pontos_trimestre AS
SELECT trimestre_id, aluno_id, SUM(valor)::INTEGER AS pontos
  FROM lancamento_dracma
 WHERE conta_pontos
 GROUP BY trimestre_id, aluno_id;

-- Pontos por grupo do desempenho (teia, médias, pontos fortes e sugestão, RF-018)
CREATE VIEW vw_pontos_grupo_trimestre AS
SELECT l.trimestre_id, l.aluno_id,
       CASE WHEN l.visitante_trimestre_id IS NOT NULL THEN 'VISITANTES' ELSE c.grupo END AS grupo,
       SUM(l.valor)::INTEGER AS pontos
  FROM lancamento_dracma l
  LEFT JOIN criterio c ON c.id = l.criterio_id
 WHERE l.conta_pontos
 GROUP BY 1, 2, 3;

-- Dracmas líquidas do trimestre (ranking de dracmas, filtro "Trimestre atual", RF-011): sem o saldo inicial
CREATE VIEW vw_dracmas_trimestre AS
SELECT trimestre_id, aluno_id, SUM(valor)::INTEGER AS dracmas
  FROM lancamento_dracma
 WHERE origem <> 'SALDO_INICIAL'
 GROUP BY trimestre_id, aluno_id;

-- Extras já concedidos no trimestre, para o limite do top 3 (RF-008); só o tipo EXTRA
CREATE VIEW vw_extras_trimestre AS
SELECT trimestre_id, aluno_id, SUM(valor)::INTEGER AS extras
  FROM lancamento_dracma
 WHERE origem = 'EXTRA'
 GROUP BY trimestre_id, aluno_id;

-- Frequência do trimestre: SÓ EBD, aulas não canceladas com frequência registrada; FJ não é presença (RF-012).
-- Aluno ausente da view = "n/d".
CREATE VIEW vw_frequencia_trimestre AS
SELECT p.id AS trimestre_id,
       f.aluno_id,
       COUNT(*) FILTER (WHERE f.situacao = 'P')::INTEGER AS presencas,
       COUNT(*)::INTEGER AS aulas_registradas,
       ROUND(100.0 * COUNT(*) FILTER (WHERE f.situacao = 'P') / COUNT(*), 2) AS percentual_frequencia
  FROM periodo p
  JOIN aula a ON a.data BETWEEN p.data_inicio AND p.data_fim AND a.tipo = 'EBD' AND a.status = 'ATIVA'
  JOIN frequencia f ON f.aula_id = a.id
 GROUP BY p.id, f.aluno_id;

-- Semestre derivado de dois trimestres seguidos do mesmo ano (1º = 1º e 2º; 2º = 3º e 4º) (RF-029)
CREATE VIEW vw_semestre AS
WITH t AS (
    SELECT id, data_inicio, data_fim,
           EXTRACT(YEAR FROM data_inicio)::INTEGER AS ano,
           ROW_NUMBER() OVER (PARTITION BY EXTRACT(YEAR FROM data_inicio) ORDER BY data_inicio) AS n
      FROM periodo WHERE tipo = 'TRIMESTRE')
SELECT ano, ((n + 1) / 2)::INTEGER AS semestre,
       MIN(data_inicio) AS data_inicio, MAX(data_fim) AS data_fim,
       ARRAY_AGG(id ORDER BY data_inicio) AS trimestre_ids
  FROM t
 GROUP BY ano, (n + 1) / 2;

-- Presença na EBD no semestre, para a inatividade de 40% (RF-002, RF-011)
CREATE VIEW vw_frequencia_semestre AS
SELECT s.ano, s.semestre, f.aluno_id,
       COUNT(*) FILTER (WHERE f.situacao = 'P')::INTEGER AS presencas,
       COUNT(*)::INTEGER AS aulas_registradas,
       ROUND(100.0 * COUNT(*) FILTER (WHERE f.situacao = 'P') / COUNT(*), 2) AS percentual_frequencia
  FROM vw_semestre s
  JOIN aula a ON a.data BETWEEN s.data_inicio AND s.data_fim AND a.tipo = 'EBD' AND a.status = 'ATIVA'
  JOIN frequencia f ON f.aula_id = a.id
 GROUP BY s.ano, s.semestre, f.aluno_id;

-- Backgrounds que o aluno pode aplicar: produtos digitais obtidos (RF-003)
CREATE VIEW vw_backgrounds_do_aluno AS
SELECT p.usuario_id AS aluno_id, pr.id AS produto_id, pr.nome, pr.imagem_url
  FROM pedido p
  JOIN item_pedido i ON i.pedido_id = p.id
  JOIN produto pr ON pr.id = i.produto_id
 WHERE p.status = 'CONCLUIDO' AND pr.tipo = 'DIGITAL';
