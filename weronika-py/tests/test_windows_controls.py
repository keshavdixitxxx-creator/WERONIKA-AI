import unittest
from unittest.mock import patch
from weronika_agent import windows_controls as controls


class WindowsControlTests(unittest.TestCase):
    def test_unsupported_platform(self):
        with patch.object(controls.os, 'name', 'posix'):
            with self.assertRaisesRegex(controls.WindowsControlError, 'Windows 11'):
                controls.perform({'action':'volume', 'direction':'up'})

    def test_search_is_encoded_not_shell(self):
        with patch.object(controls.os, 'name', 'nt'), patch.object(controls.os, 'startfile', create=True) as start:
            controls.perform({'action':'search', 'query':'a & calc.exe'})
            start.assert_called_once_with('search-ms:query=a%20%26%20calc.exe')

    def test_type_requires_confirmation_and_control_characters_are_rejected(self):
        with patch.object(controls.os, 'name', 'nt'):
            for data in ({'action':'type','text':'hello'}, {'action':'type','text':'hello\nworld','confirmed':True}):
                with self.assertRaises(controls.WindowsControlError):
                    controls.perform(data)

    def test_unknown_and_brightness_injection_rejected(self):
        with self.assertRaises(controls.WindowsControlError):
            controls.perform({'action':'execute'})
        with patch.object(controls.os, 'name', 'nt'):
            with self.assertRaises(controls.WindowsControlError):
                controls.perform({'action':'brightness','direction':'up; calc'})

if __name__ == '__main__': unittest.main()
