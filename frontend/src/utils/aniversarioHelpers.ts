export interface StorageBasico {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const PREFIXO_CHAVE_ANIVERSARIO = 'ebd2:aniversario-verificado:';

export function dataLocalHoje(agora: Date = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function chaveVerificacaoAniversario(usuarioId: string): string {
  return `${PREFIXO_CHAVE_ANIVERSARIO}${usuarioId}`;
}

export function jaVerificouAniversarioHoje(
  storage: StorageBasico | null | undefined,
  usuarioId: string,
  hoje: string = dataLocalHoje()
): boolean {
  if (!storage || !usuarioId) return false;
  try {
    const bruto = storage.getItem(chaveVerificacaoAniversario(usuarioId));
    if (!bruto) return false;
    const parsed = JSON.parse(bruto) as { usuarioId?: unknown; data?: unknown } | null;
    return parsed?.usuarioId === usuarioId && parsed?.data === hoje;
  } catch {
    return false;
  }
}

export function registrarVerificacaoAniversarioHoje(
  storage: StorageBasico | null | undefined,
  usuarioId: string,
  hoje: string = dataLocalHoje()
): void {
  if (!storage || !usuarioId) return;
  try {
    storage.setItem(
      chaveVerificacaoAniversario(usuarioId),
      JSON.stringify({ usuarioId, data: hoje })
    );
  } catch {
    // Ignora falhas de localStorage (ex.: modo privado restritivo)
  }
}
