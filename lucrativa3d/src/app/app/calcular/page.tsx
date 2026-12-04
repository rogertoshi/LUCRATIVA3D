import { Calculator } from "@/components/calculator";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { loadCatalog } from "@/lib/catalog";
import { db } from "@/lib/db";
import { quoteFormSchema, type QuoteForm } from "@/lib/quote-input";

export const metadata = { title: "Nova precificação" };

export default async function CalcularPage({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const user = await requireUser();
  const { de } = await searchParams;
  const catalog = await loadCatalog(user.id);

  // ?de=<id> duplica um orçamento existente
  let initial: QuoteForm | undefined;
  if (de) {
    const q = await db.quote.findFirst({ where: { id: de, userId: user.id }, select: { inputs: true } });
    const parsed = quoteFormSchema.safeParse((q?.inputs as { form?: unknown } | null)?.form);
    if (parsed.success) {
      const ids = (list: { id: string }[], id: string) => list.some((x) => x.id === id);
      const f = parsed.data;
      initial = {
        ...f,
        title: `${f.title} (cópia)`,
        printerId: ids(catalog.printers, f.printerId) ? f.printerId : catalog.printers[0]?.id ?? "",
        channelId: ids(catalog.channels, f.channelId) ? f.channelId : catalog.channels[0]?.id ?? "",
        materials: f.materials.map((m) => ({
          ...m,
          filamentId: ids(catalog.filaments, m.filamentId) ? m.filamentId : catalog.filaments[0]?.id ?? "",
        })),
      };
    }
  }

  return (
    <>
      <PageHeader title="Nova precificação" description="O preço é recalculado enquanto você digita." />
      <Calculator catalog={catalog} initial={initial} />
    </>
  );
}
