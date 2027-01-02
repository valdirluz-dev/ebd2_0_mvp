import React, { useId } from 'react';
import type { TemaLuminosidade } from '../../themes/types';

/**
 * Estrelas fixas e determinísticas para compor o campo estelar sem cintilação
 * nem aleatoriedade entre renderizações.
 */
const ESTRELAS_CAMPO = [
  { x: 6, y: 11, r: 1.4, o: 0.9, c: '#FFFFFF' },
  { x: 14, y: 24, r: 0.9, o: 0.72, c: '#E9D5FF' },
  { x: 19, y: 7, r: 1.8, o: 0.95, c: '#F5D0FE' },
  { x: 27, y: 31, r: 1.1, o: 0.76, c: '#BAE6FD' },
  { x: 35, y: 14, r: 1.3, o: 0.85, c: '#FFFFFF' },
  { x: 43, y: 22, r: 0.8, o: 0.68, c: '#DDD6FE' },
  { x: 52, y: 9, r: 1.6, o: 0.92, c: '#FFFFFF' },
  { x: 61, y: 18, r: 1.1, o: 0.78, c: '#E9D5FF' },
  { x: 69, y: 8, r: 1.4, o: 0.88, c: '#C4B5FD' },
  { x: 77, y: 21, r: 1.9, o: 0.95, c: '#FFFFFF' },
  { x: 86, y: 12, r: 1.2, o: 0.82, c: '#BAE6FD' },
  { x: 93, y: 26, r: 1.5, o: 0.9, c: '#F5D0FE' },
  { x: 8, y: 46, r: 1.2, o: 0.8, c: '#E9D5FF' },
  { x: 16, y: 58, r: 1.6, o: 0.88, c: '#FFFFFF' },
  { x: 23, y: 71, r: 1.0, o: 0.72, c: '#C4B5FD' },
  { x: 11, y: 84, r: 1.5, o: 0.9, c: '#BAE6FD' },
  { x: 29, y: 88, r: 1.2, o: 0.8, c: '#FFFFFF' },
  { x: 41, y: 79, r: 1.0, o: 0.74, c: '#F5D0FE' },
  { x: 56, y: 86, r: 1.7, o: 0.92, c: '#FFFFFF' },
  { x: 67, y: 74, r: 1.1, o: 0.76, c: '#DDD6FE' },
  { x: 79, y: 82, r: 1.4, o: 0.86, c: '#BAE6FD' },
  { x: 89, y: 69, r: 1.8, o: 0.94, c: '#FFFFFF' },
  { x: 94, y: 49, r: 1.1, o: 0.78, c: '#E9D5FF' },
  { x: 91, y: 89, r: 1.3, o: 0.85, c: '#F5D0FE' },
  { x: 33, y: 52, r: 1.0, o: 0.65, c: '#FFFFFF' },
  { x: 64, y: 44, r: 1.2, o: 0.75, c: '#F5D0FE' },
  { x: 74, y: 59, r: 0.9, o: 0.7, c: '#BAE6FD' },
  { x: 48, y: 65, r: 1.1, o: 0.72, c: '#FFFFFF' },
];

const ESTRELAS_BRILHO = [
  { x: 18, y: 18, s: 1.15, c: '#FFFFFF' },
  { x: 63, y: 24, s: 1.4, c: '#F5D0FE' },
  { x: 82, y: 34, s: 1.0, c: '#BAE6FD' },
  { x: 26, y: 76, s: 1.1, c: '#E9D5FF' },
  { x: 76, y: 72, s: 1.25, c: '#FFFFFF' },
];

function EstrelaQuatroPontas({
  x,
  y,
  escala = 1,
  cor = '#FFFFFF',
  opacidade = 0.95,
}: {
  x: number;
  y: number;
  escala?: number;
  cor?: string;
  opacidade?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`} opacity={opacidade}>
      <path
        d="M0 -14 Q1.2 -1.6 14 0 Q1.2 1.6 0 14 Q-1.2 1.6 -14 0 Q-1.2 -1.6 0 -14 Z"
        fill={cor}
      />
      <circle cx="0" cy="0" r="2.2" fill="#FFFFFF" />
    </g>
  );
}

/**
 * Fundo de galáxia espiral roxa em tela cheia para o tema "Promessa das Estrelas".
 * Desenhado em camadas vetoriais e gradientes cósmicos sem elementos de interface falsos,
 * garantindo nitidez 4K em qualquer resolução e adaptação aos modos escuro e claro.
 */
export function GalaxyBackdrop({ tema }: { tema: TemaLuminosidade }) {
  const id = useId().replace(/:/g, '');
  const ehEscuro = tema === 'dark';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      style={{
        background: ehEscuro
          ? 'radial-gradient(ellipse 88% 72% at 54% 46%, #24104d 0%, #12082a 46%, #050311 82%, #020109 100%)'
          : 'radial-gradient(ellipse 86% 70% at 54% 44%, #e9dcff 0%, #e1d8fb 42%, #eceeff 78%, #f4f2fc 100%)',
      }}
    >
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id={`${id}-core`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={ehEscuro ? '#FFF7FF' : '#FFFFFF'} stopOpacity={ehEscuro ? '0.96' : '0.9'} />
            <stop offset="18%" stopColor={ehEscuro ? '#F0ABFC' : '#C084FC'} stopOpacity={ehEscuro ? '0.88' : '0.62'} />
            <stop offset="46%" stopColor={ehEscuro ? '#A855F7' : '#8B5CF6'} stopOpacity={ehEscuro ? '0.52' : '0.32'} />
            <stop offset="76%" stopColor={ehEscuro ? '#4C1D95' : '#6366F1'} stopOpacity={ehEscuro ? '0.18' : '0.12'} />
            <stop offset="100%" stopColor="#1E1042" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${id}-nebula-magenta`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E879F9" stopOpacity={ehEscuro ? '0.55' : '0.28'} />
            <stop offset="45%" stopColor="#9333EA" stopOpacity={ehEscuro ? '0.34' : '0.18'} />
            <stop offset="100%" stopColor="#3B0764" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${id}-nebula-indigo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity={ehEscuro ? '0.45' : '0.26'} />
            <stop offset="50%" stopColor="#4338CA" stopOpacity={ehEscuro ? '0.22' : '0.12'} />
            <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${id}-nebula-cyan`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity={ehEscuro ? '0.32' : '0.22'} />
            <stop offset="55%" stopColor="#6D28D9" stopOpacity={ehEscuro ? '0.14' : '0.08'} />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`${id}-arm-a`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F5D0FE" stopOpacity={ehEscuro ? '0.82' : '0.46'} />
            <stop offset="35%" stopColor="#C026D3" stopOpacity={ehEscuro ? '0.68' : '0.34'} />
            <stop offset="72%" stopColor="#7C3AED" stopOpacity={ehEscuro ? '0.42' : '0.2'} />
            <stop offset="100%" stopColor="#312E81" stopOpacity="0" />
          </linearGradient>

          <linearGradient id={`${id}-arm-b`} x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E9D5FF" stopOpacity={ehEscuro ? '0.78' : '0.42'} />
            <stop offset="40%" stopColor="#A855F7" stopOpacity={ehEscuro ? '0.62' : '0.3'} />
            <stop offset="78%" stopColor="#4F46E5" stopOpacity={ehEscuro ? '0.35' : '0.16'} />
            <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
          </linearGradient>

          <filter id={`${id}-blur-xl`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="42" />
          </filter>
          <filter id={`${id}-blur-md`} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id={`${id}-blur-sm`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* Nuvens nebulares de profundidade */}
        <ellipse
          cx="820"
          cy="490"
          rx="660"
          ry="370"
          transform="rotate(-18 820 490)"
          fill={`url(#${id}-nebula-magenta)`}
          filter={`url(#${id}-blur-xl)`}
        />
        <ellipse
          cx="430"
          cy="340"
          rx="420"
          ry="260"
          transform="rotate(-24 430 340)"
          fill={`url(#${id}-nebula-indigo)`}
          filter={`url(#${id}-blur-xl)`}
        />
        <ellipse
          cx="1210"
          cy="640"
          rx="440"
          ry="250"
          transform="rotate(-14 1210 640)"
          fill={`url(#${id}-nebula-cyan)`}
          filter={`url(#${id}-blur-xl)`}
        />

        {/* Galáxia espiral inclinada no estilo da referência */}
        <g transform="translate(830 495) rotate(-17) scale(1.08 0.72)">
          {/* Braços espirais largos e difusos */}
          <path
            d="M 0 0 C 90 -90, 260 -120, 420 -45 C 580 30, 640 190, 520 330 C 400 470, 140 500, -110 430"
            fill="none"
            stroke={`url(#${id}-arm-a)`}
            strokeWidth="128"
            strokeLinecap="round"
            filter={`url(#${id}-blur-xl)`}
          />
          <path
            d="M 0 0 C -95 95, -270 130, -440 55 C -600 -18, -650 -195, -525 -345 C -395 -485, -120 -510, 130 -435"
            fill="none"
            stroke={`url(#${id}-arm-b)`}
            strokeWidth="124"
            strokeLinecap="round"
            filter={`url(#${id}-blur-xl)`}
          />

          {/* Filamentos espirais luminosos intermediários */}
          <path
            d="M 10 -6 C 115 -105, 290 -115, 435 -25 C 560 55, 585 215, 450 325 C 330 420, 135 435, -45 385"
            fill="none"
            stroke={`url(#${id}-arm-a)`}
            strokeWidth="44"
            strokeLinecap="round"
            filter={`url(#${id}-blur-md)`}
          />
          <path
            d="M -12 8 C -125 110, -305 115, -455 25 C -575 -50, -590 -215, -455 -330 C -335 -430, -135 -440, 55 -385"
            fill="none"
            stroke={`url(#${id}-arm-b)`}
            strokeWidth="42"
            strokeLinecap="round"
            filter={`url(#${id}-blur-md)`}
          />

          {/* Fios estelares internos nítidos */}
          <path
            d="M 0 0 C 75 -65, 210 -78, 330 -12 C 425 42, 450 155, 355 235"
            fill="none"
            stroke="#F5D0FE"
            strokeOpacity={ehEscuro ? '0.58' : '0.32'}
            strokeWidth="14"
            strokeLinecap="round"
            filter={`url(#${id}-blur-sm)`}
          />
          <path
            d="M 0 0 C -75 68, -215 80, -335 12 C -430 -44, -450 -158, -350 -238"
            fill="none"
            stroke="#E9D5FF"
            strokeOpacity={ehEscuro ? '0.54' : '0.28'}
            strokeWidth="14"
            strokeLinecap="round"
            filter={`url(#${id}-blur-sm)`}
          />

          {/* Halo e núcleo galáctico radiante */}
          <ellipse cx="0" cy="0" rx="280" ry="185" fill={`url(#${id}-core)`} />
          <ellipse
            cx="0"
            cy="0"
            rx="105"
            ry="68"
            fill={ehEscuro ? '#FDF4FF' : '#FFFFFF'}
            fillOpacity={ehEscuro ? '0.55' : '0.45'}
            filter={`url(#${id}-blur-md)`}
          />
        </g>

        {/* Campo de estrelas */}
        <g opacity={ehEscuro ? 0.92 : 0.45}>
          {ESTRELAS_CAMPO.map((st, idx) => (
            <circle
              key={idx}
              cx={st.x * 16}
              cy={st.y * 10}
              r={st.r}
              fill={ehEscuro ? st.c : '#7C3AED'}
              opacity={st.o}
            />
          ))}
        </g>

        {/* Estrelas principais de 4 pontas */}
        <g opacity={ehEscuro ? 0.95 : 0.55}>
          {ESTRELAS_BRILHO.map((st, idx) => (
            <EstrelaQuatroPontas
              key={idx}
              x={st.x * 16}
              y={st.y * 10}
              escala={st.s}
              cor={ehEscuro ? st.c : '#7C3AED'}
            />
          ))}
        </g>
      </svg>

      {/* Vinheta sutil de legibilidade para manter cards e textos em contraste WCAG AA */}
      <div
        className="absolute inset-0"
        style={{
          background: ehEscuro
            ? 'radial-gradient(circle at 50% 45%, rgba(6, 3, 18, 0.14) 0%, rgba(5, 3, 14, 0.56) 100%)'
            : 'linear-gradient(180deg, rgba(244, 241, 254, 0.34) 0%, rgba(238, 240, 252, 0.52) 100%)',
        }}
      />
    </div>
  );
}

/**
 * Banner de galáxia cósmica para Perfil (variant="profile") e Ranking (variant="ranking").
 * Projetado para ser exibido tanto para o próprio aluno quanto para colegas que visualizarem
 * seu perfil ou linha no ranking.
 */
export function GalaxyBanner({
  variant = 'profile',
  className = '',
}: {
  variant?: 'profile' | 'ranking';
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const ehPerfil = variant === 'profile';

  return (
    <div
      aria-hidden="true"
      className={`relative w-full h-full overflow-hidden select-none pointer-events-none ${className}`}
      style={{
        background: ehPerfil
          ? 'linear-gradient(125deg, #09041c 0%, #240d52 38%, #4c147a 68%, #16093a 100%)'
          : 'linear-gradient(110deg, #12082e 0%, #311268 44%, #5b188c 74%, #181042 100%)',
      }}
    >
      <svg
        viewBox={ehPerfil ? '0 0 960 320' : '0 0 960 160'}
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id={`${id}-gb-core`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF7FF" stopOpacity="0.98" />
            <stop offset="22%" stopColor="#F0ABFC" stopOpacity="0.88" />
            <stop offset="52%" stopColor="#A855F7" stopOpacity="0.52" />
            <stop offset="82%" stopColor="#4C1D95" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#12062B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${id}-gb-cyan`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#6366F1" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`${id}-gb-swirl`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0" />
            <stop offset="28%" stopColor="#C026D3" stopOpacity="0.72" />
            <stop offset="52%" stopColor="#F5D0FE" stopOpacity="0.9" />
            <stop offset="76%" stopColor="#9333EA" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>

          <filter id={`${id}-gb-blur`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation={ehPerfil ? '18' : '12'} />
          </filter>
          <filter id={`${id}-gb-soft`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {ehPerfil ? (
          <>
            <ellipse
              cx="500"
              cy="155"
              rx="420"
              ry="145"
              transform="rotate(-11 500 155)"
              fill={`url(#${id}-gb-core)`}
            />
            <ellipse
              cx="190"
              cy="85"
              rx="240"
              ry="110"
              fill={`url(#${id}-gb-cyan)`}
              filter={`url(#${id}-gb-blur)`}
            />
            <ellipse
              cx="800"
              cy="225"
              rx="250"
              ry="115"
              fill={`url(#${id}-gb-cyan)`}
              filter={`url(#${id}-gb-blur)`}
            />

            {/* Braços espirais do banner de perfil */}
            <g transform="translate(500 158) rotate(-13)">
              <path
                d="M -390 78 C -230 -40, -65 -82, 35 -18 C 145 52, 265 44, 415 -68"
                fill="none"
                stroke={`url(#${id}-gb-swirl)`}
                strokeWidth="44"
                strokeLinecap="round"
                filter={`url(#${id}-gb-blur)`}
              />
              <path
                d="M -310 -66 C -150 48, -25 74, 85 12 C 195 -48, 300 -34, 395 62"
                fill="none"
                stroke={`url(#${id}-gb-swirl)`}
                strokeWidth="30"
                strokeLinecap="round"
                opacity="0.82"
                filter={`url(#${id}-gb-blur)`}
              />
              <path
                d="M -230 34 C -105 -32, -12 -38, 60 -2 C 140 36, 225 18, 300 -42"
                fill="none"
                stroke="#F5D0FE"
                strokeOpacity="0.72"
                strokeWidth="8"
                strokeLinecap="round"
                filter={`url(#${id}-gb-soft)`}
              />
              <ellipse cx="0" cy="0" rx="120" ry="52" fill={`url(#${id}-gb-core)`} />
            </g>

            {/* Estrelas e constelações sutis */}
            {[
              [82, 54, 1.8],
              [148, 128, 1.2],
              [224, 44, 1.5],
              [312, 236, 1.3],
              [395, 62, 1.6],
              [628, 52, 1.9],
              [708, 118, 1.3],
              [786, 48, 1.6],
              [868, 92, 1.8],
              [845, 224, 1.4],
              [122, 242, 1.5],
              [662, 248, 1.4],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity="0.9" />
            ))}
            <EstrelaQuatroPontas x={175} y={76} escala={0.95} cor="#BAE6FD" />
            <EstrelaQuatroPontas x={505} y={148} escala={1.25} cor="#FFFFFF" />
            <EstrelaQuatroPontas x={765} y={88} escala={1.05} cor="#F5D0FE" />
            <EstrelaQuatroPontas x={335} y={214} escala={0.75} cor="#E9D5FF" />
          </>
        ) : (
          <>
            {/* Variante horizontal otimizada para linha do ranking */}
            <ellipse
              cx="690"
              cy="80"
              rx="320"
              ry="105"
              fill={`url(#${id}-gb-core)`}
            />
            <ellipse
              cx="230"
              cy="75"
              rx="230"
              ry="90"
              fill={`url(#${id}-gb-cyan)`}
              filter={`url(#${id}-gb-blur)`}
            />
            <path
              d="M 40 128 C 260 32, 460 112, 680 68 C 805 42, 885 38, 945 20"
              fill="none"
              stroke={`url(#${id}-gb-swirl)`}
              strokeWidth="34"
              strokeLinecap="round"
              filter={`url(#${id}-gb-blur)`}
            />
            <path
              d="M 180 28 C 380 104, 570 30, 795 92"
              fill="none"
              stroke="#F5D0FE"
              strokeOpacity="0.58"
              strokeWidth="7"
              strokeLinecap="round"
              filter={`url(#${id}-gb-soft)`}
            />
            {[
              [112, 34, 1.4],
              [248, 122, 1.2],
              [386, 42, 1.5],
              [520, 118, 1.3],
              [652, 36, 1.7],
              [792, 126, 1.4],
              [878, 46, 1.6],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity="0.88" />
            ))}
            <EstrelaQuatroPontas x={695} y={76} escala={0.95} cor="#FFFFFF" />
            <EstrelaQuatroPontas x={335} y={54} escala={0.68} cor="#BAE6FD" />
            <EstrelaQuatroPontas x={855} y={62} escala={0.75} cor="#F5D0FE" />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * Borda cósmica orbital multi-camadas para avatares de alunos com o tema Promessa das Estrelas.
 * Inclui anel nebular luminoso, arco orbital inclinado, poeira estelar e estrelas de 4 pontas.
 */
export function CosmicAvatarFrame({ compact = false }: { compact?: boolean }) {
  const id = useId().replace(/:/g, '');
  const insetClass = compact
    ? '-inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)]'
    : '-inset-[8px] w-[calc(100%+16px)] h-[calc(100%+16px)]';

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`pointer-events-none absolute ${insetClass} overflow-visible select-none`}
    >
      <defs>
        <linearGradient id={`${id}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5D0FE" />
          <stop offset="28%" stopColor="#C026D3" />
          <stop offset="62%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>

        <linearGradient id={`${id}-orbit`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#E879F9" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.18" />
        </linearGradient>

        <filter id={`${id}-glow`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Halo externo nebular difuso */}
      <circle
        cx="60"
        cy="60"
        r="53"
        fill="none"
        stroke={`url(#${id}-ring)`}
        strokeWidth={compact ? '5.5' : '6.5'}
        opacity="0.34"
        filter={`url(#${id}-glow)`}
      />

      {/* Anel principal brilhante */}
      <circle
        cx="60"
        cy="60"
        r="51.5"
        fill="none"
        stroke={`url(#${id}-ring)`}
        strokeWidth={compact ? '3.4' : '3.8'}
        filter={`url(#${id}-glow)`}
      />

      {/* Anel interno de destaque cristalino */}
      <circle
        cx="60"
        cy="60"
        r="48.5"
        fill="none"
        stroke="#FDF4FF"
        strokeWidth="0.9"
        opacity="0.72"
      />

      {/* Trilha orbital pontilhada */}
      <circle
        cx="60"
        cy="60"
        r="56.5"
        fill="none"
        stroke={`url(#${id}-orbit)`}
        strokeWidth="1.2"
        strokeDasharray="10 7 3 8"
        opacity="0.85"
      />

      {/* Arco elíptico cósmico inclinado */}
      <ellipse
        cx="60"
        cy="60"
        rx="58"
        ry="49"
        transform="rotate(-24 60 60)"
        fill="none"
        stroke={`url(#${id}-orbit)`}
        strokeWidth={compact ? '1.3' : '1.6'}
        strokeDasharray="52 90 26 90"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Estrelas de 4 pontas e pontos brilhantes na órbita */}
      <EstrelaQuatroPontas
        x={22}
        y={21}
        escala={compact ? 0.56 : 0.7}
        cor="#FFFFFF"
      />
      <EstrelaQuatroPontas
        x={100}
        y={89}
        escala={compact ? 0.52 : 0.65}
        cor="#F5D0FE"
      />
      <EstrelaQuatroPontas
        x={101}
        y={27}
        escala={compact ? 0.38 : 0.48}
        cor="#BAE6FD"
      />
      <circle cx="17" cy="84" r={compact ? '2.2' : '2.6'} fill="#38BDF8" />
      <circle cx="60" cy="4" r={compact ? '1.9' : '2.2'} fill="#F5D0FE" />
      <circle cx="64" cy="116" r={compact ? '1.7' : '2'} fill="#C4B5FD" />
    </svg>
  );
}
