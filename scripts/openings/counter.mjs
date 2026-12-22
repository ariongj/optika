// Static first screens of "searching, paying, following": /shporta, /pagesa, /porosia, /gjurmo-porosine, /kerko, /oferta/…
// (rules: _frame.mjs)
export const css = '';

const MINE = /^(?:shporta|pagesa|porosia|gjurmo-porosine|kerko|oferta)(?:\/|$)/;

export const html = (route, ctx) => (MINE.test(route) ? ctx.page() : null);

export const preload = () => [];
