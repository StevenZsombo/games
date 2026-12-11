const ROW_SIZE = +prompt("ROWSIZE", 500) // 15000 //for dedicated GPU
const COL_SIZE = ROW_SIZE
const cfg = [0, 0, 1, 1]
let particlesCount = ROW_SIZE * COL_SIZE
let W = 600
let H = 600
let PUSH_DISTANCE = 50
let CONNECT_DISTANCE = 100
let mX, mY

/*let particles =
    new Float32Array(
        Array.from({ length: ROW_SIZE * COL_SIZE }, _ =>
            [Math.random() * W, Math.random() * H,
            100 * (Math.random() - 0.5),
            100 * (Math.random() - 0.5)]) //x,y,vx,vy
            .flat()
    )
*/
const sm = new ShaderManager(W, H)
const gl = sm.gl
const pp = sm.createPingpong("pp", ROW_SIZE, COL_SIZE)
// pp.write(particles)
for (let j = 0; j < COL_SIZE; j++) {
    pp.write(
        new Float32Array(
            Array.from({ length: ROW_SIZE }, _ =>
                [Math.random() * W, Math.random() * H,
                100 * (Math.random() - 0.5),
                100 * (Math.random() - 0.5)]) //x,y,vx,vy
                .flat()
        ), 0, j, ROW_SIZE, 1

    )
}
document.body.appendChild(sm.canvas)
// SS.canvas.style.background = "gray"
sm.canvas.addEventListener("mousemove", (ev) => {
    mX = ev.offsetX
    mY = ev.offsetY
})

const moveP = sm.linkProgram(
    `precision highp float;
    layout(location = 0) in vec2 pos;
    uniform vec4 config;
    void main(){ gl_Position = vec4( (pos-config.xy)*config.zw ,0.0,1.0); }`,
    `precision highp float;
    uniform sampler2D uState;
    uniform float uDt;
    uniform int uCount;
    uniform vec2 uMouse;
    layout(location = 0) out vec4 outState;
    layout(location = 1) out vec4 outWriteOnly;
    vec4 tf(int k){ return texelFetch(uState, ivec2(k % ${ROW_SIZE}, k / ${ROW_SIZE}),0); }
    void main(){
    int i = int(gl_FragCoord.y) * ${ROW_SIZE} + int(gl_FragCoord.x);
    vec4 s = tf(i);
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
    }`,
    {
        in: [pp],
        out: [pp],
        names: ["uState"],
        mode: "quad",
        uniforms: {
            uMouse: (gl, loc) => { gl.uniform2f(loc, mX, mY) },
            uCount: (gl, loc) => { gl.uniform1i(loc, particlesCount) },
            config: (gl, loc) => gl.uniform4f(loc, ...cfg)
        },
    }
)



const drawP = sm.linkProgram(
    `precision highp float;
    uniform sampler2D uState;
    uniform int uCount;
    void main(){
    vec4 s = texelFetch(uState,ivec2(gl_VertexID % ${ROW_SIZE} ,gl_VertexID / ${ROW_SIZE}),0);
    vec4 pos = ${ShaderSnippets.posWH("s.xy", W, H)}
    // vec4 pos = vec4(s.x/${W.toFixed(1)}*2.0-1.0,1.0-2.0/${H.toFixed(1)}*s.y,0.0,1.0);
    gl_PointSize = 3.0;
    if (gl_VertexID >= uCount){pos.x = -100.0;}
    gl_Position = pos;
    }`,
    `precision highp float;
    out vec4 outColor;
    void main(){
    outColor = vec4(1.0,0.0,0.0,1.0);
    }`,
    {
        in: [pp],
        //no out- it's canvas!,
        names: ["uState"],
        mode: "points",
        uniforms: { uCount: (gl, loc) => gl.uniform1i(loc, particlesCount) }
    }
)

/*
const lp2 = sm.linkProgram(
    `precision highp float;
    uniform sampler2D uState;
    uniform int uCount;
    void main() {
        int i = gl_InstanceID / 4;
        int which = gl_InstanceID % 4;

        vec4 s = texelFetch(uState, ivec2(i % ${ROW_SIZE},  i / ${ROW_SIZE}), 0);
        vec4 d = vec4(1e9);
        vec4 x = vec4(0.0);
        vec4 y = vec4(0.0);

        for (int k = i+1; k < uCount; k++) {
            // if (k == i) continue;
            vec2 t = texelFetch(uState, ivec2(k % ${ROW_SIZE},  k / ${ROW_SIZE}), 0).xy;
            float dist = distance(s.xy, t);
            if (dist < d.x) {
                d.yzw = d.xyz;
                x.yzw = x.xyz;
                y.yzw = y.xyz;
                d.x = dist;
                x.x = t.x;
                y.x = t.y;
            } else if (dist < d.y) {
                d.zw = d.yz;
                x.zw = x.yz;
                y.zw = y.yz;
                d.y = dist;
                x.y = t.x;
                y.y = t.y;
            } else if (dist < d.z) {
                d.w = d.z;
                x.w = x.z;
                y.w = y.z;
                d.z = dist;
                x.z = t.x;
                y.z = t.y;
            } else if (dist < d.w) {
                d.w = dist;
                x.w = t.x;
                y.w = t.y;
            }
        }

        // which slot's distance and position
        float slotDist = d[which];
        vec2  slotPos = vec2(x[which], y[which]);

        vec2 pixel = (gl_VertexID == 0) ? s.xy : slotPos;
        if (slotDist > ${CONNECT_DISTANCE.toFixed(1)}) {
            pixel = vec2(-100.0, -100.0);
        }

        pixel /= vec2(${W.toFixed(1)}, ${H.toFixed(1)});
        pixel *= 2.0;
        pixel -= 1.0;
        pixel.y *= -1.0;
        gl_Position = vec4(pixel, 0.0, 1.0);
    }


`,
    `
    precision highp float;
    out vec4 outColor;
void main(){ outColor = vec4(1.0, 0.0, 0.0, 1.0); } `,
    {
        in: [pp],
        //no out,
        names: ["uState"],
        mode: "lines",
        uniforms: { uCount: (gl, loc) => gl.uniform1i(loc, particlesCount) },
        setup: function () { this.count = particlesCount * 4 }
    }
)
*/



let lastTime = performance.now()
let dt
const gameloop = () => {
    dt = (performance.now() - lastTime) / 1000
    sm.run(dt)
    lastTime = performance.now()
    requestAnimationFrame(gameloop)
}
gameloop()