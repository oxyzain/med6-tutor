"""Build nonpersonal documents from scratch and run the real browser readers and OCR."""
from browser import *
import browser as h
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import ImageReader
from reportlab.lib.pagesizes import letter
from docx import Document
from pptx import Presentation
from pptx.util import Inches
import pymupdf

lines=['Protocol A','The sample uses 0.5 mg.','The study interval was 4–72 hours.','The proportion was 12%.']
def pdf_page(c,rows):
    c.setFont("Helvetica",18)
    for i,s in enumerate(rows): c.drawString(35,710-i*42,s)
    c.showPage()
def scan():
    buf=BytesIO()
    c=Canvas(buf,pagesize=letter)
    pdf_page(c,['Scanned observation','No syncope was reported.','The sample lasted 48 hours.'])
    c.save()
    return pymupdf.open(stream=buf.getvalue(),filetype='pdf')[0].get_pixmap(matrix=pymupdf.Matrix(2,2)).tobytes('png')
def pdf():
    buf=BytesIO()
    c=Canvas(buf,pagesize=letter)
    pdf_page(c,['Protocol overview','College of Medicine','Dr. Example','Lecture 4'])
    pdf_page(c,['Learning objectives','1. List the study observations.','2. Discuss the sample.'])
    pdf_page(c,lines)
    c.drawImage(ImageReader(BytesIO(scan())),0,0,width=612,height=792)
    c.showPage()
    c.setFont('Helvetica',15)
    for i,(label,value) in enumerate([('Observations','Sample results'),('Interval','48 hours'),('Fraction','12%'),('Protocol','Example A')]):
        c.drawString(45,650-i*32,label)
        c.drawString(210,650-i*32,value)
        c.rect(40,640-i*32,330,32)
    c.showPage()
    c.showPage()
    pdf_page(c,['References','https://example.org/teaching'])
    c.save()
    return buf.getvalue()
def office(ext):
    buf=BytesIO()
    if ext=='docx':
        d=Document()
        for l in lines:d.add_paragraph(l)
    else:
        d=Presentation()
        slide=d.slides.add_slide(d.slide_layouts[6])
        slide.shapes.add_textbox(Inches(1), Inches(1), Inches(6), Inches(4)).text_frame.text='\n'.join(lines)
    d.save(buf)
    return buf.getvalue()
engine=sys.argv[1]
h.errors=[]
with sync_playwright() as h.pw:
    opts={'executable_path':os.environ["MED6_CHROMIUM"]} if engine=='chromium' else {}
    h.b=getattr(h.pw,engine).launch(**opts)
    for ext,content in [('docx',office('docx')),('pptx',office('pptx')),('md',('\n'.join(lines)).encode()),('pdf',pdf()),('png',scan())]:
        p=new()
        btn(p,'جرّب الشرح').wait_for()
        before=shelf(p)
        p.locator('input[aria-label="ملف المحاضرة"]').set_input_files(dict(name='example.'+ext,mimeType=mimetypes.guess_type('a.'+ext)[0],buffer=content))
        p.wait_for_function("!!document.querySelector('dialog .setup, [role=alert]')",timeout=130000)
        assert not p.locator("[role=alert]").count(),p.locator("[role=alert]").first.inner_text()
        p.locator('dialog .setup').wait_for()
        p.locator('.sourcePreview summary').click()
        parts=p.locator('.sourcePreview section').evaluate_all("els=>els.map(e=>({page:e.dataset.page,passage:e.querySelector('p').innerText}))")
        text=' '.join(x['passage'] for x in parts)
        print(ext,[(s['page'],s['passage']) for s in parts])
        assert shelf(p)==before
        if ext!='png':assert all(x in text for x in ['0.5 mg','12%','4–72 hours'])
        if ext in ('pdf','png'):assert 'syncope' in text and '48 hours' in text
        if ext=='pdf':
            assert sorted(set(s["page"] for s in parts))==['3','4','5']
            assert '6' in p.locator('.sourcePreview .skipped').inner_text()
        p.context.close()
    assert not h.errors,h.errors
    assert not h.requests,h.requests
    print("PASS document imports and mixed text/scan/table/blank page detection",engine)
    h.b.close()
