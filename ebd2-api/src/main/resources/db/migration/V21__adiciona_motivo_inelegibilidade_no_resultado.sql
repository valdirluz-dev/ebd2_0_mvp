-- O encerramento do trimestre arquiva o motivo da inelegibilidade junto com o resultado (RF-012, RF-029).
ALTER TABLE resultado_trimestral
    ADD COLUMN motivo_inelegibilidade VARCHAR(30),
    ADD CONSTRAINT ck_resultado_motivo CHECK (motivo_inelegibilidade IS NULL OR motivo_inelegibilidade IN
        ('FREQUENCIA_BAIXA', 'FALTA_NAS_3_ULTIMAS', 'SEM_FREQUENCIA'));
