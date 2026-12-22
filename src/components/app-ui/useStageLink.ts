// Entrega à apresentação os produtos cadastrados e a cotação do dia; assim as vendas usam o que a pessoa vende de verdade.
import { useEffect } from "react";
import { supabase } from "../../lib/supabase";
import { dashboardService } from "../../services/dashboardService";
import type { Cadastrado, Moeda } from "../../shared/stage/timeline";
import { useStage } from "./presentationStore";

export function useStageLink(userId: string | undefined) {
  useEffect(() => {
    if (!userId || !supabase) return;
    let active = true;
    const client = supabase;
    const load = async () => {
      const [products, rates] = await Promise.allSettled([
        client.from("products").select("id,name,price_cents,currency,active,archived_at,deleted_at").eq("seller_id", userId).order("updated_at", { ascending: false }).limit(30),
        dashboardService.loadRates(),
      ]);
      if (!active) return;
      const list = products.status === "fulfilled" && !products.value.error ? (products.value.data ?? []) : [];
      const brl: Partial<Record<Moeda, number>> = {};
      if (rates.status === "fulfilled") for (const item of rates.value) if (item.quoteCurrency === "BRL" && item.rate > 1 && item.rate < 50) brl[item.baseCurrency] = item.rate;
      useStage.getState().setSource((list as Record<string, unknown>[]).filter((row) => row.active !== false && !row.archived_at && !row.deleted_at).map((row): Cadastrado => ({ id: String(row.id), name: String(row.name), cents: Number(row.price_cents) || 0, currency: String(row.currency || "BRL") })).filter((row) => row.cents > 0), brl);
    };
    void load();
    // Produto novo cadastrado em outra aba ou no celular entra na próxima apresentação.
    const back = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", back);
    addEventListener("sphexpay-products", back);
    return () => { active = false; document.removeEventListener("visibilitychange", back); removeEventListener("sphexpay-products", back); };
  }, [userId]);
}
