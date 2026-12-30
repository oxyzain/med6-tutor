"""Optional integration run using the actual reader, no inference substitutes."""
from browser import *
import base64
import browser as h

assert weights, "Set MED6_WEIGHTS to a directory with the four verified .onnx files"
h.errors=[]
engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
with sync_playwright() as h.pw:
    opts={}
    if engine=='chromium' and os.getenv("MED6_CHROMIUM"):opts['executable_path']=os.environ["MED6_CHROMIUM"]
    h.b=getattr(h.pw,engine).launch(**opts)
    p=new()
    # The hidden file input mounts before the shelf has finished opening.
    btn(p,"جرّب الشرح").wait_for(timeout=45000)
    p.on("pageerror",lambda e: print("ERROR",str(e)[:160]))
    p.on("requestfailed",lambda r: r.url.startswith("blob:") or print("request failed",urlsplit(r.url).path[:55],str(r.failure)[:90]))
    upload(p,"Study case\n• The patient reports palpitations.\n• No syncope.","voice.txt")
    p.locator('.setup input').check()
    btn(p,"تحضير الدرس بصوت محلّي").click()
    def loaded():
        p.wait_for_function("!!document.querySelector('.setup [role=alert],.whiteboard audio')",timeout=300000)
        assert not p.locator('.setup [role=alert]').count(),p.locator('.setup').inner_text()
        p.locator('.whiteboard audio').wait_for(state='attached')
    loaded()
    p.locator('details.tutorText summary').click()
    transcript=p.locator('details.tutorText').inner_text()
    assert 'No syncope.' in transcript and 'sink-uh-pee' not in transcript
    assert 'No syncope' in p.locator('.diagramRows').inner_text()
    def entries():
        return p.evaluate("""async()=>new Promise((ok,fail)=>{
          const req=indexedDB.open("med6-tutor-recordings-v1")
          req.onsuccess=()=>{const r=req.result.transaction("entries").objectStore("entries").getAll()
           r.onsuccess=()=>ok(r.result.map(x=>x.bytes?.byteLength||x.size));r.onerror=fail}
        })""")
    assert len(entries())==2 and min(entries())>10000
    print("PASS rendered real local clips",engine,entries())
    if os.getenv("MED6_AUDIO_CHECK") and engine=="chromium":
        src=p.evaluate("""async()=>{const b=await (await fetch(document.querySelector('.whiteboard audio').src)).blob()
          return new Promise(ok=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(",")[1]);reader.readAsDataURL(b)})}""")
        Path(os.environ["MED6_AUDIO_CHECK"]).write_bytes(base64.b64decode(src))
    p.reload()
    room(p,"قارئ محلّي")
    loaded()
    btn(p,'شغّل الشرح').click()
    p.locator('.diagramRow.lit').filter(has_text="palpitations").wait_for()
    btn(p,'إيقاف مؤقت').click()
    t=p.locator('audio').evaluate('a=>a.currentTime')
    btn(p,'شغّل الشرح').click()
    p.locator('.diagramRow.lit').filter(has_text="No syncope").wait_for(timeout=35000)
    assert p.locator('audio').evaluate('a=>a.currentTime')>t
    print("PASS reload, decode, play/pause/resume and both active board rows")
    p.evaluate("""async()=>new Promise((ok,fail)=>{
      const req=indexedDB.open("med6-tutor-recordings-v1")
      req.onsuccess=()=>{const tx=req.result.transaction('entries','readwrite'),st=tx.objectStore('entries'),r=st.openCursor()
       r.onsuccess=()=>r.result.update({bytes:new ArrayBuffer(700),type:'audio/wav'});tx.oncomplete=()=>ok();tx.onerror=fail}
    })""")
    p.reload()
    room(p,"قارئ محلّي")
    p.locator('.whiteboard [role=alert]').wait_for()
    assert p.locator('.whiteboard audio').count()==0 and len(shelf(p)['rows'])==3
    btn(p,"فحص واستكمال الصوت").click()
    btn(p,"استكمال الصوت الناقص").click()
    loaded()
    assert len(entries())==2 and min(entries())>10000
    assert len(shelf(p)['rows'])==3
    assert not requests,requests
    assert not h.errors,h.errors
    print('PASS real corrupt clip rejected, missing audio repaired and original preserved')
    h.b.close()
