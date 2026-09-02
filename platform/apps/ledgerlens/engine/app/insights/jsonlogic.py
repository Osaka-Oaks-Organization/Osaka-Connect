"""Subset of JSONLogic. Data, not code — never eval() or interpolate into SQL.

Operators are the ones the insight rules actually use. Unknown ops fail closed.
"""
from __future__ import annotations

from typing import Any

Json = dict[str, Any] | list[Any] | str | int | float | bool | None

_COMPARE = {">", "<", ">=", "<=", "==", "!="}
_ARITH = {"+", "-", "*"}


class JsonLogicError(ValueError):
    pass


def apply(rule: Json, data: dict[str, Any]) -> Any:
    if isinstance(rule, list):
        return [apply(item, data) for item in rule]
    if not isinstance(rule, dict):
        return rule
    if len(rule) != 1:
        raise JsonLogicError("each JSONLogic node must have exactly one operator")
    op, raw = next(iter(rule.items()))
    if not isinstance(op, str):
        raise JsonLogicError("operator must be a string")
    if op == "var":
        return _var(raw, data)
    args = raw if isinstance(raw, list) else [raw]
    resolved = [apply(arg, data) for arg in args]
    return _op(op, resolved)


def _var(name: Json, data: dict[str, Any]) -> Any:
    if not isinstance(name, str) or not name.isidentifier():
        raise JsonLogicError("var must be an identifier")
    return data.get(name)


def _op(op: str, args: list[Any]) -> Any:
    if op == "and":
        return all(args)
    if op == "or":
        return any(args)
    if op in _COMPARE:
        if len(args) != 2 or any(a is None for a in args):
            return False
        left, right = args
        if op == ">":
            return left > right
        if op == "<":
            return left < right
        if op == ">=":
            return left >= right
        if op == "<=":
            return left <= right
        if op == "==":
            return left == right
        return left != right
    if op in _ARITH:
        if len(args) != 2 or not all(isinstance(a, int) and not isinstance(a, bool) for a in args):
            raise JsonLogicError(f"{op} requires two integers")
        if op == "+":
            return args[0] + args[1]
        if op == "-":
            return args[0] - args[1]
        return args[0] * args[1]
    raise JsonLogicError(f"unsupported JSONLogic operator {op!r}")
