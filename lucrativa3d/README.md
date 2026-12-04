# LUCRATIVA 3D

SaaS de precificação de impressão 3D (FDM/filamento) para makers e pequenos negócios que vendem em marketplaces,
lojas e feiras.

**Stack:** Next.js 15 (App Router) + React 19 + TypeScript · PostgreSQL + Prisma · Tailwind CSS · Vitest

## Rodando localmente

```bash
cp .env.example .env              # defina AUTH_SECRET (openssl rand -hex 32)
docker compose up -d              # PostgreSQL local (ou use o seu)
npm install
npx prisma migrate dev            # cria as tabelas
npm run dev                       # http://localhost:3000
```

Scripts: `npm test` (motor de cálculo e leitor de G-code) · `npm run typecheck` · `npm run lint` · `npm run build`.

## Como o preço é calculado

Arquivo: `src/lib/pricing.ts` (função pura, roda no navegador e no servidor).

| Componente | Fórmula |
|---|---|
| Filamento | gramas × (1 + desperdício%) × preço/kg do carretel |
| Energia | potência (kW) × horas × tarifa R$/kWh |
| Desgaste da máquina | valor pago ÷ vida útil (h) × horas |
| Manutenção | R$/h × horas |
| Mão de obra | (preparação + acabamento em min) ÷ 60 × R$/h |
| Extras | embalagem, ímãs, tinta… |
| Reserva p/ falhas | (filamento + energia + máquina + manutenção) × taxa de falha% |

**Preço por unidade** = (custo unitário × (1 + markup%) + taxa fixa do canal) ÷ (1 − comissão% − impostos%)

Assim o lucro fica igual em qualquer canal: quem paga a comissão do marketplace é o preço, não a sua margem.
Opcionalmente, arredonda para cima até o próximo final ,90.

Ao salvar, o servidor **recalcula** com os dados do banco e grava um snapshot das entradas e do resultado.
Alterar uma impressora ou um filamento depois não muda orçamentos antigos.

## Estrutura

```
prisma/schema.prisma        modelo de dados (User, Settings, Printer, Filament, SalesChannel, Quote)
src/lib/pricing.ts          motor de cálculo
src/lib/gcode.ts            leitura de tempo/peso do G-code (Bambu, Orca, Prusa, Cura)
src/lib/quote-input.ts      formulário → entrada do motor (validação com zod)
src/actions/                server actions (auth, cadastros, orçamentos)
src/app/app/                área logada
src/middleware.ts           proteção de rotas
```

Veja o roadmap em [docs/PLANO.md](docs/PLANO.md).
