// Браузердегі SQL базасын Node ішінде қолдану (package.json type:module болғандықтан тікелей import globalThis-ке жазады)
import '../../assets/sql-engine.js';
import { readFileSync } from 'node:fs';
export const { Database, split, tokenize } = globalThis.SqlEngine;
export const read = name => readFileSync(new URL('../../assets/sql/' + name + '.sql', import.meta.url), 'utf8');
export const setups = { bos: '', dukan: read('dukan'), mektep: read('mektep') };
export const NOW = '2026-12-24 12:00:00';
