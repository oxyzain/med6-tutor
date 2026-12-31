"""Opt-in real public Puter catalog check. No SDK, sign-in, account, TTS or lesson requests."""
import os,sys,subprocess
from playwright.sync_api import sync_playwright
import browser as h
endpoint="https://api.puter.com/puterai/chat/models/details?provider=gemini"
def check(route):
    r=route.request
    assert r.url==endpoint and r.method=="GET" and not r.post_data
    assert not any(k in r.headers for k in ["authorization","cookie","referer"])
    # Preserve browser CORS checks while using the runner's managed CA.
    raw=subprocess.check_output(["curl","-q","--silent","--show-error","--fail","--max-time","18","-D","-",
        "-H","Origin: "+r.headers["origin"],endpoint])
    header,body=raw.split(b"\r\n\r\n",1)
    while body.startswith(b"HTTP/"):header,body=body.split(b"\r\n\r\n",1)
    assert header.split()[1]==b"200"
    headers={a.lower():b.strip() for a,b in (l.split(":",1) for l in header.decode("latin1").splitlines()[1:] if ":" in l)}
    assert headers["access-control-allow-origin"] in (r.headers["origin"],"*")
    seen.append(r.url)
    route.fulfill(body=body,status=200,headers={k:headers[k] for k in ("access-control-allow-origin","content-type")})
h.errors=[]
seen=[]
engine=sys.argv[1] if len(sys.argv)>1 else "webkit"
with sync_playwright() as h.pw:
    opts={}
    if engine=="chromium" and os.getenv("MED6_CHROMIUM"):opts["executable_path"]=os.environ["MED6_CHROMIUM"]
    h.b=getattr(h.pw,engine).launch(**opts)
    p=h.new()
    p.route(endpoint,check)
    h.btn(p,'جرّب الشرح').wait_for(timeout=30000)
    before=h.shelf(p)
    h.upload(p,"Study case\n• The patient reports palpitations.\n• No syncope.","local-note.txt")
    p.locator('dialog .setup').wait_for()
    assert h.shelf(p)==before
    assert not seen and not h.requests
    h.btn(p,"فحص السعر قبل تسجيل الدخول").click()
    h.btn(p,"تهيئة Puter").wait_for(timeout=30000)
    assert h.btn(p,"تهيئة Puter").is_disabled()
    assert p.locator(".setup [role=status]").inner_text().strip().startswith("سعر نموذج الشرح صفر")
    assert not p.locator(".setup input:checked").count()
    assert len(seen)==1 and not h.requests and not h.errors
    assert p.evaluate("document.body.scrollWidth<=innerWidth+1")
    assert p.evaluate("typeof window.puter==='undefined'")
    h.btn(p,'إلغاء').click()
    p.locator('dialog').wait_for(state='detached')
    assert h.shelf(p)==before
    assert not h.requests
    print("PASS",engine,"live catalog met the zero-price gate, no other outbound requests, no SDK and original lesson preserved")
    h.b.close()
