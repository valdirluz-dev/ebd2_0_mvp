-- Parâmetros: valores do 03; o professor pode alterá-los (US-053)
INSERT INTO parametro (chave, valor, descricao) VALUES
    ('DRACMAS_VISITANTE_CONVERTIDO', 8, 'Dracmas por visitante convertido, uma vez por trimestre (RF-007)'),
    ('DRACMAS_VISITANTE_NAO_CONVERTIDO', 10, 'Dracmas por visitante não convertido, uma vez por trimestre (RF-007)'),
    ('VISITAS_PARA_DECISAO', 3, 'Visitas no trimestre que geram a decisão do professor (RF-007)'),
    ('LIMITE_EXTRAS_TOP3_TRIMESTRE', 20, 'Limite de dracmas EXTRA por trimestre para o top 3 (RF-008)'),
    ('DRACMAS_ANIVERSARIO', 20, 'Presente de aniversário (RF-021)'),
    ('DRACMAS_ANIVERSARIO_TOP3', 10, 'Presente de aniversário do top 3 do ranking de dracmas (RF-021)'),
    ('FREQUENCIA_MINIMA_PREMIO_PCT', 80, 'Frequência mínima na EBD para a premiação (RF-012)'),
    ('PRESENCA_MINIMA_ATIVO_PCT', 40, 'Abaixo disto, no semestre, o aluno é inativo (RF-011)'),
    ('LOGIN_TENTATIVAS_MAX', 5, 'Tentativas inválidas seguidas antes do bloqueio (RF-001)'),
    ('LOGIN_BLOQUEIO_MINUTOS', 30, 'Duração do bloqueio de login (RF-001)'),
    ('JUSTIFICATIVA_REJEICOES_MAX', 3, 'Rejeições por falta antes de encerrar o envio (RF-013)'),
    ('SESSOES_ATIVAS_MAX', 5, 'Sessões ativas por usuário (RF-028)'),
    ('BADGE_ACIMA_MEDIA_AULAS_MIN', 3, 'Aulas realizadas no trimestre para avaliar o badge "Aluno acima da média" (RF-019)');

-- Critérios das Notas (RF-006); visitantes ficam em parametro
INSERT INTO criterio (codigo, nome, grupo, dracmas) VALUES
    ('PRESENCA', 'Presença', 'PRESENCA', 1),
    ('PONTUALIDADE_CULTO', 'Pontualidade (início do culto)', 'PONTUALIDADE', 2),
    ('PONTUALIDADE_AULA', 'Pontualidade (início da aula)', 'PONTUALIDADE', 1),
    ('BIBLIA', 'Levar a bíblia', 'BIBLIA', 4),
    ('PERGUNTAS', 'Responder perguntas', 'PERGUNTAS', 3),
    ('INTERACAO', 'Tirar dúvidas e interagir', 'INTERACAO', 3),
    ('AULA_MINISTRADA', 'Ministrar aula', 'AULA_MINISTRADA', 6);

-- Badges do sistema (RF-019); a imagem é cadastrada depois pelo professor
INSERT INTO badge (codigo, nome, descricao, automatico) VALUES
    ('CEM_POR_CENTO_PRESENCA', '100% presença', 'Só presenças no trimestre', TRUE),
    ('ALUNO_MODELO', 'Aluno modelo', 'Maior número de presenças no trimestre', TRUE),
    ('PROFESSOR', 'Professor', 'Já deu aula na EBD', TRUE),
    ('PRESENCA_UNICA', 'Presença única', 'Foi à aula quando nenhum outro aluno veio', TRUE),
    ('ALUNO_ACIMA_DA_MEDIA', 'Aluno acima da média', 'Acima da média da turma em todos os critérios', TRUE);

-- Trimestres sugeridos no 03 (RF-029), contíguos; o professor pode alterá-los
INSERT INTO periodo (rotulo, data_inicio, data_fim) VALUES
    ('1º Trimestre 2026', '2026-01-04', '2026-04-04'),
    ('2º Trimestre 2026', '2026-04-05', '2026-07-04'),
    ('3º Trimestre 2026', '2026-07-05', '2026-10-03'),
    ('4º Trimestre 2026', '2026-10-04', '2027-01-02'),
    ('1º Trimestre 2027', '2027-01-03', '2027-04-03'),
    ('2º Trimestre 2027', '2027-04-04', '2027-07-03'),
    ('3º Trimestre 2027', '2027-07-04', '2027-10-02'),
    ('4º Trimestre 2027', '2027-10-03', '2028-01-01');

-- Aulas padrão a partir do trimestre em que o sistema entra em uso (EBD aos domingos, doutrina às terças)
SELECT fn_gera_aulas_padrao('2026-10-04', '2028-01-01');
