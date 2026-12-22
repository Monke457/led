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
    def finish(name):
        page.get_by_role("button",name=name,exact=True).click()
        page.locator("#leave").wait_for()
        assert "Starbits" in page.locator("#gameResult").inner_text()
        page.locator("#leave").click()
    start("Sky")
    # Test touch/click control and ability to bank a run.
    page.locator("#gameArea canvas").click()
    page.wait_for_timeout(150)
    finish("Finish & save")
    print("Sky finished",flush=True)
    start("Stack")
    # Detect moving block color in canvas and drop precisely over the first block.
    page.wait_for_function("""()=>{const c=document.querySelector('#gameArea canvas');const a=c.getContext('2d').getImageData(0,196,320,1).data;let x=-1;for(let i=0;i<320;i++)if(a[i*4]===118&&a[i*4+1]===86&&a[i*4+2]===111){x=i;break}return x>=98&&x<=112}""", timeout=5000)
    page.keyboard.press("Space")
    page.wait_for_timeout(50)
    assert int(page.locator("#score").inner_text())>=3
    finish("Finish & save")
    print("Stack scored",flush=True)
    start("Merge")
    canvas=page.locator("#gameArea canvas")
    box=canvas.bounding_box()
    canvas.click(position={"x":box["width"]/2,"y":box["height"]/4})
    page.wait_for_timeout(1300)
    canvas.click(position={"x":box["width"]/2,"y":box["height"]/4})
    page.wait_for_function("Number(document.querySelector('#score').textContent)>0",timeout=8000)
    finish("Finish & save")
    print("Merge scored",flush=True)
    start("Wire")
    canvas=page.locator("#gameArea canvas")
    box=canvas.bounding_box()
    def screen(x,y):return box["x"]+x*box["width"]/320, box["y"]+y*box["height"]/240
    order=[4,2,3,0,1]
    for i,old in enumerate(order):
        if int(page.locator("#score").inner_text())>0:break
        a=old*2*math.pi/5;b=(i+.5)*2*math.pi/5
        startx,starty=screen(160+103*math.cos(a),120+83*math.sin(a))
        endx,endy=screen(160+70*math.cos(b),120+54*math.sin(b))
        page.mouse.move(startx,starty);page.mouse.down();page.mouse.move(endx,endy,steps=5);page.mouse.up()
    page.wait_for_function("Number(document.querySelector('#score').textContent)>=12",timeout=5000)
    finish("Finish run")
    print("Wire solved",flush=True)
    start("Decode")
    page.get_by_text("Your turn! 0 / 1",exact=True).wait_for()
    page.locator("[data-pad='0']").click()
    page.wait_for_function("Number(document.querySelector('#score').textContent)>=4")
    finish("Finish & save")
    print("Decode scored",flush=True)
    page.reload();page.locator("[data-game]").first.wait_for()
    st=page.request.get(BASE+"/api/state").json()["state"]
    assert st["Runs"]==5 and st["Hatches"]==1 and st["Best"]["Wire"]>=12
    assert not errors,errors
    phone=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,device_scale_factor=1,http_credentials=CREDS)
    phone.goto(BASE);phone.locator("[data-game]").first.wait_for()
    assert phone.evaluate("document.documentElement.scrollWidth===innerWidth")
    assert phone.request.get(BASE+"/api/state").json()["state"]["Runs"]==5
    if os.getenv("CRITTER_SCREENSHOTS"):phone.screenshot(path=os.path.join(os.environ["CRITTER_SCREENSHOTS"],"mobile.png"),full_page=True,animations="disabled")
    phone.locator("[data-page=collection]").tap()
    assert phone.locator(".critter-card").count()==18
    browser.close()
    print("Browser smoke checks passed",flush=True)
