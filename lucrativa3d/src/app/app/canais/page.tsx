import { deleteChannel, saveChannel } from "@/actions/resources";
import { EntityForm, type FieldDef } from "@/components/entity-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { decimal, money } from "@/lib/format";

export const metadata = { title: "Canais de venda" };

const fields: FieldDef[] = [
  { name: "name", label: "Nome", required: true, wide: true },
  { name: "feePct", label: "Comissão / taxa", type: "number", suffix: "%", hint: "Percentual cobrado sobre o preço de venda" },
  { name: "fixedFee", label: "Taxa fixa por venda", type: "number", suffix: "R$", hint: "Ex.: tarifa fixa do Mercado Livre em itens baratos" },
];

export default async function ChannelsPage() {
  const user = await requireUser();
  const channels = await db.salesChannel.findMany({ where: { userId: user.id }, orderBy: { sortOrder: "asc" } });

  return (
    <>
      <PageHeader
        title="Canais de venda"
        description="As taxas de cada canal entram no preço para que o seu lucro seja o mesmo em todos."
      />
      <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Os valores do Mercado Livre e da Shopee são só exemplos: as taxas mudam por categoria, tipo de anúncio e com o tempo.
        Confira na sua conta e ajuste aqui.
      </p>
      <div className="space-y-3">
        {channels.map((c) => (
          <EntityForm
            key={c.id}
            title={c.name}
            subtitle={`${decimal(c.feePct)}%${c.fixedFee ? ` + ${money(c.fixedFee)} por venda` : ""}`}
            fields={fields}
            values={c}
            action={saveChannel}
            remove={deleteChannel.bind(null, c.id)}
            removeLabel="Excluir canal"
          />
        ))}
        <EntityForm title="Adicionar canal" fields={fields} action={saveChannel} values={{ feePct: 0, fixedFee: 0 }} />
      </div>
    </>
  );
}
