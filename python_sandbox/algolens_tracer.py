import json
import sys

MAX_STEPS = 3000

class _AlgoLensTracer:
    def __init__(self):
        self.step_count = 0
        self.comparisons = 0
        self.swaps = 0
        self.vars = {}
        self.manual_used = False
        self.prev_arrays = {}
        self.call_stack = []

    def watch(self, name, val):
        self.vars[str(name)] = str(val)

    def _emit_raw(self, line, arr, ptrs, msg, tag, warning, vars_override=None, stack_override=None):
        if self.step_count >= MAX_STEPS:
            print(json.dumps({"type": "truncated", "totalSteps": self.step_count}), flush=True)
            sys.exit(0)
        if tag == "compare":
            self.comparisons += 1
        elif tag == "swap":
            self.swaps += 1

        var_items = vars_override if vars_override is not None else [
            {"name": k, "value": v} for k, v in self.vars.items()
        ]
        payload = {
            "type": "step",
            "stepId": self.step_count,
            "line": int(line),
            "tag": str(tag),
            "explanation": str(msg),
            "warning": str(warning),
            "comparisons": self.comparisons,
            "swaps": self.swaps,
            "array": list(arr) if arr is not None else [],
            "pointers": [{"name": str(k), "index": int(v)} for k, v in (ptrs or {}).items()],
            "vars": var_items,
            "callStack": stack_override or [],
        }
        self.step_count += 1
        print(json.dumps(payload, ensure_ascii=False), flush=True)

    def step(self, line, arr, ptrs=None, msg="", tag="step", warning=""):
        self.manual_used = True
        self._emit_raw(line, arr, ptrs, msg, tag, warning)

    def auto_trace(self, frame, event, arg):
        if self.manual_used:
            return None
        if frame.f_code.co_filename != "<sandbox>":
            return None

        fn_name = frame.f_code.co_name
        if event == "call" and fn_name != "<module>":
            self.call_stack.append({"fnName": fn_name, "line": frame.f_lineno})
            return self.auto_trace
        if event == "return" and fn_name != "<module>":
            if self.call_stack:
                self.call_stack.pop()
            return self.auto_trace
        if event != "line":
            return self.auto_trace

        scalar_vars = []
        primary_arr = None
        primary_name = None
        pointers = {}
        int_locals = {}

        for k, v in frame.f_locals.items():
            if k.startswith("_") or k == "al":
                continue
            if isinstance(v, (int, float, bool, str)):
                scalar_vars.append({"name": k, "value": str(v)})
                if isinstance(v, int) and not isinstance(v, bool):
                    int_locals[k] = v
            elif isinstance(v, list) and primary_arr is None and all(isinstance(x, (int, float, str)) for x in v):
                primary_arr = list(v)
                primary_name = k

        tag = "step"
        msg = f"自动追踪第 {frame.f_lineno} 行"
        if primary_arr is not None:
            for pk, pv in int_locals.items():
                if 0 <= pv < len(primary_arr) and len(pk) <= 6:
                    pointers[pk] = pv
            prev_arr = self.prev_arrays.get(primary_name)
            if prev_arr is not None and prev_arr != primary_arr:
                tag = "swap"
                self.swaps += 1
                msg = f"第 {frame.f_lineno} 行：{primary_name} 状态更新为 {primary_arr}"
            else:
                self.comparisons += 1
            self.prev_arrays[primary_name] = list(primary_arr)

        stack_payload = [
            {"id": f"py_{idx}", "fnName": fr["fnName"], "args": "", "status": "running" if idx == len(self.call_stack) - 1 else "waiting"}
            for idx, fr in enumerate(self.call_stack)
        ]
        self._emit_raw(frame.f_lineno, primary_arr or [], pointers, msg, tag, "", scalar_vars, stack_payload)
        return self.auto_trace

al = _AlgoLensTracer()

def main():
    user_code_path = sys.argv[1]
    with open(user_code_path, "r", encoding="utf-8") as f:
        code = f.read()

    safe_builtins = {
        "range": range,
        "len": len,
        "min": min,
        "max": max,
        "abs": abs,
        "sum": sum,
        "int": int,
        "float": float,
        "str": str,
        "bool": bool,
        "list": list,
        "dict": dict,
        "set": set,
        "tuple": tuple,
        "enumerate": enumerate,
        "zip": zip,
        "sorted": sorted,
        "reversed": reversed,
        "print": lambda *a, **kw: None,
    }
    env = {"__builtins__": safe_builtins, "al": al}
    try:
        compiled = compile(code, "<sandbox>", "exec")
        if "al.step" not in code:
            sys.settrace(al.auto_trace)
        exec(compiled, env, env)
        sys.settrace(None)
    except SystemExit:
        sys.settrace(None)
    except Exception as exc:
        sys.settrace(None)
        print(json.dumps({"type": "error", "error": f"Python 运行时异常: {exc}"}, ensure_ascii=False), flush=True)

if __name__ == "__main__":
    main()
