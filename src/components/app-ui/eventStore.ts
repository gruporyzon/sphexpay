// Avisos dentro do painel: uma ilha que abre no topo ou uma notificação no canto.
import { create } from "zustand";
import type { AlertKind } from "./presentationEngine";

export type PanelEvent = { id: number; kind: AlertKind; place: "island" | "toast"; title: string; detail: string; cents?: number; currency?: string };
let serial = 0;
export const useEvents = create<{ island: PanelEvent | null; toast: PanelEvent | null }>()(() => ({ island: null, toast: null }));
export const showEvent = (event: Omit<PanelEvent, "id">) => useEvents.setState({ [event.place]: { ...event, id: ++serial } });
export const closeEvent = (id: number) => useEvents.setState((state) => ({ island: state.island?.id === id ? null : state.island, toast: state.toast?.id === id ? null : state.toast }));
