export const brl = (cents: number) =>
  cents === 0 ? 'Grátis' : (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: cents % 100 ? 2 : 0 });
export const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: cents % 100 ? 2 : 0 });
export const duration = (min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};
/** Recebe AAAA-MM-DD e não passa por fuso horário. */
export const date = (iso: string) => iso.split('-').reverse().join('/');
export const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const lines = (list: string[]) => list.map((x) => x.trim()).filter(Boolean);
