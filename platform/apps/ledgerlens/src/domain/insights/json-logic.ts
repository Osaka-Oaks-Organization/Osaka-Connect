/**
 * Tiny JSONLogic subset (MIT-shaped data, no eval, no SQL interpolation).
 * Operators: var, and, or, >, <, >=, <=, ==, !=, *, +, -.
 * Division is intentionally omitted so rule rows cannot introduce floats.
 */

export type JsonLogic =
  | number
  | string
  | boolean
  | null
  | { [operator: string]: JsonLogic | JsonLogic[] };

export class JsonLogicError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JsonLogicError';
  }
}

export function applyJsonLogic(
  rule: JsonLogic,
  data: Record<string, number | string | boolean | null>,
): number | string | boolean | null {
  if (rule === null || typeof rule === 'number' || typeof rule === 'string' || typeof rule === 'boolean') {
    return rule;
  }

  const entries = Object.entries(rule);
  if (entries.length !== 1) {
    throw new JsonLogicError('each JSONLogic node must have exactly one operator');
  }
  const [op, raw] = entries[0]!;
  const args = Array.isArray(raw) ? raw : [raw];

  switch (op) {
    case 'var': {
      const key = applyJsonLogic(args[0] ?? '', data);
      if (typeof key !== 'string') {
        throw new JsonLogicError('var requires a string path');
      }
      if (!(key in data)) {
        throw new JsonLogicError(`missing fact "${key}"`);
      }
      return data[key] ?? null;
    }
    case 'and':
      return args.every((a) => truthy(applyJsonLogic(a, data)));
    case 'or':
      return args.some((a) => truthy(applyJsonLogic(a, data)));
    case '>':
    case '<':
    case '>=':
    case '<=':
    case '==':
    case '!=':
      return compare(op, args, data);
    case '*':
    case '+':
    case '-':
      return arithmetic(op, args, data);
    default:
      throw new JsonLogicError(`unsupported operator "${op}"`);
  }
}

function compare(
  op: '>' | '<' | '>=' | '<=' | '==' | '!=',
  args: JsonLogic[],
  data: Record<string, number | string | boolean | null>,
): boolean {
  const left = applyJsonLogic(args[0] ?? null, data);
  const right = applyJsonLogic(args[1] ?? null, data);
  if (typeof left !== 'number' || typeof right !== 'number') {
    if (op === '==') return left === right;
    if (op === '!=') return left !== right;
    throw new JsonLogicError(`${op} requires numeric operands`);
  }
  switch (op) {
    case '>':
      return left > right;
    case '<':
      return left < right;
    case '>=':
      return left >= right;
    case '<=':
      return left <= right;
    case '==':
      return left === right;
    case '!=':
      return left !== right;
  }
}

function arithmetic(
  op: '*' | '+' | '-',
  args: JsonLogic[],
  data: Record<string, number | string | boolean | null>,
): number {
  const nums = args.map((a) => {
    const v = applyJsonLogic(a, data);
    if (typeof v !== 'number' || !Number.isInteger(v)) {
      throw new JsonLogicError(`${op} requires integer operands`);
    }
    return v;
  });
  if (nums.length === 0) {
    throw new JsonLogicError(`${op} needs operands`);
  }
  if (op === '*') return nums.reduce((s, n) => s * n, 1);
  if (op === '+') return nums.reduce((s, n) => s + n, 0);
  return nums.slice(1).reduce((s, n) => s - n, nums[0]!);
}

function truthy(v: number | string | boolean | null): boolean {
  return Boolean(v);
}
