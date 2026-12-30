"""Real HTTP and SQLite with isolated profiles. Use only disposable links from this run."""
import sys,os,re,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import btn,close,upload,root,shelf
def run(engine):
    errors=[]
    def fresh(link=None):
        ctx=b.new_context(**pw.devices["iPad Pro 11"])
        ctx.route(re.compile("^https?://"),lambda rt:rt.continue_() if rt.request.url.startswith(origin) else rt.abort())
        p=ctx.new_page()
        p.set_default_timeout(30000)
        p.on("pageerror",lambda e:errors.append(type(e).__name__))
        p.goto(link or origin)
        return p
    def create(tag):
        p=fresh()
        btn(p,'جرّب الشرح').wait_for()
        upload(p,"[Page 1]\nObservations\n• The patient reports palpitations.\n• No syncope.\n• No cough.\n[Page 2]\nInterval\n• The interval was 48 hours.\n• The portion is 12%.\n• The period was 5 days.",tag+".txt")
        p.locator('.whiteboard').wait_for()
        btn(p,'حفظ للمراجعة').click()
        p.locator('.nav4 .primary').click()
        p.locator('.lessonProgress strong').filter(has_text='2').wait_for()
        note(p,tag+"-note")
        p.locator('.saveStatus').click()
        with p.expect_response(lambda r:r.url==origin+'api/vault' and r.request.method=='PUT') as call:
            btn(p,"أنشئ رابط خاص واحفظ مكتبتي").click()
        assert call.value.status==200
        btn(p,'أظهر الرابط الخاص').click()
        link=p.locator('dialog textarea').input_value()
        assert link.startswith(origin+'#library=')
        assert p.url==origin
        close(p)
        return p,link
    def note(p,value=None):
        btn(p,'الأدوات').click()
        p.locator('.miniActions').get_by_text("ملاحظاتي").click()
        field=p.locator('dialog textarea')
        if value:field.fill(value)
        text=field.input_value()
        close(p)
        return text
    def reopen(link,tag,wrong,expected):
        p=fresh(link)
        p.locator('.whiteboard').wait_for()
        assert p.url==origin
        assert tag in p.locator('.lessonHead h1').inner_text()
        assert '2' in p.locator('.lessonProgress strong').inner_text()
        assert note(p)==expected
        btn(p,'مكتبتي').first.click()
        assert wrong not in p.locator("dialog").inner_text()
        close(p)
        return p
    with sync_playwright() as pw:
        opts={}
        if engine=='chromium' and os.getenv('MED6_CHROMIUM'):opts['executable_path']=os.environ['MED6_CHROMIUM']
        b=getattr(pw,engine).launch(**opts)
        a,one=create("Amber")
        c,two=create("Olive")
        assert one!=two
        print('PASS',engine,'two independent libraries created over HTTP')
        peer=reopen(one,'Amber','Olive','Amber-note')
        reopen(two,'Olive','Amber','Olive-note').context.close()
        print('PASS restored both titles, positions and notes on fresh profiles with no cross-over')
        def write(p,value,status):
            with p.expect_response(lambda r:r.url==origin+'api/vault' and r.request.method=='PUT') as call:
                note(p,value)
            assert call.value.status==status
        write(a,'Amber-new',200)
        write(peer,'Amber-stale',409)
        assert note(peer)=='Amber-stale'
        reopen(one,'Amber','Olive','Amber-new').context.close()
        reopen(two,'Olive','Amber','Olive-note').context.close()
        print('PASS second device conflict leaves server and local notes intact')
        # Corrupt the local guest shelf in a disposable profile, not a real student's data.
        good=shelf(c)
        def guest(value):
            c.evaluate("""async data=>new Promise((ok,fail)=>{
               const r=indexedDB.open("oxyzain-med6-tutor-shelf-v1")
               r.onsuccess=()=>{
                 const tx=r.result.transaction("shelves","readwrite")
                 tx.objectStore("shelves").put({revision:0,dirty:false,shelf:data},"guest")
                 tx.oncomplete=()=>ok(true)
                 tx.onabort=()=>fail()
               }
             })""",value)
        def revoke():
            c.locator('.saveStatus').click()
            btn(c,"ألغِ الرابط").click()
            btn(c,"ألغِ الرابط واحذف النسخة المرتبطة").click()
        attempts=[]
        c.on('request',lambda r:attempts.append(r.method) if r.url==origin+'api/vault' else None)
        guest({"unrecognized":"future"})
        revoke()
        c.get_by_role("button",name="استرجع من ملف",exact=True).wait_for()
        assert "DELETE" not in attempts and shelf(c)=={"unrecognized":"future"}, "unsafe revocation before guest validation"
        close(c)
        reopen(two,'Olive','Amber','Olive-note').context.close()
        print('PASS unreadable local shelf blocks revocation before DELETE')
        guest(good)
        with c.expect_response(lambda r:r.url==origin+'api/vault' and r.request.method=='DELETE') as rev:
            revoke()
        assert rev.value.status==200
        c.get_by_role("button",name="استرجع من ملف",exact=True).wait_for()
        close(c)
        assert note(c)=='Olive-note'
        fresh(two).locator('.failure').wait_for()
        reopen(one,'Amber','Olive','Amber-new').context.close()
        print('PASS successful revocation retains notes and the other library')
        assert not errors
        b.close()

if __name__=='__main__':
    server=subprocess.Popen(['node','--experimental-strip-types',str(Path(__file__).with_name('test-vault.mjs'))],cwd=root,stdout=subprocess.PIPE,text=True)
    try:
        origin='http://127.0.0.1:'+str(int(server.stdout.readline()))+'/'
        run(sys.argv[1] if len(sys.argv)>1 else 'webkit')
    finally:
        server.terminate()
        server.wait(timeout=15)
