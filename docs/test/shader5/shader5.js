const PARTICLES_CAP = 10_000
let particlesCount = PARTICLES_CAP
let W = 600
let H = 600
let PUSH_DISTANCE = 50
let CONNECT_DISTANCE = 20
let mX, mY

let particles =
    new Float32Array(
        Array.from({ length: PARTICLES_CAP }, _ =>
            [Math.random() * W, Math.random() * H,
            100 * (Math.random() - 0.5),
            100 * (Math.random() - 0.5)]) //x,y,vx,vy
            .flat()
    )

const SS = new ShaderStuff(PARTICLES_CAP, W, H, PARTICLES_CAP)
const gl = SS.gl
SS.feed(particles)
document.body.appendChild(SS.canvas)
SS.canvas.style.background = "gray"
SS.canvas.addEventListener("mousemove", (ev) => {
    mX = ev.offsetX
    mY = ev.offsetY
})

const moveP = SS.linkProgram(
    `precision highp float;
    layout(location = 0) in vec2 aPosition;
    void main(){
    gl_Position = vec4(aPosition,0.0,1.0);
    }`,
    `precision highp float;
    uniform sampler2D uState;
    uniform float uDt;
    uniform int uCount;
    uniform vec2 uMouse;
    layout(location = 0) out vec4 outState;
    layout(location = 1) out vec4 outWriteOnly;
    void main(){
    int i = int(gl_FragCoord.x);
    vec4 s = texelFetch(uState, ivec2(i,0),0);
    if (i < uCount){
    vec4 pos = vec4(s.x + s.z*uDt,s.y+s.w*uDt,s.z,s.w);
    float dist = distance(uMouse,pos.xy);
    if (dist < ${PUSH_DISTANCE.toFixed(1)}){
        pos.xy -= (uMouse-pos.xy)/dist * ${PUSH_DISTANCE.toFixed(1)};
    }
    if (pos.x < 0.0) {pos.x = ${W.toFixed(1)};}
    if (pos.x >${W.toFixed(1)}) {pos.x = 0.0;}
    if (pos.y < 0.0) {pos.y = ${H.toFixed(1)};}
    if (pos.y >${H.toFixed(1)}) {pos.y = 0.0;}
    outState = pos;
    }
    else {outState = s;}
    outWriteOnly=vec4(0.0);
    }`
    , () => {
        gl.uniform1i(uCount, particlesCount)
        gl.uniform2f(uMouse, mX, mY)
    }
)
const uCount = gl.getUniformLocation(moveP, "uCount")
const uMouse = gl.getUniformLocation(moveP, "uMouse")
SS.updatePrograms.push(moveP)

const drawP = SS.linkProgram(
    `precision highp float;
    uniform sampler2D uState;
    uniform int uCount;
    void main(){
    vec4 s = texelFetch(uState,ivec2(gl_VertexID,0),0);
    vec4 pos = vec4(s.x/${W.toFixed(1)}*2.0-1.0,1.0-2.0/${H.toFixed(1)}*s.y,0.0,1.0);
    gl_PointSize = 3.0;
    if (gl_VertexID >= uCount){pos.x = -100.0;}
    gl_Position = pos;
    }`,
    `precision highp float;
    out vec4 outColor;
    void main(){
    outColor = vec4(1.0,0.0,0.0,1.0);
    }`,
    () => gl.uniform1i(uCountD, particlesCount)
)
const uCountD = gl.getUniformLocation(drawP, "uCount")
SS.drawPointsPrograms.push(drawP)




const lineP = SS.linkProgram(
    ``,
    ``,
    () => {

    }
)
SS.drawLinesPrograms.push(lineP)













let lastTime = performance.now()
const gameloop = () => {
    SS.update((performance.now() - lastTime) / 1000)
    SS.draw()
    lastTime = performance.now()
    requestAnimationFrame(gameloop)
}
gameloop()