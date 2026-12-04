import { archivePrinter, savePrinter } from "@/actions/resources";
import { EntityForm, type FieldDef } from "@/components/entity-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { money } from "@/lib/format";

export const metadata = { title: "Impressoras" };

const fields: FieldDef[] = [
  { name: "name", label: "Nome", required: true, wide: true },
  { name: "powerWatts", label: "Consumo médio", type: "number", suffix: "W", hint: "Bambu A1 ≈ 95 W · Ender 3 ≈ 120 W · com mesa a 100 °C, mais" },
  { name: "purchasePrice", label: "Valor pago", type: "number", suffix: "R$", hint: "Inclua frete e upgrades" },
  { name: "lifespanHours", label: "Vida útil estimada", type: "number", suffix: "h", hint: "Em quantas horas a máquina deve se pagar (ex.: 5.000)" },
  { name: "maintenancePerHour", label: "Manutenção por hora", type: "number", suffix: "R$/h", hint: "Bicos, correias, PEI, graxa… (≈ R$ 0,20 a 0,50)" },
];

export default async function PrintersPage() {
  const user = await requireUser();
  const printers = await db.printer.findMany({ where: { userId: user.id, archived: false }, orderBy: { createdAt: "asc" } });

  return (
    <>
      <PageHeader title="Impressoras" description="Consumo de energia e desgaste da máquina entram no custo de cada hora impressa." />
      <div className="space-y-3">
        {printers.map((p) => (
          <EntityForm
            key={p.id}
            title={p.name}
            subtitle={`${p.powerWatts} W · ${money(p.purchasePrice / p.lifespanHours + p.maintenancePerHour)}/h de desgaste + manutenção`}
            fields={fields}
            values={p}
            action={savePrinter}
            remove={archivePrinter.bind(null, p.id)}
            removeLabel="Remover impressora"
          />
        ))}
        <EntityForm title="Adicionar impressora" fields={fields} action={savePrinter} values={{ lifespanHours: 5000, maintenancePerHour: 0.3 }} />
      </div>
    </>
  );
}
