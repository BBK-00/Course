/* SQL курсының ортақ көрінісі: код бояуы, нәтиже кестесі, қатенің қазақша түсіндірмесі.
   Бетті құрастырғанда (scripts/build-sql.mjs) да, браузерде де қолданылады. */
(function (root) {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = /('(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.)*"|--[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|\b(?:SELECT|FROM|WHERE|GROUP|BY|HAVING|ORDER|LIMIT|OFFSET|AS|ON|JOIN|INNER|LEFT|RIGHT|CROSS|OUTER|AND|OR|NOT|IN|LIKE|BETWEEN|IS|NULL|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|DATABASE|DATABASES|TABLE|TABLES|DROP|ALTER|ADD|COLUMN|COLUMNS|CHANGE|MODIFY|RENAME|TO|PRIMARY|KEY|FOREIGN|REFERENCES|UNIQUE|DEFAULT|CHECK|CONSTRAINT|INDEX|VIEW|DISTINCT|UNION|ALL|ASC|DESC|CASE|WHEN|THEN|ELSE|END|EXISTS|INTERVAL|DESCRIBE|SHOW|USE|TRUE|FALSE|DIV|IF|START|TRANSACTION|COMMIT|ROLLBACK|TRUNCATE|EXPLAIN|CASCADE|RESTRICT|AUTO_INCREMENT|AFTER|FIRST|SEPARATOR|CHARACTER|COLLATE|GRANT|IDENTIFIED|USER|DAY|MONTH|YEAR)\b|\b(?:INT|INTEGER|BIGINT|TINYINT|DECIMAL|VARCHAR|CHAR|TEXT|DATE|DATETIME|TIMESTAMP|TIME|FLOAT|DOUBLE|BOOLEAN|ENUM|UNSIGNED)\b|\b[A-Z_]+(?=\()|\b\d+(?:\.\d+)?\b)/gi;
  const TYPES = /^(INT|INTEGER|BIGINT|TINYINT|DECIMAL|VARCHAR|CHAR|TEXT|DATE|DATETIME|TIMESTAMP|TIME|FLOAT|DOUBLE|BOOLEAN|ENUM|UNSIGNED)$/i;
  const FUNC = /^(COUNT|SUM|AVG|MIN|MAX|CONCAT|CONCAT_WS|GROUP_CONCAT|ROUND|CEIL|FLOOR|ABS|MOD|UPPER|LOWER|CHAR_LENGTH|LENGTH|LEFT|RIGHT|SUBSTRING|REPLACE|TRIM|FORMAT|NOW|CURDATE|YEAR|MONTH|DAY|DATE_FORMAT|DATEDIFF|DATE_ADD|DATE_SUB|TIMESTAMPDIFF|IF|IFNULL|COALESCE|LOCATE|MONTHNAME|DAYNAME|VERSION|DATABASE|LAST_INSERT_ID|GREATEST|LEAST|NULLIF|LPAD|DATE|SQRT|POWER)$/i;
  function highlight(code) {
    let out = '', at = 0;
    for (const m of code.matchAll(KEY)) {
      out += esc(code.slice(at, m.index)); at = m.index + m[0].length;
      const w = m[0], call = code[at] === '(';
      const kind = /^['"]/.test(w) ? 's' : /^(--|#|\/\*)/.test(w) ? 'c' : /^\d/.test(w) ? 'n' : call && FUNC.test(w) ? 'f' : TYPES.test(w) ? 't' : 'k';
      out += `<span class="st-${kind}">${esc(w)}</span>`;
    }
    return out + esc(code.slice(at));
  }
  /* Қате нөмірі → не болғаны және не істеу керегі */
  const HINTS = {
    1005: 'FOREIGN KEY қате құрылған. Сілтеме жасалатын баған PRIMARY KEY болуы және екі бағанның типі бірдей болуы керек.',
    1007: 'Мұндай база бар. Атын өзгерт немесе IF NOT EXISTS қос.',
    1008: 'Мұндай база жоқ, өшіретін ештеңе табылмады.',
    1046: 'База таңдалмаған. Алдымен USE база_аты; деп жаз немесе сол жақтан базаны бас.',
    1048: 'Бұл баған NOT NULL, оған NULL жазуға болмайды.',
    1049: 'Мұндай база жоқ. Атын тексер.',
    1050: 'Мұндай кесте бар. Атын өзгерт немесе ескісін өшір.',
    1051: 'Мұндай кесте жоқ. Атын тексер.',
    1052: 'Бұл баған екі кестеде де бар. Алдына кесте атын жаз: orders.id',
    1054: 'Мұндай баған жоқ. Баған атын тексер. Мәтін болса, тырнақшаға ал.',
    1060: 'Бұл атпен баған бар.',
    1061: 'Бұл атпен индекс бар.',
    1062: 'Бұл мән кестеде бар, ал баған қайталанбауы керек (PRIMARY KEY немесе UNIQUE).',
    1064: 'Жазылу ережесі бұзылған. near сөзінен кейінгі жерді және одан сәл бұрынғысын қара: үтір, жақша, тырнақша, кілт сөз.',
    1066: 'Екі кестенің аты бірдей. Оларға әртүрлі қысқа ат бер.',
    1067: 'DEFAULT мәні бағанның типіне сай емес.',
    1068: 'PRIMARY KEY біреу ғана болады.',
    1072: 'Кілтке көрсетілген баған кестеде жоқ.',
    1075: 'AUTO_INCREMENT бағаны кілт болуы керек. PRIMARY KEY қос.',
    1091: 'Өшірілетін баған не кілт табылмады.',
    1110: 'Бір баған екі рет жазылған.',
    1111: 'COUNT, SUM сияқты функциялар WHERE ішінде жұмыс істемейді. Топқа қойылатын шарт HAVING ішіне жазылады.',
    1136: 'Бағандар саны мен мәндер саны тең емес. Екеуін сана.',
    1146: 'Мұндай кесте жоқ. Кестенің атын және таңдалған базаны тексер.',
    1222: 'UNION екі жағында баған саны бірдей болуы керек.',
    1241: 'Бұл жерде ішкі сұраныс бір ғана баған қайтаруы керек.',
    1242: 'Ішкі сұраныс бірнеше жол қайтарды. = орнына IN жаз.',
    1248: 'FROM ішіндегі ішкі сұранысқа ат беру керек: (...) AS t',
    1305: 'Мұндай функция жоқ. Атын тексер.',
    1451: 'Бұл жолға басқа кестедегі жолдар сілтеме жасап тұр. Алдымен соларды өшір.',
    1452: 'Сілтеме жасалған жол негізгі кестеде жоқ. Алдымен сол жолды қос.',
    1553: 'Бұл индекс FOREIGN KEY-ге керек. Алдымен байланысты өшір.',
    1582: 'Функция жақшасындағы мәндер саны дұрыс емес.',
    1701: 'Бұл кестеге басқа кесте сілтеме жасайды, TRUNCATE орындалмайды.',
    4025: 'CHECK шарты орындалмады, мән рұқсат етілмейді.',
    4161: 'Мұндай тип жоқ. Дұрыс жазылғанын тексер: INT, VARCHAR(50), DATE.'
  };
  const word = sql => sql.replace(/^(\s|--[^\n]*(\n|$)|#[^\n]*(\n|$)|\/\*[\s\S]*?\*\/)+/, '');
  /* Кесте шығармайтын нұсқаудың хабары */
  function message(r) {
    const s = word(r.sql), n = r.affected, name = (s.match(/^(?:CREATE|DROP|USE|ALTER)\s+(?:DATABASE\s+|TABLE\s+|VIEW\s+)?(?:IF\s+(?:NOT\s+)?EXISTS\s+)?`?([\p{L}\p{N}_]+)/iu) || [])[1];
    if (/^CREATE\s+DATABASE/i.test(s)) return r.warnings?.length ? name + ' базасы бұрыннан бар' : name + ' базасы құрылды';
    if (/^USE/i.test(s)) return name + ' базасы таңдалды';
    if (/^CREATE\s+TABLE/i.test(s)) return r.warnings?.length ? name + ' кестесі бұрыннан бар' : name + ' кестесі құрылды';
    if (/^CREATE\s+(OR\s+REPLACE\s+)?VIEW/i.test(s)) return 'Көрініс сақталды';
    if (/^CREATE\s+(UNIQUE\s+)?INDEX/i.test(s)) return 'Индекс құрылды';
    if (/^DROP\s+DATABASE/i.test(s)) return name + ' базасы өшірілді';
    if (/^DROP\s+TABLE/i.test(s)) return r.warnings?.length ? 'Мұндай кесте жоқ, өшіретін ештеңе болмады' : name + ' кестесі өшірілді';
    if (/^ALTER/i.test(s)) return name + ' кестесі өзгертілді';
    if (/^INSERT/i.test(s)) return n + ' жол қосылды';
    if (/^UPDATE/i.test(s)) return n ? n + ' жол өзгерді' : 'Ешбір жол өзгерген жоқ';
    if (/^DELETE/i.test(s)) return n ? n + ' жол өшірілді' : 'Ешбір жол өшкен жоқ';
    if (/^TRUNCATE/i.test(s)) return 'Кесте тазартылды';
    if (/^(START|BEGIN)/i.test(s)) return 'Транзакция басталды';
    if (/^COMMIT/i.test(s)) return 'Өзгерістер сақталды';
    if (/^ROLLBACK/i.test(s)) return 'Өзгерістер кері қайтарылды';
    return 'Орындалды';
  }
  const cell = (v, num) => v === null ? '<td class="null">NULL</td>' : `<td${num ? ' class="num"' : ''}>${esc(v)}</td>`;
  const numeric = rows => (rows[0] || []).map((_, i) => rows.some(r => r[i] !== null) && rows.every(r => r[i] === null || /^-?\d+(\.\d+)?$/.test(r[i]) && String(r[i]).length < 11));
  function table(cols, rows, mark) {
    const num = numeric(rows);
    return `<div class="sq-scroll"><table class="sq-table"><thead><tr>${cols.map((c, i) => `<th${num[i] ? ' class="num"' : ''}>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r, k) => `<tr${mark && mark(k) ? ` class="${mark(k)}"` : ''}>${r.map((v, i) => cell(v, num[i])).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const warnText = w => {
    let m;
    if ((m = /^Data truncated for column '(.+?)'/.exec(w))) return m[1] + ' бағанына сыймаған мән қиылып жазылды';
    if ((m = /^Out of range value for column '(.+?)'/.exec(w))) return m[1] + ' бағанының шегінен асқан мән шеткі мәнге ауыстырылды';
    if ((m = /^Incorrect \w+ value: '(.*?)' for column .*`(.+?)` at/.exec(w))) return m[2] + ' бағанына сан емес «' + m[1] + '» жазылмақ болды, орнына 0 түсті';
    if ((m = /^Field '(.+?)' doesn't have a default value/.exec(w))) return m[1] + ' бағанына мән берілмеді, бос мән жазылды';
    if ((m = /^Column '(.+?)' cannot be null/.exec(w))) return m[1] + ' бағаны NULL бола алмайды, бос мән жазылды';
    return null;
  };
  function result(r) {
    if (r.type === 'error') return `<div class="sq-msg bad"><code>#${r.code} - ${esc(r.message)}</code>${HINTS[r.code] ? `<p>${esc(HINTS[r.code])}</p>` : ''}</div>`;
    const warn = [...new Set((r.warnings || []).map(warnText).filter(Boolean))].map(w => `<div class="sq-msg warn">Ескерту: ${esc(w)}.</div>`).join('');
    if (r.type === 'ok') return `<div class="sq-msg ok">${esc(message(r))}.</div>` + warn;
    return (r.rows.length ? table(r.cols, r.rows) + `<p class="sq-count">${r.rows.length} жол</p>` : `${table(r.cols, [])}<p class="sq-count">Бос нәтиже: шартқа сай жол жоқ</p>`) + warn;
  }
  const results = list => list.map(result).join('') || '<div class="sq-msg">Нұсқау жазылмаған.</div>';
  root.SqlView = { esc, highlight, results, result, table, message, HINTS };
})(typeof globalThis === 'object' ? globalThis : this);
