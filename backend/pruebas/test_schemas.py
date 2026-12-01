"""Regression tests for incomplete model extractions; no AWS dependencies."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "lambda"))
import schemas


class MergeTests(unittest.TestCase):
    def setUp(self):
        self.profile = schemas.perfil_vacio()
        self.profile["riasec"]["A"] = {"puntaje": 4, "evidencia": ["dibujar"]}

    def test_missing_extraction_preserves_profile(self):
        for extraction in (None, [], "invalid", {}):
            with self.subTest(extraction=extraction):
                self.assertEqual(schemas.fusionar_perfil(self.profile, extraction), self.profile)

    def test_partial_extraction_preserves_other_interests(self):
        merged = schemas.fusionar_perfil(self.profile, {"riasec": {"I": {"puntaje": 3}}})
        self.assertEqual(merged["riasec"]["A"], self.profile["riasec"]["A"])
        self.assertEqual(merged["riasec"]["I"]["puntaje"], 3)

    def test_explicit_zero_is_a_valid_correction(self):
        merged = schemas.fusionar_perfil(self.profile, {"riasec": {"A": {"puntaje": 0}}})
        self.assertEqual(merged["riasec"]["A"]["puntaje"], 0)

    def test_invalid_score_does_not_erase_previous_score(self):
        for score in (None, "invalid", True):
            merged = schemas.fusionar_perfil(self.profile, {"riasec": {"A": {"puntaje": score}}})
            self.assertEqual(merged["riasec"]["A"]["puntaje"], 4)


if __name__ == "__main__":
    unittest.main()
