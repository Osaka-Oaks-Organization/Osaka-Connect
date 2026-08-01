import importlib.util
from pathlib import Path
import unittest

MODULE_PATH = Path(__file__).parents[1] / "api" / "python-calculate.py"
SPEC = importlib.util.spec_from_file_location("ledgerlens_calculate", MODULE_PATH)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(MODULE)


class FinanceCalculationTests(unittest.TestCase):
    def test_exact_period_conversion(self):
        result = MODULE.calculate({"lines": [{"flow": "income", "amount": "2097.22"}]})
        self.assertEqual(result["periods"]["weekly"]["income"], "483.97")
        self.assertEqual(result["periods"]["monthly"]["income"], "2097.22")
        self.assertEqual(result["periods"]["quarterly"]["income"], "6291.66")
        self.assertEqual(result["periods"]["yearly"]["income"], "25166.64")

    def test_net_subtracts_expenses_and_debt(self):
        result = MODULE.calculate({"lines": [
            {"flow": "income", "amount": "1000.10"},
            {"flow": "expense", "amount": "200.05"},
            {"flow": "debt", "amount": "100.01"},
        ]})
        self.assertEqual(result["periods"]["monthly"]["net"], "700.04")
        self.assertEqual(result["dti"]["pct"], "10.00")


if __name__ == "__main__":
    unittest.main()
