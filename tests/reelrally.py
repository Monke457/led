"""Run with Playwright and Chromium with BREADWALL_PLAYER_PASSWORD set and Sloppy Jalopy running."""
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
    assert p.title().startswith('Sloppy Jalopy!')
    p.mouse.click(640, 95)
    p.wait_for_function('ready() && song === garageTheme', timeout=3000)
    p.evaluate('window.meter=audio.createAnalyser();band.connect(meter)')
    p.wait_for_function("""()=>{let data=new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(data);return data.some(x=>Math.abs(x)>.003)}""",timeout=3000)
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
        return q.stun>0&&p.vy<0&&!p.stun&&p.safe>0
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
    assert p.evaluate("""()=>{
        let v=0
        for(let i=0;i<400;i++)v=speed(v,1,true,0,1/120)
        let coast=speed(v,1,false,0,1/120)
        if(v>716||v<715||v-coast>3)return false
        for(let i=0;i<120;i++)coast=speed(coast,1,false,0,1/120)
        return coast>530 && coast<560 && speed(440,1,0,0,.01)-440<speed(0,1,0,0,.01)
    }""")
    assert p.evaluate("""()=>{
        map=4;begin();clock=1;let p=racers[0],seen=false
        for(let i=0;i<550;i++){
            step(1/120,[1,0,0])
            if(p.loop && Math.cos(pose(p)[2])<-.97)seen=true
        }
        return seen&&!p.loop&&p.x>loops[0].x+loops[0].span
    }""")
    assert p.evaluate("""()=>{
        map=3;begin();clock=1;let p=racers[0],lift=bridges.find(b=>b.kind==='lift')
        p.bridge=lift;p.x=lift.a+100;p.y=lift.y
        for(let i=0;i<60;i++)step(1/120,[0,0,0])
        return p.y===lift.y && Math.abs(lift.y-lift.base)>1
    }""")
    assert p.evaluate("""()=>{
        map=0;begin();clock=1;let [p,q]=racers
        p.x=220;p.y=156;p.air=true;p.vy=-200;p.a=Math.PI;q.x=268
        step(1/120,[0,0,0])
        return q.stun>0&&!p.stun&&p.vy<0&&p.a===0
    }""")
    assert p.evaluate("""()=>{
        begin();clock=1;let p=racers[0],target=things.find(o=>o.type==="hazard")
        p.x=target.x;p.y=height(p.x)-36;p.air=true;p.vy=300
        step(1/120,[0,0,0])
        return target.used[p.i]&&!p.stun&&p.vy<0
    }""")
    assert p.evaluate("""()=>{
        begin();clock=1;let p=racers[0];p.x=190;p.y=80;p.air=true
        for(let id of [1,3]){
            p.item=id;use(p);let s=shots.pop()
            if(s.y!==53)return false
            moveShot(s,1/120)
            if(Math.abs(s.y-53)>1)return false
            for(let i=0;i<35;i++)moveShot(s,1/120)
            if(s.y<=53||s.y>=140)return false
            for(let i=0;i<60;i++)moveShot(s,1/120)
            if(Math.abs(s.y-height(s.x)+(id===1?27:19))>1)return false
        }
        return true
    }""")
    assert p.evaluate("""()=>{
        begin();clock=1;let [p,q]=racers
        p.x=100;p.y=80;p.air=true;p.item=1
        q.x=227;q.y=80;q.air=true
        for(let i=0;i<12;i++)step(1/120,[32,0,0])
        return q.stun>0&&!p.stun&&!shots.length
    }""")
    # Measure the music bus separately from the engines and effects.
    p.mouse.click(5,5)
    p.wait_for_function("ready()", timeout=3000)
    for i in range(5):
        p.evaluate("""i=>{map=i;begin();clock=1;paused=false;mixer()
            window.meter=audio.createAnalyser();band.connect(meter)}""",i)
        p.wait_for_function("""()=>{let data=new Float32Array(meter.fftSize)
            meter.getFloatTimeDomainData(data);return data.some(x=>Math.abs(x)>.003)}""",timeout=3000)
    assert not errors, errors
    print("Relay, races, stunts, recovery, pad mapping, speed, loop, lift title music, aerial combat, projectiles and five scores passed.")
