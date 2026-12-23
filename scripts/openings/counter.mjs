// Static first screens of "searching, paying, following": /shporta, /pagesa, /porosia, /gjurmo-porosine, /kerko, /oferta/…
// (rules: _frame.mjs)
import { words } from './_frame.mjs';

export const css = '';

const MINE = /^(?:shporta|pagesa|porosia|gjurmo-porosine|kerko|oferta)(?:\/|$)/;

export const html = (route, ctx) => (route === 'gjurmo-porosine' ? words(ctx, 533, 540) : MINE.test(route) ? ctx.page() : null);

export const preload = () => [];
