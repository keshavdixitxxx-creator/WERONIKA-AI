import unittest
from weronika_agent.task_service import TaskService
from weronika_agent.tasks import TaskError, PageReading
from weronika_agent.web_adapter import SubmitOutcome, is_public_url

class FakeBrowser:
    def __init__(self): self.calls=[]
    def search(self, q): self.calls.append(('search',q)); return 'https://example.com/search'
    def read_page(self): self.calls.append(('read','')); return PageReading('https://example.com','Example','Visible text')
    def prepare_account_action(self, a, text, context): self.calls.append(('prepare',text)); return 'Text prepared on Example; not submitted.'
    def submit_account_action(self, a, text): self.calls.append(('submit',text)); return SubmitOutcome(True,'Submitted')

class BrowserAgentTests(unittest.TestCase):
    def setUp(self):
        self.browser=FakeBrowser()
        self.service=TaskService(lambda:self.browser)
    def test_plan_does_not_touch_browser_and_start_is_explicit(self):
        task=self.service.prepare({'message':'search and read','steps':[{'action':'search','target':'cats'},{'action':'read_page'}]})
        self.assertEqual(task.stage,'awaiting_start')
        self.assertEqual(self.browser.calls,[])
        with self.assertRaises(TaskError): self.service.begin(task.id,'yes')
        self.assertEqual(self.browser.calls,[])
        done=self.service.begin(task.id,'start')
        self.assertEqual(done.stage,'done')
        self.assertEqual(self.browser.calls,[('search','cats'),('read','')])
        self.assertEqual(done.to_dict()['outcomes'][1]['page']['text'],'Visible text')
        with self.assertRaises(TaskError): self.service.begin(task.id,'start')
        self.assertEqual(len(self.browser.calls),2)
    def test_sensitive_action_requires_approval_before_prepare_and_again_before_submit(self):
        task=self.service.prepare({'message':'comment','steps':[{'action':'comment','target':'Hello'}]})
        task=self.service.begin(task.id,'start')
        self.assertEqual(task.stage,'awaiting_preparation')
        self.assertEqual(self.browser.calls,[])
        task=self.service.approve(task.id,'confirm')
        self.assertEqual(task.stage,'awaiting_approval')
        self.assertEqual(self.browser.calls,[('prepare','Hello')])
        task=self.service.approve(task.id,'confirm')
        self.assertEqual(task.stage,'done')
        self.assertEqual(self.browser.calls,[('prepare','Hello'),('submit','Hello')])
        with self.assertRaises(TaskError): self.service.approve(task.id,'confirm')
    def test_cancel_and_unknown_action_never_run(self):
        task=self.service.prepare({'message':'search','steps':[{'action':'search','target':'x'}]})
        self.service.cancel(task.id)
        with self.assertRaises(TaskError): self.service.begin(task.id,'start')
        self.assertEqual(self.browser.calls,[])
        with self.assertRaises(TaskError): self.service.prepare({'steps':[{'action':'run_shell','target':'anything'}]})
    def test_expired_plan_cannot_start(self):
        now=[1000.0]
        service=TaskService(lambda:self.browser,clock=lambda:now[0])
        task=service.prepare({'steps':[{'action':'search','target':'x'}]})
        now[0]+=901
        with self.assertRaises(TaskError): service.begin(task.id,'start')
        self.assertEqual(self.browser.calls,[])
    def test_local_targets_rejected(self):
        for url in ['http://192.168.1.1','http://10.0.0.2','http://2130706433','http://127.0.0.1','http://printer.local','http://example.com@localhost','file:///etc/passwd']:
            self.assertFalse(is_public_url(url),url)
        self.assertTrue(is_public_url('https://example.com/'))

if __name__=='__main__': unittest.main()
