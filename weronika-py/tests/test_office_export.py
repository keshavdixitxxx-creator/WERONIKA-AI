import io
import unittest
from zipfile import ZipFile
from xml.etree import ElementTree
from weronika_agent.office_export import make_office

class OfficeExportTests(unittest.TestCase):
    def test_confirmation_and_bounds(self):
        with self.assertRaises(ValueError):
            make_office({'kind':'document','title':'test','paragraphs':['hello']})
        with self.assertRaises(ValueError):
            make_office({'kind':'spreadsheet','title':'test','rows':[['x'] * 27], 'confirmed':True})
    def test_document_xml_safe(self):
        payload, mime = make_office({'kind':'document','title':'Me & you','paragraphs':['<Hello>'], 'confirmed':True})
        self.assertIn('wordprocessingml', mime)
        with ZipFile(io.BytesIO(payload)) as archive:
            for name in archive.namelist():
                ElementTree.fromstring(archive.read(name))
            self.assertIn(b'&lt;Hello&gt;', archive.read('word/document.xml'))
    def test_spreadsheet_values_cannot_be_formulas(self):
        payload, mime = make_office({'kind':'spreadsheet','title':'test','rows':[['=1+1','42','<x>']], 'confirmed':True})
        self.assertIn('spreadsheetml', mime)
        with ZipFile(io.BytesIO(payload)) as archive:
            for name in archive.namelist(): ElementTree.fromstring(archive.read(name))
            sheet = archive.read('xl/worksheets/sheet1.xml')
            self.assertIn(b't="inlineStr"', sheet)
            self.assertNotIn(b'<f>', sheet)
            self.assertIn(b'=1+1', sheet)

if __name__ == '__main__': unittest.main()
