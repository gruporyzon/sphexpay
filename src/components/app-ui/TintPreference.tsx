import { useState } from "react";
import { applyTint, readTint, type AppTint } from "./appUi";
import { LiquidLight } from "./parts";
import { BrandMark } from "./Wallet";
import { refreshLiquidLight } from "./liquidLight";
import { tapFeedback } from "../../lib/tapFeedback";

const tints: { value: AppTint; label: string }[] = [{ value: "blue", label: "Azul" }, { value: "red", label: "Vermelho" }];
export function TintPreference() {
  const [tint, setTint] = useState(readTint);
  const choose = (value: AppTint) => { tapFeedback(); applyTint(value); setTint(value); refreshLiquidLight(); };
  return <fieldset className="workspace-preference-section"><legend>Cor da carteira</legend><p>Muda a carteira, os botões e os gráficos neste aparelho.</p><div className="ax-tints">{tints.map((item) => <button type="button" key={item.value} data-tint={item.value} aria-pressed={tint === item.value} onClick={() => choose(item.value)}><span>{tint === item.value ? <LiquidLight /> : <i />}<BrandMark size={24} /></span>{item.label}</button>)}</div></fieldset>;
}
