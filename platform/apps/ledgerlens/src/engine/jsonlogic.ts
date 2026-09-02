/**
 * Tiny JSONLogic subset. Same operators as engine/app/insights/jsonlogic.py.
 * Never eval() — predicates are data.
 */
export type JsonLogic =
  | { var: string }
  | { and: JsonLogic[] }
  | { or: JsonLogic[] }
  | { '>': [JsonLogic | number, JsonLogic | number] }
  | { '<': [JsonLogic | number, JsonLogic | number] }
  | { '>=': [JsonLogic | number, JsonLogic | number] }
  | { '<=': [JsonLogic | number, JsonLogic | number] }
  | { '==': [JsonLogic | number, JsonLogic | number] }
  | { '!=': [JsonLogic | number, JsonLogic | number] }
  | { '*': [JsonLogic | number, JsonLogic | number] }
  | { '+': [JsonLogic | number, JsonLogic | number] }
  | { '-': [JsonLogic | number, JsonLogic | number] }
  | number
  | boolean
  | string
  | null;

export class JsonLogicError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JsonLogicError';
  }
}

export function applyJsonLogic(
  rule: JsonLogic,
  data: Record<string, unknown>,
): unknown {
  if (Array.isArray(rule)) {
    return rule.map((item) => applyJsonLogic(item as JsonLogic, data));
  }
  if (rule === null || typeof rule !== 'object') {
    return rule;
  }
  const keys = Object.keys(rule);
  if (keys.length !== 1) {
    throw new JsonLogicError('each JSONLogic node must have exactly one operator');
  }
  const op = keys[0]!;
  const raw = (rule as Record<string, unknown>)[op];
  if (op === 'var') {
    if (typeof raw !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(raw)) {
      throw new JsonLogicError('var must be an identifier');
    }
    return data[raw];
  }
  const args = Array.isArray(raw) ? raw : [raw];
  const resolved = args.map((arg) => applyJsonLogic(arg as JsonLogic, data));
  if (op === 'and') return resolved.every(Boolean);
  if (op === 'or') return resolved.some(Boolean);
  if (op === '>' || op === '<' || op === '>=' || op === '<=' || op === '==' || op === '!=') {
    if (resolved.length !== 2 || resolved.some((a) => a == null)) return false;
    const [left, right] = resolved as [number, number];
    if (op === '>') return left > right;
    if (op === '<') return left < right;
    if (op === '>=') return left >= right;
    if (op === '<=') return left <= right;
    if (op === '==') return left === right;
    return left !== right;
  }
  if (op === '+' || op === '-' || op === '*') {
    if (
      resolved.length !== 2 ||
      !resolved.every((a) => typeof a === 'number' && Number.isInteger(a))
    ) {
      throw new JsonLogicError(`${op} requires two integers`);
    }
    const [a, b] = resolved as [number, number];
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    return a * b;
  }
  throw new JsonLogicError(`unsupported JSONLogic operator '${op}'`);
}
