import React, { useRef, useState } from 'react';
import { AlertCircle, ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { ErroApiException } from '../../api/cliente';
import { apiUploadImagem } from '../../api/endpoints';
import { formatarMensagemErro } from '../../mensagens';
import { ErroImagemLocal, reduzirImagemParaUpload } from '../../utils/imageResize';
import { Button } from './Button';

interface ImageUploadFieldProps {
  label: string;
  valorUrl: string;
  onChangeUrl: (url: string) => void;
  hint?: string;
}

export function ImageUploadField({
  label,
  valorUrl,
  onChangeUrl,
  hint = 'JPEG, PNG ou WebP até 5 MB (redução automática para 512 px).',
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [ultimoArquivo, setUltimoArquivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroUpload, setErroUpload] = useState<{ mensagem: string; podeTentarDeNovo: boolean } | null>(
    null
  );

  async function processarEnvio(arquivo: File) {
    setEnviando(true);
    setErroUpload(null);
    setUltimoArquivo(arquivo);
    try {
      const reduzido = await reduzirImagemParaUpload(arquivo, 512);
      const res = await apiUploadImagem(reduzido);
      if (res?.url) {
        onChangeUrl(res.url);
      }
      setUltimoArquivo(null);
    } catch (err) {
      if (err instanceof ErroImagemLocal) {
        setErroUpload({
          mensagem: formatarMensagemErro(err.codigo),
          podeTentarDeNovo: false,
        });
      } else if (err instanceof ErroApiException) {
        setErroUpload({
          mensagem: formatarMensagemErro(err.codigo, err.detalhes, err.message),
          podeTentarDeNovo: err.codigo === 'ARMAZENAMENTO_INDISPONIVEL' || err.status >= 500,
        });
      } else {
        setErroUpload({
          mensagem: formatarMensagemErro('ARMAZENAMENTO_INDISPONIVEL'),
          podeTentarDeNovo: true,
        });
      }
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-[var(--color-text)]">{label}</span>

      <div className="flex flex-wrap items-center gap-3">
        {valorUrl && (
          <div className="w-16 h-16 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] overflow-hidden shrink-0">
            <img
              src={valorUrl}
              alt="Pré-visualização"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => {
            const arq = e.target.files?.[0];
            e.target.value = '';
            if (arq) void processarEnvio(arq);
          }}
        />

        <Button
          size="sm"
          variant="outline"
          loading={enviando}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="w-4 h-4" />
          {valorUrl ? 'Trocar imagem' : 'Enviar imagem'}
        </Button>

        {valorUrl && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onChangeUrl('')}
            disabled={enviando}
          >
            <Trash2 className="w-4 h-4" />
            Remover
          </Button>
        )}
      </div>

      <p className="text-xs text-[var(--color-text-muted)]">{hint}</p>

      {erroUpload && (
        <div
          role="alert"
          className="rounded-[var(--radius-sm)] border border-[var(--color-error)] bg-[var(--badge-error-bg)] text-[var(--badge-error-text)] p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium"
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {erroUpload.mensagem}
          </span>
          {erroUpload.podeTentarDeNovo && ultimoArquivo && (
            <button
              type="button"
              onClick={() => void processarEnvio(ultimoArquivo)}
              className="inline-flex items-center gap-1 font-bold underline cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Tentar de novo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
