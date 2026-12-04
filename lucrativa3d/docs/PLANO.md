# Plano do produto

## Público
Hobbistas e pequenos negócios: makers que vendem em marketplaces (Mercado Livre, Shopee), lojas pequenas e feiras.
Só impressão FDM (filamento).

## MVP (feito)
- [x] Cadastro e login (sessão JWT em cookie httpOnly, senha com bcrypt)
- [x] Onboarding com dados de exemplo (impressora, 2 filamentos, 4 canais de venda)
- [x] Cadastro de impressoras, filamentos e canais de venda
- [x] Configurações: energia, hora de trabalho, desperdício, falha, markup, impostos, arredondamento ,90
- [x] Calculadora com cálculo ao vivo e detalhamento do custo
- [x] Importação de G-code (tempo + peso, multicolor)
- [x] Comparativo "mesmo lucro em cada canal"
- [x] Orçamentos: histórico, busca, filtro por status, duplicar, excluir
- [x] Documento para o cliente: imprimir/PDF e envio por WhatsApp
- [x] Limites do plano Grátis (15 orçamentos/mês, 1 impressora)

## Próximos passos (sugestão de prioridade)
1. **Cobrança do plano Pro**: Asaas ou Mercado Pago (Pix + cartão recorrente), webhook atualizando `User.plan`
2. **Deploy**: Vercel + Neon/Supabase (Postgres) ou Railway; domínio; e-mail transacional (Resend)
3. **Recuperar senha** e confirmação de e-mail
4. **Leitura de .3mf** (Bambu Studio / Orca), que guardam tempo e peso no `slice_info.config`
5. **Orçamento com vários itens** (um pedido com várias peças)
6. **Logo da empresa** no orçamento e link público para o cliente aprovar
7. **Controle de estoque de filamento**: dar baixa nos gramas quando o orçamento for aprovado
8. **Relatórios**: faturamento, lucro e peças mais vendidas por mês
9. **Catálogo de produtos**: preço fixo salvo por peça, recalculado quando o filamento encarece

## Decisões técnicas
- Valores monetários em `Float` no MVP, arredondados em 2 casas no motor. Avaliar `Decimal` ou centavos inteiros
  quando entrarem relatórios financeiros.
- Taxas de marketplace são só valores iniciais editáveis: elas mudam por categoria e com o tempo.
