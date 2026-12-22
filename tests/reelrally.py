"""Run with Playwright and Chromium with BREADWALL_PLAYER_PASSWORD set and Reel Rally running."""
import os
from playwright.sync_api import sync_playwright

url = os.getenv('RALLY_URL', 'http://localhost:8091/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    context = browser.new_context(http_credentials={"username": "player", "password": os.environ["BREADWALL_PLAYER_PASSWORD"]})
    p = context.new_page()
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.goto(url)
    p.wait_for_function('buttons.length > 2')
    p.keyboard.press('t')
    p.wait_for_function('mode==="test"')
    p.keyboard.press('Escape')
    p.wait_for_function('mode==="menu"')
    laptop = context.new_page()
    laptop.goto(url+'?relay')
    laptop.wait_for_function('info==="Sending to TV"')
    laptop.keyboard.down('Enter')
    p.wait_for_function('mode==="race"', timeout=4000)
    laptop.keyboard.up('Enter')
    for key in ['w','ArrowUp','i']:
        laptop.keyboard.down(key)
    p.wait_for_function('remote.join()==="1,1,1"', timeout=4000)
    laptop.close()
    p.bring_to_front()
    results=p.evaluate('''()=>maps.map((_,i)=>{
        map=i;begin();for(let j=0;j<18600&&mode==='race';j++)step(1/120,[1,1,1])
        racers.forEach(lane)
        return racers.map(p=>Math.round(p.finish))
    })''')
    print('Finish times', results)
    assert all(t>0 for race in results for t in race)
    assert p.evaluate('''()=>{
        grid=0;map=0;begin();clock=1;let p=racers[0];p.v=452
        for(let j=0;j<113;j++)step(1/120,[j<86?25:1,0,0])
        return p.boost>0&&!p.air
    }''')
    assert p.evaluate('''()=>{
        begin();clock=1;let [p,q]=racers;p.x=q.x;p.air=true;p.y=132;p.vy=300
        for(let j=0;j<6;j++)step(1/120,[0,0,0])
        return q.stun>0&&p.vy<0
    }''')
    assert p.evaluate('''()=>{
        begin();clock=1;let p=racers[0];p.x=1150;p.v=452;p.y=height(p.x)
        for(let j=0;j<100;j++)step(1/120,[j===0?17:1,0,0])
        return p.bridge
    }''')
    assert p.evaluate("""()=>{
        begin();clock=1;let p=racers[0];p.x=gaps[0][0]+2;p.air=true;p.y=190
        for(let j=0;j<75;j++)step(1/120,[0,0,0])
        return !p.air && p.x>gaps[0][1] && p.safe>0
    }""")
    assert p.evaluate("""()=>{
        navigator.getGamepads=()=>[7,6,0].map(n=>({id:"mock",axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:n===i,value:n===i?1:0}))}))
        heard=-1000;return read(performance.now()).join()==="1,2,16"
    }""")
    assert not errors, errors
    print("Relay, races, flip, stomp and shortcut passed.")
