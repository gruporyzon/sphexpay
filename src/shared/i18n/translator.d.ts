export type Lingua='pt-BR'|'en-US'|'es-ES'
export type Dicionario=Record<string,Partial<Record<'en-US'|'es-ES',string>>>
export type Regra=[RegExp,Record<'en-US'|'es-ES',string|((...parts:string[])=>string)>]
export function criaTradutor(dicionario:Dicionario,regras?:Regra[]):{tr:(texto:string,lingua:Lingua)=>string;faltou:Set<string>}
export function ligaTradutor(raiz:Node,tr:(texto:string,lingua:Lingua)=>string,lingua:Lingua):{troca:(lingua:Lingua)=>void;para:()=>void}
