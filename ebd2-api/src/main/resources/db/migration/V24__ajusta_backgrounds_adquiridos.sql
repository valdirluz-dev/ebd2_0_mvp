CREATE OR REPLACE VIEW vw_backgrounds_do_aluno AS
SELECT DISTINCT p.usuario_id AS aluno_id, pr.id AS produto_id, pr.nome, pr.imagem_url
  FROM pedido p
  JOIN item_pedido i ON i.pedido_id = p.id
  JOIN produto pr ON pr.id = i.produto_id
 WHERE p.status = 'CONCLUIDO' AND pr.tipo = 'DIGITAL';
