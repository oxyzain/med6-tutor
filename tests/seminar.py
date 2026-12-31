"""Run on an empty profile. MED6_RENDER_CASE can export only the fixed exercise audio."""
import base64, hashlib, json, os, sys, wave, io
from pathlib import Path
from playwright.sync_api import sync_playwright
import browser as h
from browser import btn,close,shelf

def digest(fields):
    return hashlib.sha256(json.dumps(fields,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def export_clips(page,book,folder):
    folder.mkdir(exist_ok=True,parents=True)
    assert book['tutor']['voice']=='M1' and book['tutor']['engine']=='local'
    assert [s['passage'] for s in book['steps']]==[
      "Remember the order of the observations.\nThe patient reports palpitations.\nNo syncope.",
      "The patient reports chest pain.\nECG shows an irregular rhythm."]
    for step in book['steps']:
        for d in step['delivery']:
            clip=digest(['audio-v1','local','M1',d['speech'],d['tone']])
            key='guest/'+book['tutor']['sourceId']+'/'+clip
            data=page.evaluate("""key=>new Promise((ok,fail)=>{
             const r=indexedDB.open("med6-tutor-recordings-v1")
             r.onsuccess=()=>{const q=r.result.transaction("entries").objectStore("entries").get(key)
              q.onsuccess=()=>{if(!q.result)return fail("missing")
               const rd=new FileReader()
               rd.onload=()=>ok(rd.result.split(",")[1]);rd.readAsDataURL(new Blob([q.result.bytes]))}
              q.onerror=fail}
            })""",key)
            wav=base64.b64decode(data)
            with wave.open(io.BytesIO(wav)) as f:
                assert f.getframerate()==44100 and f.getnchannels()==1 and f.getnframes()>16000
            name=digest(['case-v1','M1',d['speech']])
            (folder/('case-'+name+'.wav')).write_bytes(wav)
            print("exported",d['tone'],len(wav))
def track(p,i):
    p.locator('.whiteboard audio').wait_for(state='attached',timeout=40000)
    p.locator('details.tutorText summary').click()
    script=p.locator('details.tutorText').inner_text()
    assert ('خَفَقَانْ' if not i else 'Electrocardiogram') in script
    assert p.evaluate('document.body.scrollWidth<=innerWidth+1')
    if os.environ.get('MED6_LISTEN_DIR'):
        body=p.evaluate("""async()=>{const b=await (await fetch(document.querySelector('.whiteboard audio').src)).blob()
          return new Promise(ok=>{const rd=new FileReader();rd.onload=()=>ok(rd.result.split(",")[1]);rd.readAsDataURL(b)})}""")
        (Path(os.environ['MED6_LISTEN_DIR'])/('part'+str(i+1)+'.wav')).write_bytes(base64.b64decode(body))
    btn(p,"شغّل الشرح").click()
    cues=[]
    for j in range(3 if not i else 2):
        p.locator('.diagramRow').nth(j).locator('xpath=self::*[contains(@class,"lit")]').wait_for(timeout=40000)
        cues.append(p.locator('audio').evaluate('a=>a.currentTime'))
    assert cues==sorted(set(cues))
    btn(p,"إيقاف مؤقت").click()
    print('PASS play and board',i+1,[round(t,2) for t in cues])
    p.locator('.splitBtns .primary').click()
    p.locator('.pick4').filter(has_text='Palpitations without syncope' if not i else 'An irregular rhythm').click()
    assert p.locator('.pick4.correct').count()==1
    p.locator('.chips button').last.click()
    close(p)
    print('PASS correct answer and review',i+1)
engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
h.errors=[]
with sync_playwright() as h.pw:
    opts={}
    if engine=='chromium' and os.getenv('MED6_CHROMIUM'):opts['executable_path']=os.environ['MED6_CHROMIUM']
    h.b=getattr(h.pw,engine).launch(**opts)
    p=h.new()
    p.set_default_timeout(40000)
    btn(p,'جرّب الشرح').wait_for()
    packaged=bool(p.locator('meta[name="med6-case"]').count())
    if packaged:
        assert not h.weights
        btn(p,'جرّب حالة الخفقان').wait_for()
        p.goto(h.url+'?sample=palpitations')
        btn(p,'افتح الحالة المسموعة').wait_for()
        assert p.url==h.url and not p.locator('audio').count()
        print('PASS one-time case shortcut, no autoplay')
        btn(p,'افتح الحالة المسموعة').click()
    else:
        assert h.weights
        btn(p,'جرّب التحضير').click()
        p.locator('.setup input').check()
        btn(p,"تحضير الدرس بصوت محلّي").click()
    p.wait_for_function("!!document.querySelector('.setup [role=alert],.whiteboard audio')",timeout=800000)
    assert not p.locator('.setup [role=alert]').count(),p.locator('.setup').inner_text()
    p.locator('.whiteboard audio').wait_for(state='attached')
    content=shelf(p)
    assert len(content['rows'])==3
    book=content['rows'][0]['book']
    assert book['tutor']['sourceId']==content['rows'][1]['book']['id']
    assert [v['tone'] for s in book['steps'] for v in s['delivery']]==['playful','calm','firm','serious','calm']
    if os.environ.get("MED6_RENDER_CASE"):
        assert not packaged
        export_clips(p,book,Path(os.environ['MED6_RENDER_CASE']))
    print('PASS 5 clips and independent lesson',engine,'prepared' if packaged else 'from the real ONNX model')
    track(p,0)
    p.locator('.nav4 .primary').click()
    track(p,1)
    p.reload()
    h.room(p,"قارئ محلّي")
    p.locator('.whiteboard audio').wait_for(state="attached")
    assert '2' in p.locator('.lessonProgress strong').inner_text()
    assert len(shelf(p)['rows'][0]['study']['answers'])==2
    btn(p,'ما فهمت').click()
    assert 'الألم من كلام المريض' in p.locator('.content4').inner_text()
    assert not h.errors and not h.requests,(h.errors,h.requests)
    assert p.evaluate("typeof window.puter==='undefined'")
    print('PASS resume, two answers, simpler explanation, no external calls')
    if packaged:
        before=shelf(p)
        p.goto(h.url+'?sample=palpitations')
        btn(p,'افتح الحالة المسموعة').click()
        p.locator('.whiteboard audio').wait_for(state='attached')
        assert p.locator('.whiteboard audio').evaluate("a=>a.paused && !a.currentTime")
        after=shelf(p)
        assert [v['book']['id'] for v in before['rows']]==[v['book']['id'] for v in after['rows']]
        assert before['rows'][0]['study']==after['rows'][0]['study']
        assert '2' in p.locator('.lessonProgress strong').inner_text()
        assert not h.requests and not h.errors,(h.requests,h.errors)
        print('PASS repeated shortcut preserves both attempts and position with no duplicate or autoplay')
    h.b.close()
