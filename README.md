# Grêmio no Brasileirão — comparativo

Dashboard estático (Next.js + Recharts) que compara a campanha do **Grêmio** no **Brasileirão Série A** de **2027** com **2020, 2021, 2023, 2024, 2025 e 2026** (2022 fora por ter sido na Série B).

## Configuração de temporadas

A temporada atual e o histórico ficam centralizados em [`src/lib/seasons.config.ts`](src/lib/seasons.config.ts) (`CURRENT_SEASON_YEAR` e `HISTORICAL_YEARS`). O frontend carrega automaticamente `data/{ano}.json` em tempo de build, e os scripts (`update:current`, `healthcheck:current`, `seed:historical`, `seed:elo`) leem essa mesma configuração.

## Dados

| Fonte | Uso |
|--------|-----|
| [openfootball/south-america](https://github.com/openfootball/south-america/tree/master/brazil) (`YYYY_br1.txt`) | Temporadas históricas e temporada atual quando o arquivo TXT está atualizado. |
| [campeonato-brasileiro-api](https://www.npmjs.com/package/campeonato-brasileiro-api) + Globo Esporte (`jogos API`) | Backfill de rodadas quando o TXT está atrás e sincronização da posição oficial da tabela em rodadas encerradas. |
| **Elo (cálculo local)** | Reprocessa todos os jogos da Série A desde **2018** (warm-up) com o método descrito em [Yuri Malheiros — Elo Brasileirão](https://www.yurimalheiros.com/elo-brasileirao/) (K=20, rating inicial 1000, sem mando). O Elo do Grêmio em **2022** não muda (não disputou a Série A); os outros times continuam a ser atualizados. |

Os JSON em `data/` são versionados no Git. A posição na tabela por rodada é simulada a partir de **todos** os jogos do campeonato seguindo os critérios da CBF (pontos → vitórias → saldo de gols → gols pró), com sincronização da posição oficial da tabela do GE nas rodadas encerradas (cobrindo empates disciplinares por cartões, como Grêmio × Mirassol em 2026).

### Modo pré-temporada

Antes do início do campeonato atual (`rounds: []`), tanto o frontend quanto os scripts `update:current` e `healthcheck:current` operam em **modo pré-temporada**:
- `update:current` valida se o payload do GE corresponde ao `CURRENT_SEASON_YEAR` antes de gravar qualquer partida, evitando misturar dados da temporada anterior.
- `healthcheck:current` valida o arquivo sem falsos positivos enquanto o GE ainda exibe a temporada anterior.

## Desenvolvimento local

```bash
npm install
npm run dev
```

Gerar de novo os JSONs históricos (`HISTORICAL_YEARS`) **com Elo**:

```bash
npm run seed:historical
```

Atualizar a temporada atual (ou outra específica via `--year=YYYY`):

```bash
npm run update:current
# exemplo: npx tsx scripts/update-current.ts --year=2026
```

Só recalcular Elo nos JSONs já existentes:

```bash
npm run seed:elo
```

Validações e build de produção (gera `out/` para export estático):

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

## Deploy (Netlify)

1. Repositório no GitHub.
2. No Netlify: **Add new site** → **Import an existing project** → conecte o repo.
3. Configuração via [`netlify.toml`](netlify.toml):
   - **Build command:** `npm run build`
   - **Publish directory:** `out`
4. Variável opcional em produção: **`NEXT_PUBLIC_SITE_URL`** — URL canônica (sem barra final) para `robots.txt`, `sitemap.xml` e `metadataBase`. Se não definida, o build usa automaticamente `URL` / `DEPLOY_PRIME_URL` injetadas pelo Netlify.

### Open Graph automático (imagens e metadados)

- **Home:** [`src/app/opengraph-image.tsx`](src/app/opengraph-image.tsx) e [`src/app/twitter-image.tsx`](src/app/twitter-image.tsx) geram automaticamente uma imagem PNG `1200×630` em build-time (`force-static`) com os dados reais da temporada atual (pré-temporada ou campanha ativa).
- **Novas páginas:** exporte `export const metadata = createPageMetadata({ title, description, path })` usando [`src/lib/seo.ts`](src/lib/seo.ts) para gerar automaticamente todas as tags Open Graph, Twitter Card e canonical. Rotas sem imagem própria herdam o `opengraph-image.tsx` da raiz; para gerar uma imagem dedicada, crie um `opengraph-image.tsx` na pasta da rota chamando `renderOgImage(...)` de [`src/lib/og/renderOgImage.tsx`](src/lib/og/renderOgImage.tsx).

## Atualização automática

- **Brasileirão ([`.github/workflows/update-data.yml`](.github/workflows/update-data.yml)):** roda **terça e sexta às 10:00 (BRT)** e em **workflow_dispatch** manual (`typecheck` → `test` → `update:current` → `healthcheck:current` → commit/push se `data/*.json` mudar).
- **Textos do Substack:** o feed `https://gremismo.substack.com/feed.xml` é buscado **uma vez antes do build na Netlify/CI**, no script `prebuild` (`tsx scripts/update-posts.ts --build`), que atualiza `data/posts.json`; se o fetch falhar, o erro é logado e o build segue com o snapshot commitado. Em builds locais, o `prebuild` reutiliza o snapshot commitado para não sujar `data/posts.json` (`SUBSTACK_FEED_FETCH=on` força o fetch em build local; `SUBSTACK_FEED_FETCH=off` desativa mesmo na Netlify). O workflow [`.github/workflows/update-posts.yml`](.github/workflows/update-posts.yml) roda **todo domingo às 12:00 (BRT)** e em **workflow_dispatch** manual, mas só dispara um novo build via build hook da Netlify (secret `NETLIFY_BUILD_HOOK_URL`) — o fetch não roda no GitHub Actions porque o Substack/Cloudflare bloqueia os IPs dos runners com HTTP 403. Para atualizar o snapshot commitado, rode `npm run update:posts` localmente. O build gera automaticamente a capa PNG `1200×630` em `/posts/[slug]/card.png`.

## Licença dos dados

Datasets OpenFootball: [CC0](https://github.com/openfootball/south-america/blob/master/LICENSE.md). Respeite os termos de uso do site da Globo ao usar o fallback de scraping. O método Elo explicado em [yurimalheiros.com](https://www.yurimalheiros.com/elo-brasileirao/) é referência metodológica; a implementação e os números gerados neste repositório são responsabilidade do projeto.
