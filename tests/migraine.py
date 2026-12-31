"""Play both original recordings of every Migraine step in a disposable iPad-sized profile."""
import os, re, sys
from playwright.sync_api import sync_playwright
import browser as h

engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
h.errors=[]
with sync_playwright() as h.pw:
    opts={}
    if engine=='chromium' and os.getenv('MED6_CHROMIUM'):
        opts['executable_path']=os.environ['MED6_CHROMIUM']
    h.b=getattr(h.pw,engine).launch(**opts)
    p=h.new()
    p.set_default_timeout(45000)
    h.btn(p,'جرّب الشرح').click()
    for i in range(1,9):
        scripts=[]
        for mode in ['h','e']:
            if mode=='e':
                h.btn(p,'ما فهمت').click()
            clip=f'doctor-{mode}{i}.mp3'
            a=p.locator(f'.whiteboard audio[src*="{clip}"]')
            a.wait_for(state='attached')
            if i>1 and mode=='h':
                h.btn(p,'شغّل الشرح').click()
            p.wait_for_function("""name=>{
                const a=document.querySelector('.whiteboard audio')
                return a?.src.includes(name)&&a.currentTime>0.3&&!a.paused&&a.duration>1
            }""",arg=clip)
            p.locator('.whiteboard .selectedCue').first.wait_for(state='attached')
            h.btn(p,'إيقاف مؤقت').click()
            p.locator('details.tutorText summary').click()
            s=p.locator('details.tutorText p').inner_text()
            assert len(re.findall('[\u064b-\u0652]',s))>15
            assert a.evaluate('x=>x.paused && !x.error')
            assert p.evaluate('document.body.scrollWidth<=innerWidth+1')
            scripts.append(s)
        assert scripts[0]!=scripts[1]
        print('PASS',engine,'Migraine',i,'original and simpler, highlighted cue, pause, marked transcripts')
        if i<8:
            p.locator('.nav4 .primary').click()
    assert not h.errors and not h.requests,(h.errors,h.requests)
    assert h.shelf(p)['rows'][0]['study']['at']==7
    h.b.close()
