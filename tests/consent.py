"""Offline provider contract only. Real UI, storage and WAV decode, no Puter session or voice."""
import os,sys
from playwright.sync_api import sync_playwright
import browser as h
from browser import btn,shelf
model={"id":"gemma-4-31b-it","puterId":"google:google/gemma-4-31b-it","provider":"gemini",
 "costs_currency":"usd-cents","input_cost_key":"prompt_tokens","output_cost_key":"completion_tokens",
 "modalities":{"input":["text"],"output":["text"]},"costs":{"tokens":1000000,"prompt_tokens":0,"completion_tokens":0}}
# A calibration tone tests the transport and WAV decode only. It is never a speech result.
sdk="""
const f=window.fixture={signed:false,calls:[],remaining:10,id:'test-id',subscribed:false}
window.puter={
 auth:{
  isSignedIn:()=>f.signed,
  signIn:async o=>{f.calls.push(o); f.signed=true},
  getUser:async()=>({is_temp:false,uuid:f.id,subscribed:f.subscribed,paid_storage:0}),
  getMonthlyUsage:async()=>({allowanceInfo:{remaining:f.remaining,monthUsageAllowance:10}})
 },
 ai:{
  listModels:async()=>[window.quote],
  chat:async ([,msg],o)=>{
   f.calls.push('chat')
   if(o.fallback!==false||o.provider!=='gemini'||o.model!==window.quote.id) throw Error()
   const rows=JSON.parse(msg.content).rows.map(({id,quote})=>({id,quote,display:'ماكو إغماء.',speech:'دِيرْ بَالَكْ، مَاكُو إِغْمَاءْ.'}))
   return {message:{content:JSON.stringify({rows,simple:'الإغماء منفي.',question:'Which finding is absent?',
    options:['Syncope','Other','Unknown'],answer:0,why:'النفي واضح بالنص.'})}}
  },
  txt2speech:async (text,o)=>{
   f.calls.push('tts')
   if(!text.includes('إِغْمَاءْ')||o.provider!=='gemini'||o.voice!=='Charon'||o.model!=='gemini-3.8-flash-tts')throw Error()
   if(f.refuse)throw {status:402}
   const c=new OfflineAudioContext(1,24000,24000),osc=c.createOscillator()
   osc.connect(c.destination);osc.start()
   const samples=(await c.startRendering()).getChannelData(0)
   const data=new Uint8Array(48044),v=new DataView(data.buffer)
   const put=(i,s)=>data.set(new TextEncoder().encode(s),i)
   put(0,'RIFF');put(8,'WAVEfmt ');put(36,'data')
   for(const [i,n] of [[4,48036],[16,16],[24,24000],[28,48000],[40,48000]])v.setUint32(i,n,true)
   for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true)
   samples.forEach((x,i)=>v.setInt16(44+2*i,Math.round(x*256),true))
   return {src:URL.createObjectURL(new Blob([data],{type:"audio/wav"}))}
  }
 }
}
"""
def begin(p,tag):
    h.upload(p,"Study case\n• No syncope.",tag+'.txt')
    btn(p,'فحص السعر قبل تسجيل الدخول').click()
    btn(p,'تهيئة Puter').wait_for()
    assert btn(p,'تهيئة Puter').is_disabled()
    p.locator('.setup label input').check()
    btn(p,'تهيئة Puter').click()
    login=btn(p,'تأكيد حساب Puter' if p.evaluate('Boolean(window.fixture?.signed)') else 'تسجيل الدخول إلى Puter')
    login.click()
    btn(p,'شرح وصوت عراقي').wait_for()
    assert not p.locator('.setup input:checked').count()
    assert btn(p,'حضّر الشرح والصوت').is_disabled()
    assert p.evaluate('fixture.calls[0]')=={'attempt_temp_user_creation':False,'request_auth':True}
def approve(p,sound=True):
    if not sound:btn(p,'شرح نصّي').click()
    action=btn(p,'حضّر الشرح والصوت' if sound else 'حضّر الشرح النصّي')
    fields=p.locator('.setup label input')
    assert fields.count()==(3 if sound else 2)
    for i in range(fields.count()):
        assert action.is_disabled()
        fields.nth(i).check()
    assert not action.is_disabled()
    action.click()
engine=sys.argv[1]
h.errors=[]
with sync_playwright() as h.pw:
    opts={'executable_path':os.environ["MED6_CHROMIUM"]} if engine=='chromium' and os.getenv('MED6_CHROMIUM') else {}
    h.b=getattr(h.pw,engine).launch(**opts)
    p=h.new()
    p.set_default_timeout(45000)
    btn(p,'جرّب الشرح').wait_for()
    p.evaluate("q=>window.quote=q",model)
    p.route('https://api.puter.com/puterai/chat/models/**',lambda r:r.fulfill(json={'models':[model]},headers={'Access-Control-Allow-Origin':'*'}))
    p.route('https://js.puter.com/v2/',lambda r:r.fulfill(body=sdk,content_type='text/javascript'))
    before=shelf(p)
    for tag,change in [('meter','fixture.remaining=0'),('account',"fixture.id='different'"),('subscription','fixture.subscribed=true'),('quota','fixture.refuse=true')]:
        begin(p,tag)
        p.evaluate(change)
        approve(p)
        p.locator('.setup [role=alert]').wait_for()
        assert p.evaluate('fixture.calls.slice(1)')==(['chat','tts'] if tag=='quota' else [])
        assert shelf(p)==before
        assert p.locator('.setup input').count()==1 and not p.locator('.whiteboard').count()
        btn(p,'إلغاء').click()
        p.evaluate("Object.assign(fixture,{id:'test-id',remaining:10,subscribed:false,refuse:false});fixture.calls.length=1")
        print('PASS offline',engine,tag,'stop, no retry and unchanged shelf')
    begin(p,'text')
    approve(p,False)
    p.locator('.whiteboard').wait_for()
    assert p.evaluate('fixture.calls.slice(1)')==['chat']
    assert not p.locator('.whiteboard audio,.boardSpeech,.player').count()
    assert len(shelf(p)['rows'])==2
    btn(p,'الرئيسية').click()
    begin(p,'audio')
    approve(p)
    p.locator('.whiteboard audio').wait_for(state='attached')
    assert p.evaluate('fixture.calls.slice(1)')==['chat','chat','tts']
    assert len(shelf(p)['rows'])==3
    assert shelf(p)['rows'][0]['book']['tutor']['voice']=='Charon'
    assert not h.requests and not h.errors,(h.requests,h.errors)
    print('PASS offline',engine,'explicit text and sound approval, one lesson each, WAV transport only')
    h.b.close()
