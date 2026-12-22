"""Optional browser smoke tests. Run against a fresh disposable save.
Set CRITTER_URL and CHROMIUM_BIN if needed. Requires Python Playwright."""
import math, os, sys
from playwright.sync_api import sync_playwright
BASE=os.getenv("CRITTER_URL","http://127.0.0.1:8090")
CREDS={"username":os.getenv("CRITTER_TEST_USERNAME","player"),"password":os.environ["CRITTER_TEST_PASSWORD"]}
with sync_playwright() as p:
    args={"args":["--no-sandbox","--disable-gpu"]}
    if os.getenv("CHROMIUM_BIN"): args["executable_path"]=os.environ["CHROMIUM_BIN"]
    browser=p.chromium.launch(**args)
    page=browser.new_page(viewport={"width":1280,"height":900},http_credentials=CREDS)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    # Predictable fruit, wire shuffle, and memory sequence; server hatches still random.
    page.add_init_script("Math.random = () => 0.2")
    page.goto(BASE)
    page.locator("[data-game]").first.wait_for()
    assert page.locator("[data-game]").count()==5
    def screenshot(name):
        if os.getenv("CRITTER_SCREENSHOTS"): page.screenshot(path=os.path.join(os.environ["CRITTER_SCREENSHOTS"],name+".png"),full_page=True,animations="disabled")
    screenshot("arcade")
    page.locator("[data-page=hatchery]").click()
    page.locator("[data-action=hatch]").click()
    page.locator(".hatch-result").wait_for()
    screenshot("hatch")
    page.locator("#closeHatch").click()
    page.locator("[data-page=collection]").click()
    assert page.locator(".critter-card").count()==18
    screenshot("dex")
    page.locator("[data-page=arcade]").click()
    def start(name):
        page.locator("[data-game="+name+"]").click()
        page.locator("#startRun").click()
    def score():
        return int(page.locator("#score").inner_text().split(" / ")[0])
    def finish(cleared=False):
        page.locator("#leave").wait_for(timeout=20000)
        result=page.locator("#gameResult").inner_text()
        assert "Starbits" in result,result
        if cleared: assert "Level cleared!" in result,result
        page.locator("#leave").click()
    # Begin a background mission before playing.
    page.locator("[data-page=expedition]").click()
    page.locator("[data-action=dispatch][data-id=meadow]").click()
    page.locator("#missionClock").wait_for()
    assert page.locator("#claimMission").is_disabled()
    page.reload()
    page.locator("[data-page=expedition]").click()
    assert page.locator("#missionClock").is_visible()
    page.locator("[data-page=arcade]").click()
    start("Sky")
    page.locator("#gameControls button").click()
    assert page.locator("#gameControls button").count()==1
    assert "Flap" in page.locator("#gameControls button").inner_text()
    finish()
    print("Sky automatic failure and tap control passed",flush=True)
    start("Stack")
    for layer in range(6):
        if page.locator("#leave").is_visible():break
        page.wait_for_function("""layer=>{const c=document.querySelector('#gameArea canvas');const ctx=c.getContext('2d');const first=y=>{let a=ctx.getImageData(0,y,320,1).data;for(let i=0;i<320;i++)if(a[i*4]===118&&a[i*4+1]===86&&a[i*4+2]===111)return i;return -1000};let y=240-29-(layer+1)*16+1;return Math.abs(first(y)-first(y+16))<=3&&first(y)>=0}""",arg=layer,timeout=5000)
        page.keyboard.press("Space")
        page.wait_for_timeout(50)
    finish(True)
    print("Stack automatic clear passed",flush=True)
    start("Merge")
    canvas=page.locator("#gameArea canvas")
    box=canvas.bounding_box()
    x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/4
    page.mouse.move(x-40,y);page.mouse.down();page.wait_for_timeout(400);page.mouse.move(x,y);page.mouse.up()
    assert "0 in jar" in page.locator("#gameExtra").inner_text()
    for _ in range(8):
        if page.locator("#leave").is_visible():break
        page.mouse.click(x,y)
        page.wait_for_timeout(1100)
    finish(True)
    print("Merge hold, tap and clear passed",flush=True)
    start("Wire")
    canvas=page.locator("#gameArea canvas")
    box=canvas.bounding_box()
    def screen(x,y):return box["x"]+x*box["width"]/320, box["y"]+y*box["height"]/240
    order=[4,2,3,0,1]
    for i,old in enumerate(order):
        if score()>0:break
        a=old*2*math.pi/5;b=(i+.5)*2*math.pi/5
        startx,starty=screen(160+103*math.cos(a),120+83*math.sin(a))
        endx,endy=screen(160+70*math.cos(b),120+54*math.sin(b))
        page.mouse.move(startx,starty);page.mouse.down();page.mouse.move(endx,endy,steps=5);page.mouse.up()
    page.wait_for_function("parseInt(document.querySelector('#score').textContent)>=12",timeout=5000)
    finish(True)
    print("Wire solved",flush=True)
    start("Decode")
    for n in range(1,4):
        page.get_by_text("Your turn! 0 / "+str(n),exact=True).wait_for()
        # Real event path; burst all taps in one browser task, with no debounce delays.
        page.evaluate("""n=>{const b=document.querySelector('[data-pad="0"]');for(let i=0;i<n;i++){b.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerType:'touch',isPrimary:true,bubbles:true,cancelable:true}));b.dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true}))}}""",n)
    finish(True)
    print("Decode fast burst inputs and automatic clear passed",flush=True)
    page.locator("[data-page=expedition]").click()
    page.locator("#claimMission").wait_for()
    page.wait_for_function("!document.querySelector('#claimMission').disabled",timeout=40000)
    page.locator("#claimMission").click()
    page.get_by_text("Expedition loot:",exact=False).first.wait_for()
    page.reload();page.locator("[data-game]").first.wait_for()
    st=page.request.get(BASE+"/api/state").json()["state"]
    assert st["Runs"]==5 and st["Hatches"]==1 and st["Best"]["Wire"]>=12
    assert all(st["Levels"][g]==1 for g in ["Stack","Merge","Wire","Decode"]),st["Levels"]
    assert st["Mission"] is None and st["MissionClears"]["meadow"]==1
    assert page.locator('[data-level="Decode"]').input_value()=="2"
    assert not errors,errors
    phone=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=1,http_credentials=CREDS)
    phone.goto(BASE);phone.locator("[data-game]").first.wait_for()
    assert phone.evaluate("document.documentElement.scrollWidth===innerWidth")
    assert phone.request.get(BASE+"/api/state").json()["state"]["Runs"]==5
    if os.getenv("CRITTER_SCREENSHOTS"):phone.screenshot(path=os.path.join(os.environ["CRITTER_SCREENSHOTS"],"mobile.png"),full_page=True,animations="disabled")
    phone.locator("[data-game=Merge]").tap()
    phone.locator("#startRun").tap()
    phone.locator("#gameArea canvas").tap()
    phone.wait_for_function("document.querySelector('#gameExtra').textContent==='1 in jar'")
    phone.locator("#closeGame").tap()
    phone.locator("[data-page=collection]").tap()
    assert phone.locator(".critter-card").count()==18
    browser.close()
    print("Browser smoke checks passed",flush=True)
