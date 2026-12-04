import { archiveFilament, saveFilament } from "@/actions/resources";
import { EntityForm, type FieldDef } from "@/components/entity-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";

export const metadata = { title: "Filamentos" };

const fields: FieldDef[] = [
  { name: "name", label: "Nome", required: true },
  { name: "material", label: "Material", options: ["PLA", "PLA+", "PLA Silk", "PETG", "ABS", "ASA", "TPU", "Nylon", "PC", "Outro"] },
  { name: "brand", label: "Marca" },
  { name: "color", label: "Cor" },
  { name: "spoolPrice", label: "Preço do carretel", type: "number", suffix: "R$", hint: "Inclua o frete dividido pelos carretéis" },
  { name: "spoolWeightG", label: "Peso do carretel", type: "number", suffix: "g", hint: "Peso líquido do filamento (normalmente 1.000 g)" },
];

export default async function FilamentsPage() {
  const user = await requireUser();
  const filaments = await db.filament.findMany({ where: { userId: user.id, archived: false }, orderBy: { createdAt: "asc" } });

  return (
    <>
      <PageHeader title="Filamentos" description="O custo por grama é calculado a partir do preço e do peso do carretel." />
      <div className="space-y-3">
        {filaments.map((f) => (
          <EntityForm
            key={f.id}
            title={[f.name, f.color].filter(Boolean).join(" · ")}
            subtitle={`${f.material}${f.brand ? ` · ${f.brand}` : ""} · ${money((f.spoolPrice / f.spoolWeightG) * 1000)}/kg`}
            fields={fields}
            values={f}
            action={saveFilament}
            remove={archiveFilament.bind(null, f.id)}
            removeLabel="Remover filamento"
          />
        ))}
        <EntityForm title="Adicionar filamento" fields={fields} action={saveFilament} values={{ spoolWeightG: 1000 }} />
      </div>
    </>
  );
}
