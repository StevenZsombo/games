const W = 1000
const H = 1000
const sm = new ShaderManager(W, H)
const gl = sm.gl



let texSwap1 = sm.createTexture(W, H, "small")
let texSwap2 = sm.createTexture(W, H, "small")


config = {
    BRUSHSIZE: 10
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
${Object.keys(config).map(k => `uniform float u${k};`).join("\n")}
layout(location=0) out vec4 outState;
void main(){
    int neighbours = 0;
    int x = int(gl_FragCoord.x);
    int y = int(gl_FragCoord.y);
    vec4 me = texelFetch(uState,ivec2(x,y),0);
    if (uMouse.z == 1.0 && 
        abs((uMouse.xy-gl_FragCoord.xy).x) < uBRUSHSIZE &&
        abs((uMouse.xy-gl_FragCoord.xy).y) < uBRUSHSIZE
        ){outState = vec4(me.xyz, 1.0); return;}
    float alive = me.w;
    float surviving = 0.0;
    ${(() => {
        const v = [-1, 0, 1].flatMap((x, _, a) => a.map(y => [x, y])).filter(x => x[0] || x[1])
        return v.map(([i, j]) => `if (x+${i} >=0 && x+${i} < ${W} && y+${j} >= 0 && y+${j} < ${H}) {
        if(texelFetch(uState, ivec2(x+${i},y+${j}),0).w > 0.0){ neighbours += 1; }}
    `).join("")
    })()}
    if (neighbours == 2) { surviving = alive; }
    if (neighbours == 3) { surviving = 1.0; }
    outState = vec4(me.xyz,surviving);
}
    `,
    {
        names: ["uState"],
        uniforms: {
            ...Object.fromEntries(Object.keys(config).map(k => [`u${k}`, (gl, loc) => gl.uniform1f(loc, config[k])])),

            uMouse: (gl, loc) => gl.uniform3f(loc, mouser.x, (H - 1 - mouser.y), mouser.held)
        }
    }
)


const drawP = sm.linkQuad(
    `
precision mediump float;
layout(location=0) in vec2 pos;
void main(){
    gl_Position = vec4(pos.x,pos.y,0.0,1.0);
}

`,
    `
precision mediump float;
uniform sampler2D uState;
${Object.keys(config).map(k => `uniform float u${k};`).join("\n")}
uniform float uzoom;
uniform vec2 utrans;
out vec4 color;
void main(){
    vec2 uv = gl_FragCoord.xy / uzoom + utrans;
    vec4 me = texelFetch(uState,ivec2(uv),0);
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



sm.run_more = () => {
    moveP.run([texSwap1], [texSwap2]);
    [texSwap1, texSwap2] = [texSwap2, texSwap1]
    drawP.run([texSwap1])
}


// document.body.appendChild(sm.canvas) //put below
document.body.style.backgroundColor = "lightgray"
sm.canvas.style.backgroundColor = "white"

let frameData = []
let framerate = () => frameData.reduce((s, t) => s + 1 / t, 0) / frameData.length
let dt
let lastTime = performance.now()
const gameloop = () => {
    dt = (performance.now() - lastTime) / 1000
    lastTime = performance.now()
    frameData.push(dt)
    if (frameData.length > 60) frameData.shift()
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
const configSliders = Object.keys(config)
    .map((k) => {
        const label = document.createElement("label")
        const setText = () =>
            label.textContent = `${k} = ${config[k]}`
        setText()
        const inp = document.createElement("input")
        inp.type = "range"
        inp.obj = { setText, k }
        inp.min = 0
        inp.max = 200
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