export type OgMetric = {
  label: string;
  value: string;
  sublabel?: string;
  accent?: boolean;
};

export type OgSparklineSeries = {
  points: number[];
  color: string;
  strokeWidth?: number;
  opacity?: number;
};

export type OgCardProps = {
  eyebrow: string;
  badge?: string;
  title: string;
  subtitle: string;
  metrics?: OgMetric[];
  sparkline?: OgSparklineSeries[];
  footerLeft?: string;
  footerRight?: string;
};

function buildSparklinePath(
  values: number[],
  width: number,
  height: number,
  maxY: number
): string {
  if (values.length < 2) return "";
  const padX = 10;
  const padY = 12;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const maxX = Math.max(values.length - 1, 1);

  return values
    .map((v, i) => {
      const x = padX + (i / maxX) * usableW;
      const clamped = Math.max(0, Math.min(maxY, v));
      const y = height - padY - (clamped / maxY) * usableH;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

/**
 * Template 1200×630 compatível com Satori (`next/og`), inspirado nas cores
 * e no movimento diagonal das bandeiras e trapos da Geral do Grêmio.
 */
export function OgCardTemplate({
  eyebrow,
  badge,
  title,
  subtitle,
  metrics = [],
  sparkline = [],
  footerLeft = "Grêmio no Brasileirão",
  footerRight = "2020–2027",
}: OgCardProps) {
  const sparkW = 300;
  const sparkH = 124;
  const maxY = Math.max(
    70,
    ...sparkline.flatMap((s) => s.points)
  );

  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#09090b",
        color: "#fafafa",
        fontFamily: "Geist",
      }}
    >
      {/* Fundo gráfico: luzes de estádio, fumaça sutil e bandeiras/trapos tricolores em movimento */}
      <svg
        width="1200"
        height="630"
        viewBox="0 0 1200 630"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "1200px",
          height: "630px",
        }}
      >
        <defs>
          <radialGradient id="stadiumBlue" cx="80%" cy="18%" r="60%">
            <stop offset="0%" stopColor="#1ca9e6" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#0e72bc" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="stadiumSmoke" cx="62%" cy="62%" r="48%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.12" />
            <stop offset="55%" stopColor="#7ec8f5" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="leftGlow" cx="10%" cy="85%" r="45%">
            <stop offset="0%" stopColor="#0e72bc" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="celesteFlag" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="45%" stopColor="#1ca9e6" />
            <stop offset="100%" stopColor="#0e72bc" />
          </linearGradient>
          <linearGradient id="whiteFlag" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#d4d4d8" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="fadeLeftMask" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#09090b" stopOpacity="0.98" />
            <stop offset="56%" stopColor="#09090b" stopOpacity="0.82" />
            <stop offset="78%" stopColor="#09090b" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="fadeBottomMask" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#09090b" stopOpacity="0" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        {/* Base & atmosfera de estádio */}
        <rect width="1200" height="630" fill="#09090b" />
        <rect width="1200" height="630" fill="url(#stadiumBlue)" />
        <rect width="1200" height="630" fill="url(#leftGlow)" />

        {/* Bandeira principal ondulando na metade direita (tricolor azul / preto / branco) */}
        {/* Faixa celeste superior ondulada */}
        <path
          d="M 690 -40 C 810 110, 910 20, 1040 165 C 1110 245, 1170 210, 1240 270 L 1240 -40 Z"
          fill="url(#celesteFlag)"
          opacity="0.92"
        />
        {/* Dobra escura (preto do manto / bandeira) */}
        <path
          d="M 640 -40 C 765 130, 880 55, 1015 215 C 1095 310, 1165 270, 1240 340 L 1240 255 C 1165 195, 1105 225, 1030 148 C 905 15, 800 95, 690 -40 Z"
          fill="#09090b"
          opacity="0.96"
        />
        {/* Faixa branca ondulada */}
        <path
          d="M 605 -40 C 735 145, 855 82, 995 250 C 1082 354, 1160 318, 1240 392 L 1240 330 C 1160 264, 1090 302, 1012 208 C 878 52, 762 124, 642 -40 Z"
          fill="url(#whiteFlag)"
          opacity="0.92"
        />
        {/* Segunda faixa preta */}
        <path
          d="M 568 -40 C 705 162, 830 115, 975 292 C 1068 404, 1155 372, 1240 448 L 1240 386 C 1158 312, 1080 348, 992 246 C 854 78, 732 140, 608 -40 Z"
          fill="#09090b"
          opacity="0.95"
        />
        {/* Segunda faixa celeste vibrante */}
        <path
          d="M 522 -40 C 668 184, 800 154, 952 342 C 1052 465, 1148 438, 1240 520 L 1240 442 C 1152 366, 1066 398, 972 288 C 828 112, 702 158, 570 -40 Z"
          fill="url(#celesteFlag)"
          opacity="0.88"
        />

        {/* Trapos diagonais descendo no canto inferior direito (referência direta à Geral) */}
        <path
          d="M 865 650 C 920 510, 995 450, 1075 340 L 1118 368 C 1038 482, 965 538, 916 650 Z"
          fill="#1ca9e6"
          opacity="0.65"
        />
        <path
          d="M 935 650 C 990 525, 1065 470, 1148 370 L 1175 392 C 1094 494, 1022 548, 972 650 Z"
          fill="#fafafa"
          opacity="0.72"
        />
        <path
          d="M 1018 650 C 1068 545, 1138 498, 1225 415 L 1250 445 C 1168 525, 1105 572, 1060 650 Z"
          fill="#0e72bc"
          opacity="0.82"
        />

        {/* Bandeira ondulada sutil no canto inferior esquerdo */}
        <path
          d="M -30 530 C 70 490, 155 565, 270 520 L 290 650 L -30 650 Z"
          fill="#0e72bc"
          opacity="0.18"
        />
        <path
          d="M -30 572 C 75 538, 160 602, 278 562 L 290 584 C 165 625, 78 564, -30 598 Z"
          fill="#fafafa"
          opacity="0.14"
        />

        {/* Véu de contraste para leitura impecável do texto à esquerda + rodapé + névoa de estádio */}
        <rect width="1200" height="630" fill="url(#fadeLeftMask)" />
        <rect x="0" y="510" width="1200" height="120" fill="url(#fadeBottomMask)" />
        <rect width="1200" height="630" fill="url(#stadiumSmoke)" />

        {/* Faixa superior tricolor fina (identidade Grêmio) */}
        <rect x="0" y="0" width="1200" height="6" fill="#09090b" />
        <rect x="0" y="0" width="520" height="6" fill="#1ca9e6" />
        <rect x="520" y="0" width="140" height="6" fill="#09090b" />
        <rect x="660" y="0" width="540" height="6" fill="#fafafa" />
      </svg>

      {/* Conteúdo principal */}
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "52px 64px 44px 64px",
        }}
      >
        {/* Cabeçalho: barra tricolor + eyebrow + badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                display: "flex",
                width: "60px",
                height: "10px",
                borderRadius: "999px",
                overflow: "hidden",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <div style={{ flex: 1, backgroundColor: "#1ca9e6", display: "flex" }} />
              <div style={{ width: "12px", backgroundColor: "#09090b", display: "flex" }} />
              <div style={{ flex: 1, backgroundColor: "#fafafa", display: "flex" }} />
            </div>
            <span
              style={{
                fontSize: "18px",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#7ec8f5",
              }}
            >
              {eyebrow}
            </span>
          </div>

          {badge ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 18px",
                borderRadius: "999px",
                backgroundColor: "rgba(9, 9, 11, 0.78)",
                border: "1px solid rgba(56, 189, 248, 0.55)",
                color: "#e0f2fe",
                fontSize: "16px",
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  backgroundColor: "#38bdf8",
                  display: "flex",
                }}
              />
              <span>{badge}</span>
            </div>
          ) : null}
        </div>

        {/* Miolo: Título + Subtítulo à esquerda, Sparkline opcional à direita */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "36px",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              maxWidth: sparkline.length > 0 ? "710px" : "880px",
            }}
          >
            <div
              style={{
                fontSize:
                  title.length > 62
                    ? "44px"
                    : title.length > 42
                      ? "52px"
                      : "60px",
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: "#ffffff",
                display: "flex",
              }}
            >
              {title}
            </div>
            <div
              style={{
                fontSize: "24px",
                fontWeight: 400,
                lineHeight: 1.38,
                color: "#d4d4d8",
                display: "flex",
              }}
            >
              {subtitle}
            </div>
          </div>

          {sparkline.length > 0 ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                padding: "16px 18px",
                borderRadius: "18px",
                backgroundColor: "rgba(9, 9, 11, 0.84)",
                border: "1px solid rgba(255, 255, 255, 0.16)",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  color: "#a1a1aa",
                }}
              >
                Evolução de pontos (R1–R38)
              </span>
              <svg width={sparkW} height={sparkH} viewBox={`0 0 ${sparkW} ${sparkH}`}>
                <line
                  x1="10"
                  y1={sparkH - 12 - (45 / maxY) * (sparkH - 24)}
                  x2={sparkW - 10}
                  y2={sparkH - 12 - (45 / maxY) * (sparkH - 24)}
                  stroke="#52525b"
                  strokeDasharray="5 4"
                  strokeWidth="1.2"
                />
                {sparkline.map((series, idx) => (
                  <path
                    key={idx}
                    d={buildSparklinePath(series.points, sparkW, sparkH, maxY)}
                    fill="none"
                    stroke={series.color}
                    strokeWidth={series.strokeWidth ?? 2}
                    strokeOpacity={series.opacity ?? 0.85}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
              </svg>
            </div>
          ) : null}
        </div>

        {/* Rodapé: cards de métricas + assinatura */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            width: "100%",
          }}
        >
          {metrics.length > 0 ? (
            <div style={{ display: "flex", gap: "18px", width: "100%" }}>
              {metrics.slice(0, 4).map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    padding: "16px 20px",
                    borderRadius: "16px",
                    backgroundColor: m.accent
                      ? "rgba(14, 114, 188, 0.24)"
                      : "rgba(9, 9, 11, 0.84)",
                    border: m.accent
                      ? "1px solid rgba(56, 189, 248, 0.65)"
                      : "1px solid rgba(255, 255, 255, 0.14)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: m.accent ? "#bae6fd" : "#a1a1aa",
                    }}
                  >
                    {m.label}
                  </span>
                  <span
                    style={{
                      fontFamily: "Geist Mono",
                      fontSize: "30px",
                      fontWeight: 700,
                      color: m.accent ? "#7ec8f5" : "#ffffff",
                    }}
                  >
                    {m.value}
                  </span>
                  {m.sublabel ? (
                    <span
                      style={{
                        fontSize: "14px",
                        fontWeight: 400,
                        color: "#d4d4d8",
                      }}
                    >
                      {m.sublabel}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              paddingTop: "12px",
              borderTop: "1px solid rgba(255, 255, 255, 0.12)",
              fontSize: "16px",
              color: "#a1a1aa",
            }}
          >
            <span style={{ fontWeight: 700, color: "#e4e4e7" }}>
              {footerLeft}
            </span>
            <span style={{ fontFamily: "Geist Mono", color: "#7ec8f5" }}>
              {footerRight}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
