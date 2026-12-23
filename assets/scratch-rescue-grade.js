/* Inspect Scratch 3 block graphs. Student scripts and costumes are data here. */
const RescueRubric = (() => {
  'use strict';
  const FLAG = 'event_whenflagclicked';
  const CLONE = 'control_start_as_clone';
  const LOOPS = new Set(['control_forever', 'control_repeat', 'control_repeat_until', 'control_while']);
  const CONDITIONS = new Set(['control_if', 'control_if_else', 'control_repeat_until', 'control_wait_until']);
  const PRESENT = new Set(['looks_switchbackdropto', 'looks_say', 'looks_sayforsecs']);
  // Scratch GUI's initial blank backdrop asset, independent of editor language.
  const BLANK = 'cd21514d0531fdffb22204e0ec5ed84a';

  function model(target) {
    const blocks = target.blocks || {};
    const get = id => typeof id === 'string' && Object.hasOwn(blocks, id) && blocks[id]?.opcode ? blocks[id] : null;
    const roots = Object.values(blocks).filter(b => b?.topLevel && !b.parent && !b.shadow && b.opcode);
    const input = (block, key) => block?.inputs?.[key]?.[1];
    const ref = (block, key) => get(input(block, key));
    const val = (block, key) => {
      const data = input(block, key);
      if (Array.isArray(data)) return data[1];
      return Object.values(get(data)?.fields || {})[0]?.[0];
    };
    const field = (block, key, index = 0) => block?.fields?.[key]?.[index];
    const number = (block, key) => {
      const value = val(block, key);
      return (typeof value === 'number' || (typeof value === 'string' && value.trim())) ? Number(value) : NaN;
    };
    function walk(starts, children) {
      const pending = [...starts].reverse();
      const visited = new Set();
      while (pending.length) {
        const block = pending.pop();
        if (!block || visited.has(block)) continue;
        visited.add(block);
        const next = get(block.next);
        if (next) pending.push(next);
        if (children) for (const key of Object.keys(block.inputs || {}).reverse()) pending.push(ref(block, key));
      }
      return [...visited];
    }
    const body = (block, key = 'SUBSTACK') => walk([ref(block, key)], true);
    const uses = (block, key, opcode) => {
      const value = input(block, key);
      if (opcode === 'data_variable' && Array.isArray(value) && value[0] === 12) return true;
      return walk([ref(block, key)], true).some(b => b.opcode === opcode);
    };
    const rootsOf = op => roots.filter(b => b.opcode === op);
    const chain = root => walk([get(root?.next)], false);
    const script = root => walk([get(root?.next)], true);
    return { target, roots, rootsOf, chain, script, body, uses, get, ref, val, field, number, input };
  }

  function compare(m, block, opcode, valid, variableId) {
    if (!['operator_lt', 'operator_gt', 'operator_equals'].includes(block?.opcode)) return false;
    return [['OPERAND1', 'OPERAND2', false], ['OPERAND2', 'OPERAND1', true]].some(([expr, value, inverse]) => {
      if (!m.uses(block, expr, opcode)) return false;
      if (variableId !== undefined) {
        const embedded = m.input(block, expr);
        const id = Array.isArray(embedded) ? embedded[2] : m.field(m.ref(block, expr), 'VARIABLE', 1);
        if (id !== variableId) return false;
      }
      const relation = inverse ? ({ operator_lt: 'operator_gt', operator_gt: 'operator_lt' }[block.opcode] || block.opcode) : block.opcode;
      return valid(m.number(block, value), relation);
    });
  }

  const has = (blocks, opcode) => blocks.some(b => b.opcode === opcode);
  const count = (target, key) => Array.isArray(target?.[key]) ? target[key].length : 0;
  const directions = [['left arrow', -1], ['right arrow', 1]];
  const move = (m, b, sign) => b.opcode === 'motion_changexby' && sign * m.number(b, 'DX') > 0;

  function canMove(m, key, sign) {
    const event = m.rootsOf('event_whenkeypressed').some(root => m.field(root, 'KEY_OPTION') === key && m.script(root).some(b => move(m, b, sign)));
    const held = m.rootsOf(FLAG).some(root => m.script(root).some(b => {
      if (b.opcode !== 'control_if' && b.opcode !== 'control_if_else') return false;
      const condition = m.ref(b, 'CONDITION');
      const keys = [condition, m.ref(condition, 'OPERAND1'), m.ref(condition, 'OPERAND2')];
      if (condition?.opcode !== 'sensing_keypressed' && condition?.opcode !== 'operator_and') return false;
      return keys.some(k => k?.opcode === 'sensing_keypressed' && m.val(k, 'KEY_OPTION') === key) && m.body(b).some(x => move(m, x, sign));
    }));
    return event || held;
  }

  function assess(project, assets) {
    if (!Array.isArray(project?.targets) || !project.targets.some(t => t?.isStage === true) || project.targets.length > 40) {
      throw new Error('Бұл файлда Scratch 3 сахнасы табылмады.');
    }
    if (project.targets.some(t => !t || typeof t.name !== 'string' || !t.blocks || typeof t.blocks !== 'object' || Array.isArray(t.blocks))) {
      throw new Error('Жобаның блок деректері жарамсыз.');
    }
    if (project.targets.reduce((sum, t) => sum + Object.keys(t.blocks).length, 0) > 2200) {
      throw new Error('Жоба осы сабақтағы тексеру көлемінен асып тұр.');
    }
    function hasAsset(costume) {
      const filename = costume?.md5ext || (costume?.assetId && costume?.dataFormat ? `${costume.assetId}.${costume.dataFormat}` : '');
      return Boolean(filename && (!assets || assets.has(filename)));
    }
    const models = project.targets.map(target => model({ ...target, costumes:(Array.isArray(target.costumes) ? target.costumes : []).filter(hasAsset) }));
    const stage = models.find(m => m.target.isStage);
    const sprites = models.filter(m => !m.target.isStage);
    const [cargo] = [...sprites].sort((a, b) => priority(b) - priority(a));
    function priority(m) {
      return (m.rootsOf(CLONE).length ? 100 : 0) + (m.rootsOf(FLAG).some(r => has(m.script(r), 'control_create_clone_of')) ? 50 : 0) + Math.min(count(m.target, 'costumes'), 9);
    }
    const truck = sprites.filter(m => m !== cargo).sort((a, b) => steer(b) - steer(a))[0];
    function steer(m) { return directions.filter(([key, sign]) => canMove(m, key, sign)).length; }
    const rows = [];
    const check = (part, title, max, ok, hint) => rows.push({ part, title, max, points: ok ? max : 0, hint });
    check('Дайындық', 'Сахнаға фон қосылған', 4, stage.target.costumes.some(c => c.assetId !== BLANK && c.md5ext !== `${BLANK}.svg`), 'Сахнаға аспан фонын таңда.');
    check('Дайындық', 'Екі спрайт және жәшіктің кемінде екі костюмі бар', 6, truck && count(cargo?.target, 'costumes') >= 2 && count(truck.target, 'costumes') >= 1, 'Көлік пен жәшікті бөлек спрайт қыл. Жәшікке су мен азық-түлік костюмдерін қос.');
    for (const [key, sign] of directions) {
      check('Программалау', sign < 0 ? 'Көлік солға жылжиды' : 'Көлік оңға жылжиды', 5, truck && canMove(truck, key, sign), 'Тиісті бағыт пернесін x координатасын өзгертетін блокпен байланыстыр.');
    }

    const m = cargo || model({});
    const flagScripts = m.rootsOf(FLAG).flatMap(m.script);
    const create = b => b.opcode === 'control_create_clone_of' && ['_myself_', m.target.name].includes(m.val(b, 'CLONE_OPTION'));
    check('Программалау', 'Жәшік жасыл жалаушадан өз клонын жасайды', 5, flagScripts.some(create), 'Жәшіктің жасыл жалауша скриптіне «өзімнің клонымды жаса» блогын қос.');
    check('Программалау', 'Клондар кідіріспен қайталанып жасалады', 5, flagScripts.some(b => LOOPS.has(b.opcode) && m.body(b).some(create) && m.body(b).some(w => w.opcode === 'control_wait' && m.number(w, 'DURATION') > 0)), 'Клон жасау мен күту блоктарын бір циклге орналастыр.');

    const clones = m.rootsOf(CLONE);
    const cloneCode = clones.flatMap(m.script);
    const cloneTop = clones.flatMap(m.chain);
    const high = b => b.opcode === 'motion_gotoxy' && m.number(b, 'Y') >= 120 && m.number(b, 'Y') <= 180;
    const randomStart = cloneTop.some(b => high(b) && m.uses(b, 'X', 'operator_random')) ||
      (cloneTop.some(b => high(b) || (b.opcode === 'motion_sety' && m.number(b, 'Y') >= 120 && m.number(b, 'Y') <= 180)) && cloneTop.some(b => b.opcode === 'motion_setx' && m.uses(b, 'X', 'operator_random')));
    check('Программалау', 'Жәшік жоғарыда кездейсоқ x нүктесінде пайда болады', 5, randomStart && has(cloneTop, 'looks_show'), '«Клон ретінде басталғанда» x-ті кездейсоқ, y-ті 155 деп алып, клонды көрсет.');
    const motionVariable = (block, key) => Array.isArray(m.input(block, key)) ? m.input(block, key)[2] : m.field(m.ref(block, key), 'VARIABLE', 1);
    const negative = (b, key) => {
      if (m.number(b, key) < 0) return true;
      const random = m.ref(b, key);
      return random?.opcode === 'operator_random' && m.number(random, 'FROM') < 0 && m.number(random, 'TO') < 0;
    };
    const localSpeeds = cloneCode.filter(b => b.opcode === 'data_setvariableto' && negative(b, 'VALUE')).map(b => m.field(b, 'VARIABLE', 1));
    const down = b => b.opcode === 'motion_changeyby' && (m.number(b, 'DY') < 0 || localSpeeds.includes(motionVariable(b, 'DY')));
    check('Программалау', 'Клон y координатасын кемітіп төмен түседі', 5, cloneCode.some(b => LOOPS.has(b.opcode) && m.body(b).some(down)), 'Цикл ішіне y-ті теріс санға өзгертетін блокты қос.');

    const deletion = 'control_delete_this_clone';
    const lowerEdge = b => compare(m, m.ref(b, 'CONDITION'), 'motion_yposition', (n, op) => n <= -125 && op === 'operator_lt');
    const bottom = cloneCode.some(b => CONDITIONS.has(b.opcode) && lowerEdge(b) &&
      (has(m.body(b), deletion) || (b.opcode === 'control_repeat_until' && m.chain(b).some(x => x.opcode === deletion))));
    check('Программалау', 'Төменгі шетке жеткен клон жойылады', 5, bottom, 'y < −170 болғанда клонды жой.');

    const hit = cloneCode.filter(b => (b.opcode === 'control_if' || b.opcode === 'control_if_else') && truck &&
      m.ref(b, 'CONDITION')?.opcode === 'sensing_touchingobject' && m.val(m.ref(b, 'CONDITION'), 'TOUCHINGOBJECTMENU') === truck.target.name);
    const hitBlocks = hit.flatMap(b => m.body(b));
    const plus = hitBlocks.filter(b => b.opcode === 'data_changevariableby' && m.number(b, 'VALUE') === 1);
    const resets = models.flatMap(g => g.rootsOf(FLAG).flatMap(g.script).filter(b => b.opcode === 'data_setvariableto' && g.number(b, 'VALUE') === 0).map(b => g.field(b, 'VARIABLE', 1)));
    const scoreIds = plus.map(b => m.field(b, 'VARIABLE', 1)).filter(id => id && resets.includes(id) && Object.hasOwn(stage.target.variables || {}, id));
    check('Программалау', 'Ұпай нөлден басталып, пайдалы жүкке 1 қосылады', 5, scoreIds.length > 0, 'Барлық спрайтқа арналған ұпай айнымалысын жаса. Жалаушада 0, ұсталғанда +1.');
    check('Программалау', 'Ұсталған клон жойылады', 5, has(hitBlocks, deletion), 'Көлікке тию шартының ішіне клонды жою блогын қой.');

    const variety = cloneCode.some(b => b.opcode === 'looks_switchcostumeto' && m.uses(b, 'COSTUME', 'operator_random')) ||
      (has(cloneCode, 'operator_random') && cloneCode.filter(b => b.opcode === 'looks_switchcostumeto').length >= 2);
    check('Жетілдіру', 'Үшінші костюм бар және клондардың костюмдері өзгереді', 4, count(m.target, 'costumes') >= 3 && variety, 'Қызыл костюмді қосып, клонға үш костюмнің бірін таңда.');
    const stageFlag = stage.rootsOf(FLAG).flatMap(stage.script);
    const lives = stageFlag.filter(b => b.opcode === 'data_setvariableto' && stage.number(b, 'VALUE') === 3).map(b => stage.field(b, 'VARIABLE', 1));
    const waves = stageFlag.filter(b => b.opcode === 'data_setvariableto' && stage.number(b, 'VALUE') === 1).map(b => stage.field(b, 'VARIABLE', 1));
    const byCostume = hitBlocks.some(b => ['control_if', 'control_if_else'].includes(b.opcode) && m.uses(b, 'CONDITION', 'looks_costumenumbername') &&
      [m.body(b), m.body(b, 'SUBSTACK2')].some(branch => {
        const changes = branch.filter(x => x.opcode === 'data_changevariableby' && m.number(x, 'VALUE') === -1).map(x => m.field(x, 'VARIABLE', 1));
        return changes.some(id => scoreIds.includes(id)) && changes.some(id => lives.includes(id));
      }));
    check('Жетілдіру', 'Қызыл жүк ұпайды және өмірді кемітеді', 4, byCostume, 'Өмірді 3-тен баста. Қызыл жүк тармағында Ұпай мен Өмірді −1-ге өзгерт.');
    const speeds = localSpeeds.filter(id => Object.hasOwn(m.target.variables || {}, id));
    const cloneSpeed = speeds.some(id => speeds.filter(value => value === id).length >= 2 && cloneCode.some(b => b.opcode === 'motion_changeyby' && motionVariable(b, 'DY') === id));
    check('Жетілдіру', 'Клонның жергілікті түсу қадамы екі толқынға есептеледі', 4, cloneSpeed, '«Тек осы спрайт үшін» Қадам айнымалысын жаса. Толқынға қарай екі теріс аралықтың бірінен мән алып, y-ті сол мәнге өзгерт.');
    const waveChange = stageFlag.some(b => b.opcode === 'control_if' && compare(stage, stage.ref(b, 'CONDITION'), 'sensing_timer', (n, op) => n === 15 && op === 'operator_gt') &&
      stage.body(b).some(x => x.opcode === 'data_setvariableto' && stage.number(x, 'VALUE') === 2 && waves.includes(stage.field(x, 'VARIABLE', 1))));
    const waveWait = flagScripts.some(b => b.opcode === 'control_if_else' && waves.some(id => compare(m, m.ref(b, 'CONDITION'), 'data_variable', (n, op) => n === 2 && op === 'operator_equals', id)) &&
      m.body(b).some(x => x.opcode === 'control_wait' && m.number(x, 'DURATION') === .6) && m.body(b, 'SUBSTACK2').some(x => x.opcode === 'control_wait' && m.number(x, 'DURATION') === 1.1));
    check('Жетілдіру', '15 секундтан кейін клон жасау аралығы қысқарады', 4, waveChange && waveWait, 'Таймер 15-тен асса, Толқын = 2. Клонды 2-толқында 0,6, 1-толқында 1,1 секунд аралықпен жаса.');

    const endScripts = models.flatMap(g => g.rootsOf(FLAG).map(root => ({ g, script: g.script(root), chain: g.chain(root) })));
    const stops = b => b.opcode === 'control_stop' && (b.fields?.STOP_OPTION?.[0] === 'all');
    const timed = endScripts.filter(({ g, script, chain }) => {
      const stopIndex = chain.findIndex(stops);
      if (stopIndex < 0) return false;
      const before = chain.slice(0, stopIndex);
      return has(script, 'sensing_resettimer') && before.some(b => {
        if (!['control_repeat_until', 'control_wait_until'].includes(b.opcode)) return false;
        const cond = g.ref(b, 'CONDITION');
        if (cond?.opcode !== 'operator_or') return false;
        const criteria = [g.ref(cond, 'OPERAND1'), g.ref(cond, 'OPERAND2')];
        return criteria.some(x => compare(g, x, 'sensing_timer', (n, op) => n >= 29.9 && n <= 30.1 && op === 'operator_gt')) &&
          criteria.some(x => lives.some(id => compare(g, x, 'data_variable', (n, op) => n === 1 && op === 'operator_lt', id)));
      });
    });
    check('Жетілдіру', '30 секунд өткенде немесе өмір біткенде ойын тоқтайды', 5, timed.length > 0, 'Тоқтау шартына таймер > 30 немесе Өмір < 1 қой. Нәтижеден кейін барлығын тоқтат.');
    const outcome = timed.some(({ g, chain }) => chain.slice(0, chain.findIndex(stops)).some(b => {
      const cond = g.ref(b, 'CONDITION');
      if (b.opcode !== 'control_if_else' || cond?.opcode !== 'operator_and') return false;
      const criteria = [g.ref(cond, 'OPERAND1'), g.ref(cond, 'OPERAND2')];
      return criteria.some(x => scoreIds.some(id => compare(g, x, 'data_variable', (n, op) => n === 7 && op === 'operator_gt', id))) &&
        criteria.some(x => lives.some(id => compare(g, x, 'data_variable', (n, op) => n === 0 && op === 'operator_gt', id))) &&
        [g.body(b), g.body(b, 'SUBSTACK2')].every(branch => branch.some(x => PRESENT.has(x.opcode)));
    }));
    check('Жетілдіру', 'Ұпай мен өмірге қарай екі нәтиже көрсетіледі', 4, outcome, '«Ұпай > 7 және Өмір > 0» шартын тексер. Екі тармақта бөлек нәтиже көрсет.');
    return { rows, points: rows.reduce((sum, row) => sum + row.points, 0), max: 80 };
  }

  return { assess };
})();

export const assess = RescueRubric.assess;
