"""The old example URL, paste and file upload must all require the same Puter consent."""
import os,sys
from playwright.sync_api import sync_playwright
import browser as h
from browser import btn,shelf

engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
h.errors=[]
with sync_playwright() as h.pw:
    opts={}
    if engine=='chromium' and os.getenv('MED6_CHROMIUM'):
        opts['executable_path']=os.environ['MED6_CHROMIUM']
    h.b=getattr(h.pw,engine).launch(**opts)
    p=h.new()
    p.set_default_timeout(45000)
    btn(p,'جرّب الشرح').wait_for()
    before=shelf(p)
    def setup():
        btn(p,'فحص السعر قبل تسجيل الدخول').wait_for()
        assert p.url==h.url
        assert not p.locator('audio,.boardSpeech,.whiteboard,.setup input:checked').count()
        text=p.locator('dialog').inner_text()
        assert 'Puter' in text and 'Gemini' in text
        for word in ['ضيف','النسخة المحلية','قارئ محلّي','صوت محلّي','افتح الحالة المسموعة']:
            assert word not in text
        assert p.evaluate("document.body.scrollWidth<=innerWidth+1 && typeof window.puter==='undefined'")
        assert shelf(p)==before
    def canceled():
        p.locator('dialog').wait_for(state='detached')
        assert shelf(p)==before
        assert not p.locator('audio,.whiteboard').count()
    p.goto(h.url+'?sample=palpitations')
    setup()
    p.locator('.sourcePreview summary').click()
    assert p.locator('.sourcePreview section').count()==2
    assert 'No syncope.' in p.locator('.sourcePreview').inner_text()
    btn(p,'إلغاء').click()
    canceled()
    btn(p,'جرّب حالة الخفقان').click()
    setup()
    h.close(p)
    canceled()
    btn(p,'أو ألصق نص المحاضرة').click()
    p.get_by_label('نص المحاضرة',exact=True).fill("Study case\n• The patient reports palpitations.\n• No syncope.")
    btn(p,'ابدأ الشرح').click()
    setup()
    p.keyboard.press('Escape')
    canceled()
    h.upload(p,"Study case\n• No syncope.","cancel-test.txt")
    setup()
    # Force failure of the price check with no external traffic.
    p.route("https://api.puter.com/puterai/chat/models/**",lambda r:r.abort())
    btn(p,'فحص السعر قبل تسجيل الدخول').click()
    p.locator('.setup [role=alert]').wait_for()
    assert 'توقّفنا' in p.locator('.setup [role=alert]').inner_text()
    setup()
    btn(p,'إلغاء').click()
    canceled()
    p.reload()
    btn(p,'جرّب الشرح').wait_for()
    assert shelf(p)==before and not h.requests and not h.errors,(h.requests,h.errors)
    print("PASS",engine,"sample link, button, paste, upload, failed price, cancel, X and Escape. No local lesson or playback.")
    h.b.close()
