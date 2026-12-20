"""Generate small, formula-free Office files from a reviewed draft, entirely in memory."""
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape


def _text(value, limit):
    if not isinstance(value, str) or len(value) > limit:
        raise ValueError('Invalid or oversized draft text.')
    if any((ord(c) < 32 and c not in '\t\n\r') or 0xD800 <= ord(c) <= 0xDFFF or ord(c) in (0xFFFE, 0xFFFF) for c in value):
        raise ValueError('Draft contains unsupported control characters.')
    return escape(value)


def make_office(data):
    if data.get('confirmed') is not True:
        raise ValueError('Review and confirm the draft before downloading.')
    kind = data.get('kind')
    title = _text(data.get('title'), 120)
    if not title.strip():
        raise ValueError('A title is required.')
    output = BytesIO()
    with ZipFile(output, 'w', ZIP_DEFLATED) as z:
        if kind == 'document':
            paragraphs = data.get('paragraphs')
            if not isinstance(paragraphs, list) or not 1 <= len(paragraphs) <= 100:
                raise ValueError('A document needs 1 to 100 paragraphs.')
            values = [_text(p, 3000) for p in paragraphs]
            if sum(len(p) for p in values) > 30000:
                raise ValueError('This document is too large.')
            doc = ''.join('<w:p><w:r><w:t xml:space="preserve">' + p + '</w:t></w:r></w:p>' for p in [title] + values)
            z.writestr('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
            z.writestr('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
            z.writestr('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + doc + '<w:sectPr/></w:body></w:document>')
            mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        elif kind == 'spreadsheet':
            rows = data.get('rows')
            if not isinstance(rows, list) or not 1 <= len(rows) <= 100:
                raise ValueError('A spreadsheet needs 1 to 100 rows.')
            result = []
            total = 0
            for n, row in enumerate(rows, 1):
                if not isinstance(row, list) or not 1 <= len(row) <= 26:
                    raise ValueError('Each row needs 1 to 26 cells.')
                cells = []
                for i, value in enumerate(row):
                    val = _text(value, 1000)
                    total += len(val)
                    # Inline strings remain text even when they begin with =, +, - or @.
                    cells.append(f'<c r="{chr(65+i)}{n}" t="inlineStr"><is><t xml:space="preserve">{val}</t></is></c>')
                result.append(f'<row r="{n}">{"".join(cells)}</row>')
            if total > 30000:
                raise ValueError('This spreadsheet is too large.')
            z.writestr('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')
            z.writestr('_rels/.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
            z.writestr('xl/workbook.xml', '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>')
            z.writestr('xl/_rels/workbook.xml.rels', '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>')
            z.writestr('xl/worksheets/sheet1.xml', '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + ''.join(result) + '</sheetData></worksheet>')
            mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        else:
            raise ValueError('Choose a document or spreadsheet.')
    return output.getvalue(), mime
