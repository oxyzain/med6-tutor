"""Upgrade an isolated copy of the real v4 demo. No synthesis and no external traffic."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import browser as h
from browser import btn,shelf

old=Path(os.environ["MED6_V4_DIST"])
assert (old/'index.html').is_file() and len(list(old.glob('case-*.wav')))==5
engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
h.errors=[]
with sync_playwright() as h.pw:
    opts={}
    if engine=='chromium' and os.getenv('MED6_CHROMIUM'):
        opts['executable_path']=os.environ['MED6_CHROMIUM']
    h.b=getattr(h.pw,engine).launch(**opts)
    current=h.dist
    h.dist=old
    p=h.new()
    p.set_default_timeout(45000)
    btn(p,'جرّب حالة الخفقان').click()
    btn(p,'افتح الحالة المسموعة').click()
    p.locator('.whiteboard audio').wait_for(state='attached')
    btn(p,'حفظ للمراجعة').click()
    p.locator('.nav4 .primary').click()
    p.locator('.lessonProgress strong').filter(has_text='2').wait_for()
    def entries():
        return p.evaluate("""async()=>new Promise((ok,fail)=>{
          const req=indexedDB.open("med6-tutor-recordings-v1")
          req.onsuccess=()=>{const r=req.result.transaction("entries").objectStore("entries").getAll()
           r.onsuccess=()=>ok(r.result.map(x=>x.bytes?.byteLength||x.size));r.onerror=fail}
        })""")
    before=shelf(p)
    clips=entries()
    assert len(clips)==5 and min(clips)>10000 and before['rows'][0]['study']['at']==1
    p.evaluate("localStorage.setItem('med6-speech-v4-terms','yes')")
    h.dist=current
    p.reload()
    btn(p,'جرّب الشرح').wait_for()
    assert shelf(p)==before
    h.room(p,'قارئ محلّي')
    p.locator('.whiteboard').wait_for()
    assert '2' in p.locator('.lessonProgress strong').inner_text()
    assert not p.locator('.whiteboard audio,.player,.boardSpeech').count()
    btn(p,'تحضير عبر Puter').click()
    btn(p,'فحص السعر قبل تسجيل الدخول').wait_for()
    btn(p,'إلغاء').click()
    p.locator('dialog').wait_for(state='detached')
    assert entries()==clips
    assert before['rows'][0]['study']==shelf(p)['rows'][0]['study']
    assert not h.requests and not h.errors,(h.requests,h.errors)
    print('PASS',engine,'v4 data, 5 clips and position preserved, old reader disabled, no upload')
    h.b.close()
