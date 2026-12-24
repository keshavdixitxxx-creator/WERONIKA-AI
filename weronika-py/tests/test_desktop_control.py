import unittest

from weronika_agent.desktop_control import DesktopError, DesktopSession


class FakeDesktop:
    def __init__(self):
        self.calls = []
    def capture(self):
        return b"screen", 100, 80
    def click(self, x, y):
        self.calls.append(("click", x, y))
    def type_text(self, text):
        self.calls.append(("type", text))
    def press(self, key):
        self.calls.append(("press", key))


class DesktopTests(unittest.TestCase):
    def setUp(self):
        self.now = 0
        self.adapter = FakeDesktop()
        self.session = DesktopSession(self.adapter, clock=lambda: self.now)

    def test_explicit_single_use_approval(self):
        obs = self.session.observe()
        proposal = self.session.propose(obs['observation_id'], {'type': 'click', 'x': 99, 'y': 79})
        self.assertEqual(self.adapter.calls, [])
        self.session.approve(proposal['approval_id'])
        self.assertEqual(self.adapter.calls, [('click', 99, 79)])
        with self.assertRaises(DesktopError):
            self.session.approve(proposal['approval_id'])

    def test_expired_stop_and_new_capture_revoke(self):
        obs = self.session.observe()
        p = self.session.propose(obs['observation_id'], {'type': 'press', 'key': 'enter'})
        self.now = 30
        with self.assertRaises(DesktopError): self.session.approve(p['approval_id'])
        obs = self.session.observe()
        p = self.session.propose(obs['observation_id'], {'type': 'type', 'text': 'hello'})
        self.session.observe()
        with self.assertRaises(DesktopError): self.session.approve(p['approval_id'])
        self.session.stop()
        with self.assertRaises(DesktopError): self.session.observe()
        self.assertEqual(self.adapter.calls, [])

    def test_invalid_actions_consume_observation(self):
        for action in ({'type': 'click', 'x': True, 'y': 1}, {'type': 'click', 'x': 100, 'y': 1}, {'type': 'press', 'key': 'win'}, {'type': 'type', 'text': 'a\nb'}, {'type': 'shell', 'command': 'x'}):
            obs = self.session.observe()
            with self.assertRaises(DesktopError): self.session.propose(obs['observation_id'], action)
            with self.assertRaises(DesktopError): self.session.propose(obs['observation_id'], {'type': 'press', 'key': 'enter'})

    def test_wrong_approval_cannot_be_retried(self):
        obs = self.session.observe()
        p = self.session.propose(obs['observation_id'], {'type': 'press', 'key': 'tab'})
        with self.assertRaises(DesktopError): self.session.approve('wrong')
        with self.assertRaises(DesktopError): self.session.approve(p['approval_id'])


if __name__ == '__main__':
    unittest.main()
