const MAX_ARQUIVO_BYTES = 50 * 1024 * 1024; // 50 MB antes da redução local
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB limite aceito pela API
const TIPOS_ACEITOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

export class ErroImagemLocal extends Error {
  codigo: 'IMAGEM_GRANDE_DEMAIS' | 'IMAGEM_INVALIDA';

  constructor(codigo: 'IMAGEM_GRANDE_DEMAIS' | 'IMAGEM_INVALIDA') {
    super(codigo);
    this.codigo = codigo;
  }
}

export function validarArquivoImagem(arquivo: File): void {
  if (!TIPOS_ACEITOS.has(arquivo.type)) {
    throw new ErroImagemLocal('IMAGEM_INVALIDA');
  }
  if (arquivo.size > MAX_ARQUIVO_BYTES) {
    throw new ErroImagemLocal('IMAGEM_GRANDE_DEMAIS');
  }
}

export async function reduzirImagemParaUpload(
  arquivo: File,
  larguraMax = 512,
  qualidade = 0.85
): Promise<File> {
  validarArquivoImagem(arquivo);

  return new Promise<File>((resolve, reject) => {
    const urlObjeto = URL.createObjectURL(arquivo);
    const img = new Image();

    img.onload = () => {
      try {
        const escala = Math.min(1, larguraMax / Math.max(img.width, img.height, 1));
        const largura = Math.max(1, Math.round(img.width * escala));
        const altura = Math.max(1, Math.round(img.height * escala));

        const canvas = document.createElement('canvas');
        canvas.width = largura;
        canvas.height = altura;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(urlObjeto);
          if (arquivo.size > MAX_UPLOAD_BYTES) {
            reject(new ErroImagemLocal('IMAGEM_GRANDE_DEMAIS'));
            return;
          }
          resolve(arquivo);
          return;
        }

        ctx.drawImage(img, 0, 0, largura, altura);
        const tipoSaida = arquivo.type === 'image/png' ? 'image/png' : 'image/webp';
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(urlObjeto);
            if (!blob) {
              if (arquivo.size > MAX_UPLOAD_BYTES) {
                reject(new ErroImagemLocal('IMAGEM_GRANDE_DEMAIS'));
                return;
              }
              resolve(arquivo);
              return;
            }
            if (blob.size > MAX_UPLOAD_BYTES) {
              reject(new ErroImagemLocal('IMAGEM_GRANDE_DEMAIS'));
              return;
            }
            const extensao = tipoSaida === 'image/png' ? 'png' : 'webp';
            const nomeBase = arquivo.name.replace(/\.[^.]+$/, '') || 'imagem';
            resolve(new File([blob], `${nomeBase}.${extensao}`, { type: tipoSaida }));
          },
          tipoSaida,
          qualidade
        );
      } catch {
        URL.revokeObjectURL(urlObjeto);
        reject(new ErroImagemLocal('IMAGEM_INVALIDA'));
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(urlObjeto);
      reject(new ErroImagemLocal('IMAGEM_INVALIDA'));
    };

    img.src = urlObjeto;
  });
}
