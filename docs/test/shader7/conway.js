"use strict"
const searchParams = location.search.slice(1).split("_").map(Number)
const W = searchParams[0] || 500
const H = searchParams[1] || 500
const sm = new ShaderManager(W, H)
const gl = sm.gl
sm.BGCOLOR = [0, 0, .2, 1]



let texSwap1 = sm.createTexture(W, H, "small")
let texSwap2 = sm.createTexture(W, H, "small")


const config = {
    BRUSHSIZE: 10,
    FRAMES_PER_CYCLE: 1,
}

//#region mouser
// drag + zoom (replaces the mouser listeners)
let trans = [0, 0]
let zoom = 1
const mouser = {
    x: 0, y: 0, held: 0,
    dragging: 0, lastX: 0, lastY: 0,
    setXY(x, y) { this.x = x; this.y = y },
    getXY() { return [this.x, this.y] }
}

const startDrag = ev => {
    mouser.held = 1
    mouser.dragging = 1
    mouser.setXY(ev.offsetX, ev.offsetY)
    mouser.lastX = ev.offsetX
    mouser.lastY = ev.offsetY
    ev.preventDefault()
}
const endDrag = _ => { mouser.held = 0; mouser.dragging = 0 }

sm.canvas.addEventListener("pointerdown", startDrag)
sm.canvas.addEventListener("pointerup", endDrag)
sm.canvas.addEventListener("pointercancel", endDrag)
sm.canvas.addEventListener("pointermove", ev => {
    mouser.setXY(ev.offsetX, ev.offsetY)
    if (mouser.dragging) {
        // screen px → texture px (divide by zoom), then translate the visible region.
        // drag right (dx>0) → look left (trans.x--); drag down (dy>0) → look "down" in
        // the texture (trans.y++), so content follows the cursor.
        trans[0] -= (ev.offsetX - mouser.lastX) / zoom
        trans[1] += (ev.offsetY - mouser.lastY) / zoom
        mouser.lastX = ev.offsetX
        mouser.lastY = ev.offsetY
    }
})
sm.canvas.addEventListener("wheel", ev => {
    ev.preventDefault()
    const mx = ev.offsetX, my = ev.offsetY
    const oldZoom = zoom
    zoom = Math.max(0.05, Math.min(50, zoom * Math.exp(-ev.deltaY * 0.001)))
    // keep the texture point under the cursor fixed: uv = pixel/zoom + trans
    const inv = 1 / oldZoom - 1 / zoom
    trans[0] += mx * inv
    trans[1] += (H - my) * inv   // gl_FragCoord.y is bottom-up, offsetY is top-down
}, { passive: false })
//#endregion

const keys = {}
document.onkeydown = ev => keys[ev.key.toLowerCase()] = true
document.onkeyup = ev => keys[ev.key.toLowerCase()] = false

const moveP = sm.linkQuad(
    `
precision mediump float;
layout(location=0) in vec2 pos;
void main(){
    gl_Position = vec4(pos,0.0,1.0);
}

`,
    `
precision mediump float;
uniform sampler2D uState;
uniform vec3 uMouse;
uniform vec2 utrans;
uniform float uzoom;
${Object.keys(config).map(k => `uniform float u${k};`).join("\n")}
layout(location=0) out vec4 outState;
void main(){
    int neighbours = 0;
    int x = int(gl_FragCoord.x);
    int y = int(gl_FragCoord.y);
    vec4 me = texelFetch(uState,ivec2(x,y),0);
    if (uMouse.z == 1.0){ 
    vec2 where = uMouse.xy/uzoom+utrans;
        if(abs((where-gl_FragCoord.xy).x) < uBRUSHSIZE &&
            abs((where-gl_FragCoord.xy).y) < uBRUSHSIZE
        ){
            outState = vec4(me.xyz, 1.0); return;
        }
    }
    float alive = me.w;
    float surviving = 0.0;
    ${(() => {
        const v = [-1, 0, 1].flatMap((x, _, a) => a.map(y => [x, y])).filter(x => x[0] || x[1])
        return v.map(([i, j]) => `if (x+${i} >=0 && x+${i} < ${W} && y+${j} >= 0 && y+${j} < ${H}) {
        if(texelFetch(uState, ivec2(x+${i},y+${j}),0).w > 0.0){ neighbours += 1; }}
    `).join("")
    })()}
    if (neighbours == 2) { surviving = alive; }
    else if (neighbours == 3) { surviving = 1.0; }
    else {surviving = 0.0;}
    outState = vec4(me.xyz,surviving);
}
    `,
    {
        names: ["uState"],
        uniforms: {
            ...Object.fromEntries(Object.keys(config).map(k => [`u${k}`, (gl, loc) => gl.uniform1f(loc, config[k])])),

            uMouse: (gl, loc) => gl.uniform3f(loc, mouser.x, (H - 1 - mouser.y),
                +keys.a //whether a is held
            ),
            uzoom: (gl, loc) => gl.uniform1f(loc, zoom),
            utrans: (gl, loc) => gl.uniform2f(loc, ...trans),
        }
    }
)


const drawP = sm.linkQuad(
    `
precision highp float;
layout(location=0) in vec2 pos;
out vec2 texCoord;
uniform float uzoom;
uniform vec2 utrans;
void main(){
    texCoord = (pos+1.0)/2.0 * vec2(${W},${H});
    vec2 screen = (texCoord - utrans) * uzoom;
    gl_Position = vec4((screen / vec2(${W},${H}))*2.0 - 1.0,0.0,1.0);
}

`,
    `
precision highp float;
uniform sampler2D uState;
${Object.keys(config).map(k => `uniform float u${k};`).join("\n")}
out vec4 color;
in vec2 texCoord;
void main(){
    vec4 me = texelFetch(uState,ivec2(texCoord),0);
    color = me;
}

    `,
    {
        names: ["uState"],
        uniforms: {
            ...Object.fromEntries(Object.keys(config).map(k => [`u${k}`, (gl, loc) => gl.uniform1f(loc, config[k])])),
            uzoom: (gl, loc) => gl.uniform1f(loc, zoom),
            utrans: (gl, loc) => gl.uniform2f(loc, ...trans)
        }
    }
)


let skip = 0
sm.run_more = () => {
    skip++
    if (skip >= config.FRAMES_PER_CYCLE) {
        moveP.run([texSwap1], [texSwap2]);
        [texSwap1, texSwap2] = [texSwap2, texSwap1]
        skip = 0
    }
    drawP.run([texSwap1])
}


// document.body.appendChild(sm.canvas) //put below
document.body.style.backgroundColor = "lightgray"
sm.canvas.style.backgroundColor = "white"

let frameData = []
let framerate = () => frameData.reduce((s, t) => s + 1 / t, 0) / frameData.length
const frLab = document.createElement("label")
let dt
let lastTime = performance.now()
const gameloop = () => {
    dt = (performance.now() - lastTime) / 1000
    lastTime = performance.now()
    frameData.push(dt)
    if (frameData.length > 60) frameData.shift()
    frLab && (frLab.textContent = `Framerate: ${framerate().toFixed(1)}`)
    if (dt > .03) dt = .03
    sm.run()

    requestAnimationFrame(gameloop)
}

gameloop()

const pageDiv = document.createElement("div")
pageDiv.style.display = "flex"
document.body.appendChild(pageDiv)
const left = document.createElement("div")
const right = document.createElement("div")
pageDiv.appendChild(left)
left.appendChild(sm.canvas)
pageDiv.appendChild(right)
right.style.display = "flex"
right.style.flexDirection = "column"
const searchButton = document.createElement("button")
searchButton.textContent = `W = ${W}, H = ${H}`
searchButton.onclick = () => location.search = prompt("Input desired width_height exactly in that format:", `${W}_${H}`)
right.appendChild(searchButton)
right.appendChild(frLab)
const configSliders = Object.keys(config)
    .map((k) => {
        const label = document.createElement("label")
        const setText = () =>
            label.textContent = `${k} = ${config[k]}`
        setText()
        const inp = document.createElement("input")
        inp.type = "range"
        inp.obj = { setText, k }
        if (k == "FRAMES_PER_CYCLE") {
            inp.min = 1
            inp.max = 60
        } if (k == "BRUSHSIZE") {
            inp.min = 1
            inp.max = 100
        }

        inp.oninput = () => {
            config[k] = +inp.value
            refreshSliders()
        }

        right.appendChild(label)
        right.appendChild(inp)

        return inp
    })
const refreshSliders = () => {
    configSliders?.forEach(x => {
        x.obj.setText()
        x.value = config[x.obj.k]
    })
}
refreshSliders()