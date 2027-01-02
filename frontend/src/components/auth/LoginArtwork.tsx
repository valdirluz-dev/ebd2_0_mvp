import React from 'react';

export function LoginBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[linear-gradient(155deg,#E2EBF9_0%,#D4E0F5_48%,#C5D6F2_100%)] dark:bg-[linear-gradient(155deg,#070D1D_0%,#0B152C_48%,#0E1D3D_100%)]"
    >
      {/* Reflexo suave central atrás do card/emblema */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_56%_44%_at_50%_28%,rgba(255,255,255,0.48)_0%,rgba(205,222,250,0.18)_52%,rgba(148,178,236,0.16)_100%)] dark:bg-[radial-gradient(ellipse_62%_46%_at_50%_26%,rgba(46,112,255,0.22)_0%,rgba(19,43,96,0.12)_56%,rgba(7,13,29,0)_100%)]" />

      {/* Arco 3D translúcido — canto superior esquerdo */}
      <div
        className="absolute -top-[160px] -left-[180px] w-[360px] h-[360px] sm:-top-[190px] sm:-left-[190px] sm:w-[460px] sm:h-[460px] lg:-top-[220px] lg:-left-[150px] lg:w-[580px] lg:h-[580px] rounded-full dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 30% 20% at 62% 72%, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0) 100%), radial-gradient(circle at 36% 32%, rgba(255,255,255,0.88) 0%, rgba(212,228,255,0.68) 42%, rgba(124,168,255,0.60) 76%, rgba(56,112,248,0.66) 100%)',
          boxShadow:
            '0 0 0 20px rgba(74,130,255,0.28), 0 0 0 22px rgba(255,255,255,0.92), 18px 34px 72px rgba(22,60,174,0.44), 6px 14px 24px rgba(18,50,152,0.28), inset -12px -18px 36px rgba(34,88,236,0.58), inset 14px 16px 30px rgba(255,255,255,0.98)',
        }}
      />
      {/* Aro luminoso extra para modo escuro — superior esquerdo */}
      <div
        className="hidden dark:block absolute -top-[160px] -left-[180px] w-[360px] h-[360px] sm:-top-[190px] sm:-left-[190px] sm:w-[460px] sm:h-[460px] lg:-top-[220px] lg:-left-[150px] lg:w-[580px] lg:h-[580px] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 38% 36%, rgba(20,38,78,0.65) 0%, rgba(16,38,94,0.45) 62%, rgba(45,114,255,0.36) 100%)',
          boxShadow:
            '0 0 0 18px rgba(48,116,255,0.14), 0 0 0 19px rgba(145,186,255,0.32), 0 24px 60px rgba(16,76,255,0.32), inset -6px -10px 28px rgba(56,128,255,0.42), inset 8px 10px 22px rgba(180,210,255,0.16)',
        }}
      />

      {/* Esfera 3D escultural — lateral direita */}
      <div
        className="absolute top-[19%] -right-[92px] w-[164px] h-[164px] sm:-right-[74px] sm:w-[210px] sm:h-[210px] lg:top-[22%] lg:-right-[85px] lg:w-[290px] lg:h-[290px] rounded-full dark:hidden"
        style={{
          background:
            'radial-gradient(circle at 29% 22%, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.68) 12%, rgba(255,255,255,0) 28%), radial-gradient(ellipse 38% 24% at 62% 84%, rgba(212,234,255,0.65) 0%, rgba(212,234,255,0) 100%), radial-gradient(circle at 34% 28%, #FFFFFF 0%, #D5E4FF 30%, #8BB0FF 68%, #5482F5 92%, #3C6AE8 100%)',
          boxShadow:
            '-24px 34px 66px rgba(24,62,178,0.42), -10px 16px 26px rgba(20,52,158,0.28), inset 12px 14px 28px rgba(255,255,255,0.98), inset -18px -22px 40px rgba(32,76,226,0.58), inset 0 -4px 12px rgba(255,255,255,0.55)',
        }}
      />
      <div
        className="hidden dark:block absolute top-[19%] -right-[92px] w-[164px] h-[164px] sm:-right-[74px] sm:w-[210px] sm:h-[210px] lg:top-[22%] lg:-right-[85px] lg:w-[290px] lg:h-[290px] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 32% 28%, rgba(120,168,255,0.58) 0%, rgba(44,92,216,0.55) 45%, rgba(18,39,96,0.88) 100%)',
          boxShadow:
            '-14px 20px 54px rgba(18,68,220,0.36), inset 8px 10px 24px rgba(190,218,255,0.36), inset -12px -14px 30px rgba(8,18,52,0.72)',
        }}
      />

      {/* Arco translúcido — canto inferior esquerdo */}
      <div
        className="absolute -bottom-[110px] -left-[96px] w-[240px] h-[240px] sm:-bottom-[130px] sm:-left-[110px] sm:w-[300px] sm:h-[300px] lg:-bottom-[170px] lg:-left-[110px] lg:w-[400px] lg:h-[400px] rounded-full dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 36% 22% at 48% 20%, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0) 100%), radial-gradient(circle at 54% 30%, rgba(255,255,255,0.88) 0%, rgba(198,218,255,0.68) 54%, rgba(92,144,255,0.62) 86%, rgba(54,106,242,0.68) 100%)',
          boxShadow:
            '14px -18px 54px rgba(26,68,188,0.40), 4px -8px 22px rgba(22,58,166,0.26), inset 0 12px 26px rgba(255,255,255,0.98), inset -10px -18px 36px rgba(36,88,232,0.52)',
          border: '2px solid rgba(255,255,255,0.94)',
        }}
      />
      <div
        className="hidden dark:block absolute -bottom-[110px] -left-[96px] w-[240px] h-[240px] sm:-bottom-[130px] sm:-left-[110px] sm:w-[300px] sm:h-[300px] lg:-bottom-[170px] lg:-left-[110px] lg:w-[400px] lg:h-[400px] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 58% 34%, rgba(84,142,255,0.26) 0%, rgba(22,48,112,0.52) 68%, rgba(10,24,62,0.72) 100%)',
          boxShadow:
            '0 -8px 40px rgba(36,102,255,0.28), inset 0 6px 18px rgba(170,206,255,0.22), inset 0 -10px 24px rgba(6,14,38,0.6)',
          border: '1px solid rgba(145,186,255,0.26)',
        }}
      />

      {/* Arco escultural — canto inferior direito */}
      <div
        className="absolute -bottom-[170px] -right-[145px] w-[350px] h-[350px] sm:-bottom-[195px] sm:-right-[160px] sm:w-[430px] sm:h-[430px] lg:-bottom-[240px] lg:-right-[170px] lg:w-[560px] lg:h-[560px] rounded-full dark:hidden"
        style={{
          background:
            'radial-gradient(ellipse 40% 24% at 32% 24%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%), radial-gradient(circle at 28% 26%, rgba(248,251,255,0.98) 0%, rgba(196,214,248,0.90) 56%, rgba(132,162,226,0.88) 88%, rgba(104,138,214,0.90) 100%)',
          boxShadow:
            '0 0 0 12px rgba(255,255,255,0.90), 0 0 0 14px rgba(178,200,242,0.55), -20px -24px 62px rgba(26,64,178,0.40), -8px -10px 24px rgba(20,52,152,0.26), inset 14px 16px 34px rgba(255,255,255,0.98), inset -16px -18px 38px rgba(72,110,204,0.34)',
        }}
      />
      <div
        className="hidden dark:block absolute -bottom-[170px] -right-[145px] w-[350px] h-[350px] sm:-bottom-[195px] sm:-right-[160px] sm:w-[430px] sm:h-[430px] lg:-bottom-[240px] lg:-right-[170px] lg:w-[560px] lg:h-[560px] rounded-full"
        style={{
          background:
            'radial-gradient(circle at 30% 28%, rgba(30,58,122,0.72) 0%, rgba(15,30,68,0.82) 65%, rgba(8,16,38,0.92) 100%)',
          boxShadow:
            '0 0 0 10px rgba(132,174,255,0.1), -12px -12px 44px rgba(28,84,230,0.22), inset 10px 10px 28px rgba(164,198,255,0.12)',
        }}
      />
    </div>
  );
}

export function LoginFlameEmblem() {
  return (
    <div
      aria-hidden="true"
      className="relative flex items-center justify-center w-[150px] h-[150px] sm:w-[164px] sm:h-[164px] rounded-[40px] sm:rounded-[44px] bg-[linear-gradient(145deg,rgba(255,255,255,0.98)_0%,rgba(238,244,255,0.94)_100%)] dark:bg-[linear-gradient(145deg,rgba(32,52,102,0.78)_0%,rgba(14,25,54,0.88)_100%)] border border-[#C3D4F2] dark:border-blue-300/20 shadow-[0_26px_54px_-12px_rgba(20,56,158,0.32),0_10px_22px_-6px_rgba(32,70,178,0.18),inset_0_2px_4px_rgba(255,255,255,1),inset_0_-10px_20px_rgba(142,172,236,0.24)] dark:shadow-[0_26px_54px_-12px_rgba(0,0,0,0.62),0_0_32px_rgba(42,110,255,0.22),inset_0_1px_2px_rgba(180,210,255,0.3),inset_0_-10px_22px_rgba(6,12,30,0.68)] backdrop-blur-xl"
    >
      {/* Brilho interno suave no canto superior esquerdo da peça */}
      <div className="pointer-events-none absolute inset-[2px] rounded-[38px] sm:rounded-[42px] bg-[radial-gradient(circle_at_24%_18%,rgba(255,255,255,0.9)_0%,rgba(255,255,255,0)_52%)] dark:bg-[radial-gradient(circle_at_24%_18%,rgba(130,180,255,0.22)_0%,rgba(255,255,255,0)_52%)]" />

      <svg
        viewBox="0 0 200 200"
        className="relative w-[124px] h-[124px] sm:w-[138px] sm:h-[138px] drop-shadow-[0_12px_16px_rgba(24,62,188,0.26)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Fita 1 — Azul real profundo (base/esquerda) */}
          <linearGradient id="ebdFlameDeepMain" x1="48" y1="74" x2="108" y2="176" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1B66FF" />
            <stop offset="48%" stopColor="#0841D6" />
            <stop offset="100%" stopColor="#00238F" />
          </linearGradient>
          <linearGradient id="ebdFlameDeepEdge" x1="46" y1="90" x2="104" y2="160" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#65B8FF" />
            <stop offset="55%" stopColor="#1E74FF" />
            <stop offset="100%" stopColor="#093BB8" />
          </linearGradient>

          {/* Fita 2 — Azul elétrico brilhante (centro) */}
          <linearGradient id="ebdFlameMidMain" x1="72" y1="48" x2="132" y2="152" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#66CCFF" />
            <stop offset="42%" stopColor="#1778FF" />
            <stop offset="100%" stopColor="#0645DF" />
          </linearGradient>
          <linearGradient id="ebdFlameMidEdge" x1="72" y1="62" x2="128" y2="132" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B8E7FF" />
            <stop offset="50%" stopColor="#3DA4FF" />
            <stop offset="100%" stopColor="#0F63F5" />
          </linearGradient>

          {/* Fita 3 — Pérola branca luminosa (topo/direita) */}
          <linearGradient id="ebdFlameLightMain" x1="98" y1="24" x2="154" y2="124" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#EAF1FF" />
            <stop offset="100%" stopColor="#BDD1FF" />
          </linearGradient>
          <linearGradient id="ebdFlameLightShade" x1="98" y1="68" x2="152" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#94B2FF" stopOpacity="0.45" />
          </linearGradient>

          <filter id="ebdRibbonShadow" x="-20%" y="-20%" width="145%" height="145%">
            <feDropShadow dx="-2" dy="6" stdDeviation="4" floodColor="#0B2E8A" floodOpacity="0.24" />
          </filter>
        </defs>

        {/* Lâmina 3 (trás/direita — Pérola branca) */}
        <g filter="url(#ebdRibbonShadow)">
          <path
            d="M99 22 C121 48, 152 61, 154 90 C155 106, 146 118, 134 125 C137 103, 118 88, 98 72 C80 57, 83 37, 99 22 Z"
            fill="url(#ebdFlameLightMain)"
            stroke="rgba(255,255,255,0.9)"
            strokeWidth="1"
          />
          <path
            d="M101 27 C118 50, 143 65, 145 92 C146 101, 143 110, 137 117 C138 100, 120 86, 101 70 C89 59, 89 41, 101 27 Z"
            fill="url(#ebdFlameLightShade)"
          />
        </g>

        {/* Lâmina 2 (centro — Azul elétrico) */}
        <g filter="url(#ebdRibbonShadow)">
          <path
            d="M77 47 C97 72, 129 85, 133 114 C136 131, 127 144, 115 151 C119 128, 97 113, 76 96 C57 81, 61 61, 77 47 Z"
            fill="url(#ebdFlameMidMain)"
          />
          <path
            d="M77 49 C93 72, 119 88, 124 114 C126 125, 124 134, 118 143 C121 124, 99 109, 79 92 C65 80, 64 62, 77 49 Z"
            fill="url(#ebdFlameMidEdge)"
            fillOpacity="0.6"
          />
          <path
            d="M76 51 C91 71, 114 85, 121 107"
            stroke="#D6F3FF"
            strokeOpacity="0.72"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Lâmina 1 (frente/esquerda — Azul real profundo) */}
        <g filter="url(#ebdRibbonShadow)">
          <path
            d="M55 72 C75 97, 107 110, 111 139 C114 156, 105 169, 93 176 C97 153, 75 138, 54 121 C35 106, 39 86, 55 72 Z"
            fill="url(#ebdFlameDeepMain)"
          />
          <path
            d="M55 75 C70 97, 97 113, 102 138 C104 149, 102 159, 96 168 C99 149, 77 134, 57 117 C43 105, 42 87, 55 75 Z"
            fill="url(#ebdFlameDeepEdge)"
            fillOpacity="0.58"
          />
          <path
            d="M54 77 C69 96, 92 110, 99 131"
            stroke="#9AD1FF"
            strokeOpacity="0.65"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
