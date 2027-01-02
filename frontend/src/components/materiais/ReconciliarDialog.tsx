import React, { useState } from 'react';
import { HardDrive, RefreshCw, Search, Trash2 } from 'lucide-react';
import { ErroApiException } from '../../api/cliente';
import {
  apiListarArquivosOrfaosMateriais,
  apiReconciliarMateriais,
  apiRemoverArquivosOrfaosMateriais,
} from '../../api/endpoints';
import { formatarMensagemErro } from '../../mensagens';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { BannerAviso } from '../ui/States';

interface ReconciliarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  aoConcluir?: (mensagem: string) => void;
}

type ConfirmacaoTipo = 'orfaos' | 'reconciliar' | null;

export function ReconciliarDialog({ open, onOpenChange, aoConcluir }: ReconciliarDialogProps) {
  const [orfaos, setOrfaos] = useState<string[] | null>(null);
  const [carregandoOrfaos, setCarregandoOrfaos] = useState(false);
  const [executando, setExecutando] = useState(false);
  const [confirmando, setConfirmando] = useState<ConfirmacaoTipo>(null);
  const [resultadoMsg, setResultadoMsg] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function fechar(novoEstado: boolean) {
    if (executando || carregandoOrfaos) return;
    if (!novoEstado) {
      setConfirmando(null);
      setErro(null);
    }
    onOpenChange(novoEstado);
  }

  async function listarOrfaos() {
    setCarregandoOrfaos(true);
    setErro(null);
    setResultadoMsg(null);
    setConfirmando(null);
    try {
      const lista = await apiListarArquivosOrfaosMateriais();
      setOrfaos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setErro(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setCarregandoOrfaos(false);
    }
  }

  async function executarAcaoConfirmada() {
    if (!confirmando || executando) return;
    setExecutando(true);
    setErro(null);
    setResultadoMsg(null);
    try {
      const resp =
        confirmando === 'orfaos'
          ? await apiRemoverArquivosOrfaosMateriais()
          : await apiReconciliarMateriais();
      const removidos = typeof resp?.removidos === 'number' ? resp.removidos : 0;
      const msg =
        removidos === 1
          ? '1 arquivo órfão foi removido.'
          : `${removidos} arquivos órfãos foram removidos.`;
      setResultadoMsg(msg);
      setConfirmando(null);
      if (orfaos !== null) {
        setOrfaos([]);
      }
      aoConcluir?.(msg);
    } catch (err) {
      setErro(
        err instanceof ErroApiException
          ? formatarMensagemErro(err.codigo, err.detalhes, err.message)
          : formatarMensagemErro('ERRO_INTERNO')
      );
    } finally {
      setExecutando(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={fechar}
      title="Arquivos órfãos e reconciliação"
      description="Consulte arquivos armazenados sem material vinculado e remova-os somente após confirmação."
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] p-4 flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <HardDrive className="w-5 h-5 text-[var(--color-primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-[var(--color-text-muted)] leading-relaxed">
              Esta rotina não é executada automaticamente. Você pode inspecionar os UUIDs órfãos antes de confirmar a remoção.
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={carregandoOrfaos}
              disabled={executando}
              onClick={() => void listarOrfaos()}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              Verificar arquivos órfãos
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={executando || carregandoOrfaos}
              onClick={() => {
                setResultadoMsg(null);
                setErro(null);
                setConfirmando('reconciliar');
              }}
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Executar reconciliação
            </Button>
          </div>
        </div>

        {orfaos !== null && (
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[var(--color-text)]">
                Arquivos órfãos encontrados: <span className="tabular-nums">{orfaos.length}</span>
              </p>
              {orfaos.length > 0 && (
                <Button
                  variant="danger"
                  size="sm"
                  disabled={executando}
                  onClick={() => {
                    setResultadoMsg(null);
                    setErro(null);
                    setConfirmando('orfaos');
                  }}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  Remover órfãos
                </Button>
              )}
            </div>

            {orfaos.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)]">
                Nenhum arquivo órfão encontrado no armazenamento.
              </p>
            ) : (
              <ul className="max-h-44 overflow-y-auto divide-y divide-[var(--color-border)] rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)]">
                {orfaos.map((uuid) => (
                  <li key={uuid} className="px-3 py-2 text-xs font-mono text-[var(--color-text)] break-all">
                    {uuid}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {confirmando && (
          <BannerAviso
            tipo="aviso"
            titulo={
              confirmando === 'orfaos'
                ? 'Confirmar remoção dos arquivos órfãos?'
                : 'Confirmar reconciliação do armazenamento?'
            }
            descricao="Esta ação apaga permanentemente os arquivos sem vínculo com materiais ativos ou existentes no banco."
            acao={
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={executando}
                  onClick={() => setConfirmando(null)}
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={executando}
                  onClick={() => void executarAcaoConfirmada()}
                >
                  Confirmar
                </Button>
              </div>
            }
          />
        )}

        {resultadoMsg && <BannerAviso tipo="sucesso" titulo={resultadoMsg} />}
        {erro && <BannerAviso tipo="erro" titulo={erro} />}

        <div className="flex justify-end">
          <Button variant="outline" onClick={() => fechar(false)} disabled={executando || carregandoOrfaos}>
            Fechar
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
