// Runs every step-by-step example in real Python and stores its frames in python-traces.json,
// and the output of every "find the mistake" example in python-outputs.json.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

globalThis.collectTraces = [];
globalThis.collectOutputs = [];
await import('./python-full-lessons.mjs');
await import('./python-strings-lessons.mjs');
const tabs = globalThis.collectTraces;
const codes = [...new Map(globalThis.collectOutputs.map(c => [JSON.stringify(c), c])).values()];
const tracer = `
import io, json, re, sys
def show(v):
    if isinstance(v, str): return json.dumps(v, ensure_ascii=False)
    return repr(v)
def trace(tab):
    lines = [(l if isinstance(l, list) else [l, None]) for l in tab["code"]]
    src = "\\n".join(l[0] for l in lines)
    wanted, frames, its = (tab.get("vars") or "").split(), [], {}
    out, state, ns = io.StringIO(), {"line": None}, {}
    def finish(following):
        n = state["line"]
        if n is None: return
        text, note = (lines[n - 1] + [None])[:2]
        code, env, extra = text.strip(), dict(ns), []
        head = re.match(r"(for|while|if|elif)\\b(.*):", code)
        kind = head and head.group(1)
        ended = kind == "for" and following != n + 1
        if kind == "for":
            its[n] = None if ended else (-1 if its.get(n) is None else its[n]) + 1
            if ended: note = "Мәндер таусылды, бұл цикл аяқталды."
            elif note is None:
                name = code.split()[1].strip(",")
                note = "Кезекті мән: " + name + " = " + show(ns[name]) + "."
        elif kind:
            ok = bool(eval(head.group(2), env))
            extra.append([head.group(2).strip(), str(ok)])
            if note is None: note = ("Шарт ақиқат, ішіне кіреміз." if ok else "Шарт жалған, цикл тоқтайды." if kind == "while" else "Шарт жалған, ішін өткіземіз.")
        elif note is None: note = "Нәтиже экранға шықты." if code.startswith("print") else ""
        env["_it"] = its
        note = eval("f" + repr(note), env)
        frame = {"line": n, "vars": [[v, show(ns[v])] for v in wanted if v in ns] + extra, "out": out.getvalue().rstrip("\\n"), "note": note}
        inside = not ended and (text.startswith(" ") or kind == "for")
        if tab.get("list") in ns:
            at = []
            for expr in tab.get("at", "").split(";"):
                try: value = eval(expr, env) if inside and expr else None
                except Exception: value = None
                if isinstance(value, int) and 0 <= value < len(ns[tab["list"]]): at.append(value)
            frame["cells"] = [show(x) for x in ns[tab["list"]]]; frame["at"] = at
        if tab.get("grid") in ns:
            try: at = list(eval(tab["at"], env)) if inside else []
            except Exception: at = []
            frame["grid"] = [[show(x) for x in row] for row in ns[tab["grid"]]]; frame["at"] = at if at[:1] != [None] else []
        if tab.get("plane"):
            try: at = list(eval(tab["at"], env)) if inside else []
            except Exception: at = []
            frame["grid"] = [["" for _ in range(tab["plane"][1])] for _ in range(tab["plane"][0])]; frame["at"] = at if None not in at else []
        # outer loop just moved to the next row: the column still holds its old value, so mark the row only
        if kind == "for" and len(frame.get("at", [])) == 2 and "grid" in frame and code.split()[1] == tab["at"].split(",")[0].strip(): frame["at"] = [frame["at"][0], None]
        # cells changed since the previous step
        for key in ("cells", "grid"):
            before = frames[-1].get(key) if frames else None
            if before and key in frame and len(before) == len(frame[key]):
                frame["new"] = [i for i, (x, y) in enumerate(zip(before, frame[key])) if x != y] if key == "cells" else [[r, c] for r, row in enumerate(frame[key]) for c, x in enumerate(row) if before[r][c] != x]
        frames.append(frame)
    def hook(frame, event, arg):
        if frame.f_code.co_filename != "lesson" or frame.f_code.co_name != "<module>": return None
        if event == "line": finish(frame.f_lineno); state["line"] = frame.f_lineno
        elif event == "return": finish(None); state["line"] = None
        return hook
    old = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(tab.get("input") or "")
    try:
        code = compile(src, "lesson", "exec")
        sys.settrace(hook)
        try: exec(code, ns)
        finally: sys.settrace(None)
    finally: sys.stdout, sys.stdin = old
    assert len(frames) <= 60, (len(frames), src)
    return frames
def output(code, given):
    out, old = io.StringIO(), (sys.stdout, sys.stdin)
    sys.stdout, sys.stdin = out, io.StringIO(given)
    try: exec(compile(code, "lesson", "exec"), {})
    except Exception as problem: out.write(type(problem).__name__ + ": " + (problem.msg if isinstance(problem, SyntaxError) else str(problem)))
    finally: sys.stdout, sys.stdin = old
    # the address of an object is different on every run
    return re.sub(r"0x[0-9a-fA-F]+", "0x...", out.getvalue()).rstrip("\\n")
data = json.load(sys.stdin)
print(json.dumps({"traces": [trace(t) for t in data["tabs"]], "outputs": [output(*c) for c in data["codes"]]}, ensure_ascii=False))`;
const windows = process.platform === 'win32';
const result = spawnSync(windows ? 'py' : 'python3', [...(windows ? ['-3'] : []), '-c', tracer], {
  input: JSON.stringify({ tabs, codes }), encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, PYTHONUTF8: '1' },
});
if (result.status !== 0) throw new Error(result.stderr || String(result.error));
const { traces: frames, outputs } = JSON.parse(result.stdout);
writeFileSync(new URL('./python-traces.json', import.meta.url), '{\n' + tabs.map((tab, i) => JSON.stringify(JSON.stringify(tab)) + ':' + JSON.stringify(frames[i])).join(',\n') + '\n}\n');
writeFileSync(new URL('./python-outputs.json', import.meta.url), '{\n' + codes.map((c, i) => JSON.stringify(JSON.stringify(c)) + ':' + JSON.stringify(outputs[i])).join(',\n') + '\n}\n');
console.log('Python traces: ' + tabs.length + ' examples, ' + frames.flat().length + ' steps, ' + codes.length + ' outputs.');
