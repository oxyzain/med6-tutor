"""Exercise the real built client in disposable browser profiles, with no student traffic.
Build with npm run build && node lab.mjs. Requires Python Playwright and a browser.
Optional MED6_WEIGHTS points to the four revision-verified .onnx files from reader.mjs.
"""
import os, sys, re, mimetypes, subprocess, json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
dist=root/'dist'
url='https://med6-test.invalid/'
weights=os.getenv("MED6_WEIGHTS")
requests=[]
legacy=False
def serve(route):
    target=urlsplit(route.request.url)
    name=target.path.lstrip('/') or 'index.html'
    if target.hostname=='med6-test.invalid' and '/' not in name and (dist/name).is_file():
        data=(dist/name).read_bytes()
        if legacy=='v4' and name in ('med6.js','med6.css'):
            data=subprocess.check_output(['git','show','099a775:'+name],cwd=root)
        elif legacy is True and name in ('index.html','med6.js','med6.css'):
            data=subprocess.check_output(['git','show','60a508c:'+name],cwd=root)
        mime=mimetypes.guess_type(name)[0] or 'application/octet-stream'
        headers={'Accept-Ranges':'bytes','Cache-Control':'no-store'}
    elif weights and target.hostname=="huggingface.co" and name.endswith('.onnx'):
        data=(Path(weights)/Path(name).name).read_bytes()
        mime="application/octet-stream"
        headers={'Access-Control-Allow-Origin':'*'}
    else:
        requests.append((target.hostname,name))
        route.abort()
        return
    status=200
    r=route.request.headers.get('range','')
    if r:
        m=re.match(r'bytes=(\d+)-(\d*)',r)
        if m:
            a,b=int(m[1]),min(int(m[2] or len(data)-1),len(data)-1)
            headers['Content-Range']=f'bytes {a}-{b}/{len(data)}'
            data=data[a:b+1]
            status=206
    route.fulfill(body=data,content_type=mime,status=status,headers=headers)
def new():
    c=b.new_context(**pw.devices["iPad Pro 11"])
    c.route(re.compile(r"^https?://"),serve)
    p=c.new_page()
    p.set_default_timeout(12000)
    p.on('pageerror',lambda e: errors.append(str(e)[:180]))
    p.goto(url)
    return p
def btn(p,name):
    return p.get_by_role("button",name=name,exact=True)
def close(p):
    btn(p,"إغلاق").click()
def upload(p,text,filename='lesson.txt'):
    p.locator('input[aria-label="ملف المحاضرة"]').set_input_files(dict(name=filename,mimeType="text/plain",buffer=text.encode()))
def shelf(p):
    return p.evaluate("""async()=>new Promise((ok,fail)=>{
      const r=indexedDB.open('oxyzain-med6-tutor-shelf-v1')
      r.onsuccess=()=>{const request=r.result.transaction('shelves').objectStore('shelves').get('guest')
        request.onsuccess=()=>ok(request.result?.shelf);request.onerror=fail}
    })""")
def room(p,title):
    btn(p,"مكتبتي").click()
    p.locator("dialog .studentRow").filter(has_text=title).locator("button").first.click()
def original():
    global legacy
    legacy=True
    p=new()
    btn(p,'جرّب الشرح').click()
    p.locator('.whiteboard').wait_for()
    btn(p,'حفظ للمراجعة').click()
    btn(p,"الأدوات").click()
    p.locator('.miniActions').get_by_text('ملاحظاتي').click()
    p.locator('dialog textarea').fill('legacy-private-note-8')
    close(p)
    p.locator('.splitBtns .primary').click()
    p.locator('.pick4').nth(1).click()
    p.locator('.chips button').last.click()
    close(p)
    p.locator('.nav4 .primary').click()
    p.wait_for_function("document.querySelector('.lessonProgress strong')?.textContent.includes('2')")
    before=shelf(p)
    assert before['rows'][0]['study']['notes']['0']=='legacy-private-note-8'
    legacy=False
    p.reload()
    btn(p,'جرّب الشرح').wait_for()
    assert shelf(p)==before
    room(p,'الشقيقة')
    assert '2' in p.locator('.lessonProgress strong').inner_text()
    assert p.evaluate('document.body.scrollWidth<=innerWidth+1')
    print('PASS main -> lab: real v1 IndexedDB including notes, answers, stars, position, reviews')
    p.context.close()
def check():
    global legacy
    # Create a real v4 shelf and open it in the next build without writing a new local lesson.
    legacy='v4'
    p=new()
    btn(p,"جرّب الشرح").wait_for()
    assert p.evaluate("document.body.scrollWidth<=innerWidth+1")
    upload(p,"[Page 1]\nCase introduction\nDr. Example\nLecture 1\n[Page 2]\nLearning objectives\nList the findings.\n[Page 3]\nObservations\n• No syncope.\n• The sample value is 0.5 mg.\n[Page 4]\nInterval\n• The interval was 4–72 hours.\n• The portion is 12%.\n[Page 5]\nReferences\nhttps://example.org")
    p.locator('dialog .setup').wait_for()
    close(p)
    before=shelf(p)
    legacy=False
    p.reload()
    btn(p,'جرّب الشرح').wait_for()
    assert shelf(p)==before
    room(p,'lesson')
    assert not p.locator('.boardSpeech,.whiteboard audio,.whiteboard .player').count()
    p.locator('.diagramRow').first.wait_for()
    assert p.locator('.diagramRow').count()==2
    assert '0.5 mg' in p.locator('.diagramRows').inner_text()
    assert 'ماكو' in p.locator('.content4').inner_text()
    assert p.evaluate("document.body.scrollWidth<=innerWidth+1")
    btn(p,"قلم الرسم").click()
    ink=p.locator('svg.ink')
    box=ink.bounding_box()
    p.mouse.move(box['x']+40,box['y']+40)
    p.mouse.down()
    p.mouse.move(box['x']+130,box['y']+100,steps=12)
    p.mouse.up()
    assert ink.locator('path').count()==1
    btn(p,"إنهاء الرسم").click()
    btn(p,'حفظ للمراجعة').click()
    btn(p,"الأدوات").click()
    p.locator('.miniActions').get_by_text("ملاحظاتي").click()
    p.locator('dialog textarea').fill('A-private')
    close(p)
    p.locator('.nav4 .primary').click()
    p.locator('.diagramRows').get_by_text(re.compile('4–72')).wait_for()
    assert '12%' in p.locator('.diagramRows').inner_text()
    p.reload()
    room(p,'lesson')
    assert '12%' in p.locator('.diagramRows').inner_text()
    btn(p,"السابق").click()
    p.locator('svg.ink path').wait_for()
    btn(p,'إزالة العلامة').wait_for()
    s=shelf(p)
    assert [x['page'] for x in s['rows'][0]['book']['steps']]==['3','4']
    assert s['rows'][0]['study']['notes']['0']=='A-private'
    assert s['rows'][0]['study']['seen']==[0]
    legacy='v4'
    other=new()
    btn(other,'جرّب الشرح').wait_for()
    assert "A-private" not in json.dumps(shelf(other))
    upload(other,"Different data\n• Another sample is present.","separate.txt")
    other.locator('dialog .setup').wait_for()
    legacy=False
    other.reload()
    btn(other,'جرّب الشرح').wait_for()
    assert shelf(other)['rows'][0]['book']['title']=='separate'
    assert shelf(p)==s and 'separate' not in json.dumps(s)
    print('PASS TXT import, two parts, exact values, ink, star, note, progress and two local libraries')
    other.context.close()
    p.evaluate("""async()=>new Promise((ok,fail)=>{
      const r=indexedDB.open('oxyzain-med6-tutor-shelf-v1')
      r.onsuccess=()=>{const tx=r.result.transaction('shelves','readwrite')
        tx.objectStore('shelves').put({shelf:{version:999,private:"future"}},'guest')
        tx.oncomplete=()=>ok();tx.onerror=fail}
    })""")
    p.reload()
    p.locator('.failure').wait_for()
    assert shelf(p)=={'version':999,'private':'future'}
    print('PASS unsupported local shelf preserved')
    p.context.close()
if __name__=='__main__':
    engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
    errors=[]
    with sync_playwright() as pw:
        opts={}
        if os.getenv("MED6_CHROMIUM") and engine=='chromium':
            opts['executable_path']=os.environ["MED6_CHROMIUM"]
        b=getattr(pw,engine).launch(**opts)
        print(engine,b.version)
        try:
            original()
            check()
            assert not requests,requests
            assert not errors,errors
        finally:
            if errors or requests:print('diagnostics',errors,requests[:4])
            b.close()
