const PARTICLES_PER_COLOR = 1000
let W = 700
let H = 700
const MAX_DIST = 100
const MIN_DIST = 0


const sm = new ShaderManager(W, H)
const gl = sm.gl
document.body.appendChild(sm.canvas)


const colors = ["red", "green", "blue"]
const RGB = colors.map(x => MM.namedColorToRGB(x))

const particles = colors.map(_ => new Float32Array(
    Array(PARTICLES_PER_COLOR).flatMap(i => [
        Math.random() * W, Math.random() * H,
        Math.random() - 0.5,
        Math.random() - 0.5,
    ])
))

const forces = colors.map(_ => colors.map(_ => 0))


const pp = sm.createPingpong("pp", W, H)

const moveP = sm.linkProgram(
    ``,
    ``,
    {
        mode: "quad",
        in: [pp],
        out: [pp],

    }
)



let lastTime = performance.now()
let dt
const gameloop = () => {
    dt = (performance.now() - lastTime) / 1000
    if (dt > 17) dt = 17
    sm.run(dt)
    lastTime = performance.now()
    requestAnimationFrame(gameloop)
}
gameloop()