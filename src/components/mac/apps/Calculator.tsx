"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

type Op = "+" | "−" | "×" | "÷";
type Calc = { shown: string; left: number | null; op: Op | null; fresh: boolean; again: [Op, number] | null; done: string };
/** `done` is the finished sum, shown small above the result. */
const START: Calc = { shown: "0", left: null, op: null, fresh: true, again: null, done: "" };

const apply = (a: number, op: Op, b: number) => (op === "+" ? a + b : op === "−" ? a - b : op === "×" ? a * b : a / b);
/** Hides binary rounding, such as 0.1 + 0.2. */
const tidy = (n: number) => (Number.isFinite(n) ? String(Number(n.toPrecision(12))) : "Error");

const pretty = (s: string) => {
  if (s === "Error" || s.includes("e")) return s;
  const [whole, part] = s.split(".");
  return whole.replace(/\B(?=(\d{3})+$)/g, ",") + (part === undefined ? "" : `.${part}`);
};

const sum = (a: number, op: Op, b: number) => `${pretty(tidy(a))} ${op} ${pretty(tidy(b))} =`;

export function press(s: Calc, k: string): Calc {
  if (k === "C") return START;
  if (s.shown === "Error") return /\d/.test(k) ? { ...START, shown: k, fresh: false } : START;
  const n = Number(s.shown);
  if (/^\d$/.test(k)) {
    if (s.fresh) return { ...s, shown: k, fresh: false, done: "" };
    return s.shown.replace(/\D/g, "").length >= 12 ? s : { ...s, shown: s.shown === "0" ? k : s.shown === "-0" ? `-${k}` : s.shown + k };
  }
  if (k === ".") return s.fresh ? { ...s, shown: "0.", fresh: false, done: "" } : s.shown.includes(".") ? s : { ...s, shown: `${s.shown}.` };
  if (k === "⌫") return s.fresh ? s : { ...s, shown: s.shown.length > (s.shown[0] === "-" ? 2 : 1) ? s.shown.slice(0, -1) : "0" };
  // straight after a sign, ± starts a negative second number
  if (k === "±" && s.fresh && s.op) return { ...s, shown: "-0", fresh: false };
  if (k === "±") return n === 0 ? s : { ...s, shown: s.shown[0] === "-" ? s.shown.slice(1) : `-${s.shown}` };
  if (k === "%") return { ...s, shown: tidy(s.left !== null && (s.op === "+" || s.op === "−") ? (s.left * n) / 100 : n / 100), fresh: true };
  if (k === "=") {
    if (s.op && s.left !== null) return { shown: tidy(apply(s.left, s.op, n)), left: null, op: null, fresh: true, again: [s.op, n], done: sum(s.left, s.op, n) };
    return s.again ? { ...s, shown: tidy(apply(n, ...s.again)), fresh: true, done: sum(n, ...s.again) } : { ...s, fresh: true };
  }
  const op = k as Op;
  // two signs in a row: the second one replaces the first
  if (s.op && s.left !== null && !s.fresh) {
    const shown = tidy(apply(s.left, s.op, n));
    return shown === "Error" ? { ...START, shown } : { ...START, shown, left: Number(shown), op };
  }
  return { ...s, left: n, op, fresh: true, again: null, done: "" };
}

const KEYS = ["C", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "⌫", "="];
const NAMES: Record<string, string> = { C: "Clear", "±": "Change sign", "%": "Percent", "÷": "Divide", "×": "Multiply", "−": "Subtract", "+": "Add", ".": "Decimal point", "⌫": "Delete last digit", "=": "Equals" };
const TYPED: Record<string, string> = { "/": "÷", "*": "×", "-": "−", "+": "+", Enter: "=", "=": "=", ".": ".", ",": ".", Backspace: "⌫", "%": "%", c: "C", C: "C", Delete: "C" };

export default function Calculator() {
  const [calc, setCalc] = useState(START);
  const root = useRef<HTMLDivElement>(null);
  const hit = (k: string) => setCalc((s) => press(s, k));
  const takeKeys = () => root.current?.focus({ preventScroll: true });
  // A key pressed with the mouse must not keep the focus: Enter would press it again instead of giving the result.
  const onMouse = (e: MouseEvent) => {
    e.preventDefault();
    takeKeys();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // someone moving through the keys with Tab presses the one they are on
    if (e.key === "Enter" && e.target instanceof HTMLButtonElement) return;
    // the number pad works with Num Lock off too
    const pad = /^Numpad(\d|Decimal)$/.exec(e.code)?.[1];
    const k = pad ? (pad === "Decimal" ? "." : pad) : /^\d$/.test(e.key) ? e.key : TYPED[e.key];
    if (!k) return;
    e.preventDefault();
    takeKeys(); // typing leaves such a key, so Enter gives the result again
    hit(k);
  };
  const text = pretty(calc.shown);
  return (
    <div ref={root} className="mac-calc" onKeyDown={onKey} onMouseDown={onMouse} tabIndex={0} data-autofocus role="group" aria-label="Calculator, you can also type the digits on your keyboard">
      <small>{calc.op && calc.left !== null ? `${pretty(tidy(calc.left))} ${calc.op}` : calc.done}</small>
      <output aria-live="polite" style={{ fontSize: text.length > 10 ? Math.max(15, 330 / text.length) : undefined }}>{text}</output>
      <div>
        {KEYS.map((k) => (
          <button key={k} type="button" aria-label={NAMES[k]} aria-pressed={"÷×−+".includes(k) ? calc.op === k : undefined} className={"÷×−+=".includes(k) ? "is-op" : "C±%".includes(k) ? "is-top" : ""} onClick={() => hit(k)}>
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
