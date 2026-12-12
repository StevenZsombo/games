const searchParams = Object.fromEntries(
    location.search.slice(1).split(",").map(x => x.split("=")).map(x => [x[0], +x[1]])
)
const PARTICLES_PER_COLOR = searchParams.count || 500
let W = searchParams.width || 700
let H = searchParams.height || 700
const extras = []

const config =
{
    MAX_DIST: 50,
    MIN_DIST: 0,
    BRAKE: 0.8,
    MAX_FORCE: 100,
    MIN_VELOCITY: 0,
    SLIDER_EDGES: 100,
    ACTIVE_PARTICLES_EACH_COLOR: PARTICLES_PER_COLOR,
    MOUSE_RADIUS: 50,
    FORMULA: 2,
    BOUNDARY: 2,
}
const configFormulaOptions = {
    2: "F=1/r [inverse to distance]",
    1: "F=1 [move towards]",
    3: "F=1/(r^2) [gravity]",
    4: "F=1/(r^3)",
    5: "F=1/sqrt(r)",
    6: "F=1/(r*sqrt(r))",
}
const configBoundaryOptions = {
    1: "stop",
    2: "bounce back",
    3: "wrap around",
    4: "allowed to leave"
}


const sm = new ShaderManager(W, H)
const gl = sm.gl
sm.clearColor = [0.15, 0.15, 0.15, 1.0]

const mouser = {
    x: 0, y: 0, held: 0,
    setXY(x, y) { this.x = x; this.y = y },
    getXY() { return [this.x, this.y] }
}
sm.canvas.addEventListener("pointerdown", ev => { mouser.held = true; mouser.setXY(ev.offsetX, ev.offsetY); ev.preventDefault() })
sm.canvas.addEventListener("pointerup", _ => { mouser.held = false })
sm.canvas.addEventListener("pointermove", ev => { mouser.setXY(ev.offsetX, ev.offsetY) })
sm.canvas.addEventListener("pointercancel", _ => { mouser.held = false })



const colors =
    ["red", "green", "blue", "purple", "orange", "pink", "white", "yellow", "cyan", "darkgreen"]
        .slice(0, searchParams.colors || 3)
if (searchParams.colors && colors.length < searchParams.colors) {
    while (colors.length < searchParams.colors)
        colors.push([[0, 0, 0]
            .map(_ => MM.randomInt(100, 200))]
            .map(([r, g, b]) => `rgb(${r},${g},${b})`))
}
const RGB = colors.map(x => MM.namedColorToRGB(x))



const attractions =
    location.hash.length > 1 ?
        JSON.parse(decodeURIComponent(location.hash.slice(1)))[0] :
        colors.map(_ => colors.map(_ =>
            0
            // MM.randomInt(-SLIDER_EDGES / 2, SLIDER_EDGES / 2)
        ))

if (location.hash.length > 1)
    Object.assign(config, JSON.parse(decodeURIComponent(location.hash.slice(1)))[1])
const textures = colors.map(x => sm.createTexture(PARTICLES_PER_COLOR))
const textures2 = colors.map(x => sm.createTexture(PARTICLES_PER_COLOR))
const randomizeParticles = () => {
    const particles = colors.map(_ => new Float32Array(
        Array(PARTICLES_PER_COLOR).fill().flatMap(_ => [
            Math.random() * W, Math.random() * H,
            ...[0, 0].map(_ => Math.random() - 0.5).map(x => x * 1000)
        ])
    ))
    textures.forEach((x, i) => x.write(particles[i]))
    textures2.forEach((x, i) => x.write(particles[i]))
}
randomizeParticles()
const movePrograms = colors.flatMap((a, i) => {
    return colors.map((b, j) => {
        const p = sm.linkProgram(
            ShaderManager.Snippets.quad_VS_nothing(true),
            `
        ${ShaderManager.Snippets.precision(true)}
        uniform sampler2D cat;
        uniform sampler2D dog;
        uniform float uDt;
        uniform float coeff;
        uniform vec3 mouseData;

        ${Object.keys(config).map(k => `uniform float uuu${k};`).join("\n")}

        layout(location = 0) out vec4 catOut; //cat chases dog, oddly. whatever. kinda funny.
        void main(){
            int i = int(gl_FragCoord.x);
            vec4 catData = ${ShaderManager.Snippets.tf("cat", "i")};
            int cap = int(uuuACTIVE_PARTICLES_EACH_COLOR);
            if (i >= cap) {
                catOut = catData;
                return;
            }
            if (mouseData.z == 1.0){
                vec2 ddd = mouseData.xy - catData.xy;
                float distSquareFromMouse = dot(ddd,ddd);
                if (distSquareFromMouse < uuuMOUSE_RADIUS * uuuMOUSE_RADIUS){
                    catData.xy += catData.zw * uDt;
                    catData.xy = mouseData.xy + normalize(ddd)*uuuMOUSE_RADIUS;
                    catOut = catData;
                    return;
                }
            }
            vec2 force = vec2(0.0);
     
            for (int j = 0; j < ${PARTICLES_PER_COLOR} && j < cap; j++){ //add forces
                vec4 dogData = ${ShaderManager.Snippets.tf("dog", "j")};
                vec2 diff = dogData.xy - catData.xy;
                if (abs(diff.x) > uuuMAX_DIST || abs(diff.y) > uuuMAX_DIST) {continue;}
                float dist = length(diff);
                if (dist > uuuMAX_DIST || dist <= uuuMIN_DIST) {continue;}
                // force += diff * coeff / dist / dist ;
                force +=
                    uuuFORMULA == 1.0 ? coeff * diff / dist :
                    uuuFORMULA == 2.0 ? coeff * diff / dist / dist :
                    uuuFORMULA == 3.0 ? coeff * diff / dist / dist / dist :
                    uuuFORMULA == 4.0 ? coeff * diff / dist / dist / dist / dist:
                    uuuFORMULA == 5.0 ? coeff * diff / dist / sqrt(dist) :
                    uuuFORMULA == 6.0 ? coeff * diff / dist / dist / sqrt(dist):
                                        vec2(1.0,1.0); //whatever
            }
            if (length(force) > uuuMAX_FORCE) {force /= length(force);force *= uuuMAX_FORCE; }

            catData.zw += force;
            catData.zw *= uuuBRAKE;
            float vel = length(catData.zw);
            if (vel < uuuMIN_VELOCITY){
                if (catData.z == 0.0 && catData.w == 0.0){ catData.zw = catData.xy * 0.01; }
                catData.zw *= uuuMIN_VELOCITY / vel;
            }

            catData.xy += catData.zw * uDt; //could add 1/2at^2 here

            if (uuuBOUNDARY == 1.0) { //stop
                if (catData.x <= 0.0 || catData.x >= ${W}.0) catData.z = 0.0;
                if (catData.y <= 0.0 || catData.y >= ${H}.0) catData.w = 0.0;
                catData.x = clamp(catData.x, 0.0, ${W}.0);
                catData.y = clamp(catData.y, 0.0, ${H}.0);
            } else if (uuuBOUNDARY == 2.0) { //bounce
                if (catData.x < 0.0)    { catData.x = 0.0;    catData.z =  abs(catData.z); }
                if (catData.x > ${W}.0) { catData.x = ${W}.0; catData.z = -abs(catData.z); }
                if (catData.y < 0.0)    { catData.y = 0.0;    catData.w =  abs(catData.w); }
                if (catData.y > ${H}.0) { catData.y = ${H}.0; catData.w = -abs(catData.w); }
            } else if (uuuBOUNDARY == 3.0) { //wrap
                catData.x = mod(catData.x, ${W}.0);
                catData.y = mod(catData.y, ${H}.0);
            } else { //leave
                //nothing.
            }

            catOut = catData;
        }
`,
            {
                mode: "quad",
                // in: [textures[i], textures[j]],
                // out: [textures[i]],
                names: ["cat", "dog"],
                uniforms: {
                    coeff: (gl, l) => gl.uniform1f(l, attractions[i][j]),
                    ...Object.fromEntries(
                        Object.keys(config).map(k => {
                            return [`uuu${k}`, (gl, l) => gl.uniform1f(l, config[k])]
                        })
                    ),
                    mouseData: (gl, l) => { gl.uniform3f(l, mouser.x, mouser.y, +mouser.held) },
                    uDt: (gl, l) => gl.uniform1f(l, dt)
                }
            }
        )
        p.dataIJ = [i, j]
        return p

    })
})


const drawPrograms = colors.map((a, i) => {
    const p = sm.linkProgram(
        `${ShaderManager.Snippets.precision(true)}
        uniform sampler2D cat;

        void main(){
            vec4 data = ${ShaderManager.Snippets.tf("cat", "gl_VertexID")};
            gl_Position = ${ShaderManager.Snippets.posWH("data.xy", W, H)};
            gl_PointSize = 3.0;
        }
        
        `,
        `${ShaderManager.Snippets.precision(true)}
        uniform vec4 color;
        out vec4 ccc;
        void main(){ccc = color;}
        `,
        {
            // in: [textures[i]],
            names: ["cat"],
            count: Math.min(config.ACTIVE_PARTICLES_EACH_COLOR, PARTICLES_PER_COLOR),
            mode: "points",
            uniforms: { color: (gl, l) => gl.uniform4f(l, ...RGB[i], 1) },
            setup: function () { this.count = Math.min(config.ACTIVE_PARTICLES_EACH_COLOR, PARTICLES_PER_COLOR) },
        }
    )
    p.dataI = i
    return p
})

sm.run_more = () => {
    movePrograms.forEach(p => {
        const [i, j] = p.dataIJ
        p.run([textures[i], textures[j]], [textures2[i]])
        const swap = textures[i]
        textures[i] = textures2[i]
        textures2[i] = swap
    })
    drawPrograms.forEach(p => p.run([textures[p.dataI]]))

}

let lastTime = performance.now()
let dt
let frameData = []
let framerate = () => frameData.reduce((s, t) => s + 1 / t, 0) / frameData.length
const gameloop = () => {
    dt = (performance.now() - lastTime) / 1000
    frameData.push(dt)
    if (frameData.length > 60) frameData.shift()
    if (dt > .017) dt = .017
    sm.run()
    lastTime = performance.now()
    extras.forEach(fn => fn(dt))
    requestAnimationFrame(gameloop)
}
gameloop();








(() => {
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


    const fl = document.createElement("label")
    extras.push(() => fl.textContent = `Framerate: ${framerate() | 0}`)
    right.appendChild(fl)




    const createButton = (txt, fn) => {
        const btn = document.createElement("button")
        btn.textContent = txt
        right.appendChild(btn)
        btn.onclick = fn
        return btn
    }
    const refreshSliders = () => {
        htmlSliders?.forEach(x => {
            x.obj.setText()
            const [i, j] = x.obj.ij
            x.value = attractions[i][j]
            htmlSliders.forEach(x => { x.min = -config.SLIDER_EDGES; x.max = config.SLIDER_EDGES; })
        })
        configSliders?.forEach(x => {
            x.obj.setText()
            x.value = config[x.obj.k]
        })
    }
    const configSliders = Object.keys(config)
        .filter(k => !(["FORMULA", "BOUNDARY"].includes(k)))
        .flatMap((k, i) => {
            const label = document.createElement("label")
            const setText = () =>
                label.textContent = `${k} = ${config[k]}`
            setText()
            const inp = document.createElement("input")
            inp.type = "range"
            inp.obj = { setText, k }
            inp.min = 0
            inp.max =
                k.includes("PART") ? PARTICLES_PER_COLOR :
                    k.includes("SLIDE") ? 500 :
                        k.includes("BRAKE") ? 1 : 200
            if (k.includes("BRAKE")) inp.step = 0.01
            inp.oninput = () => {
                config[k] = +inp.value
                refreshSliders()
            }

            right.appendChild(label)
            right.appendChild(inp)

            return inp
        })
    {
        const selector = document.createElement("select")
        Object.entries(configFormulaOptions).forEach(([k, v]) => {
            const opt = document.createElement("option")
            opt.label = v
            opt.value = k
            selector.appendChild(opt)
        })
        selector.oninput = () => config.FORMULA = selector.value
        selector.value = 2
        right.appendChild(selector)
    }
    {
        const selector = document.createElement("select")
        Object.entries(configBoundaryOptions).forEach(([k, v]) => {
            const opt = document.createElement("option")
            opt.label = "boundary: " + v
            opt.value = k
            selector.appendChild(opt)
        })
        selector.oninput = () => config.BOUNDARY = selector.value
        selector.value = 2
        right.appendChild(selector)
    }
    createButton("guide", () => {
        alert(`The buttons are self-explanatory.
You can edit the URL as follows:
[stuff.].html?count=500,colors=10,width=1000,height=1000
to change the maximum number of particles and colors,
and canvas dimensions.
`)
    })
    createButton(`count=${PARTICLES_PER_COLOR},colors=${colors.length}`, () => {
        const p =
            prompt("Type in the number of particles per color and the number of colors you wish to have.\nDo not change the format, just the numbers!",
                `count=${PARTICLES_PER_COLOR},colors=${colors.length}`
            )
        if (!p) return
        location.hash = ""
        location.search = p
        // Promise.resolve().then(() => location.reload())

    })
    createButton("randomize attraction!", () => {
        attractions.forEach((x, i) => attractions[i] = x.map(_ => MM.randomInt(-config.SLIDER_EDGES / 2, config.SLIDER_EDGES / 2)))
        refreshSliders()
        location.hash = ""
    })
    createButton("shuffle", () => {
        randomizeParticles()
        refreshSliders()
        location.hash = ""
    })
    createButton("resetToZero", () => {
        attractions.forEach((x, i) => attractions[i] = x.map(_ => 0))
        refreshSliders()
        location.hash = ""
    })
    createButton("editConfig", () => {
        Object.assign(config, JSON.parse(
            prompt("Edit JSON:",
                JSON.stringify(config)
            )))
    })
    createButton("editMatrix", () => {
        const a = JSON.parse(prompt("Edit matrix:", JSON.stringify(attractions)))
        attractions.length = 0
        attractions.push(...a)
        refreshSliders()
    })
    const saveBtn = createButton("save", () => {
        const str = JSON.stringify([attractions, config])
        location.hash = encodeURIComponent(str)
        saveBtn.textContent = "save: working..."
        try {
            navigator.clipboard.writeText(location.href)
            saveBtn.textContent = "save: copied to clipboard!"
        } catch {
            "save: url updated."
        }
    })




    const htmlSliders = colors.flatMap((a, i) =>
        colors.map((b, j) => {
            const div = document.createElement("div")
            const label = document.createElement("label")
            const setText = () =>
                label.textContent = `${a} > ${b} ${attractions[i][j]}`
            setText()
            const inp = document.createElement("input")
            inp.type = "range"
            inp.obj = { setText, ij: [i, j] }
            inp.min = -config.SLIDER_EDGES
            inp.max = config.SLIDER_EDGES
            inp.value = attractions[i][j]
            inp.oninput = () => {
                attractions[i][j] = +inp.value
                setText(
                )
            }

            right.appendChild(label)
            right.appendChild(inp)

            return inp
        })
    )

    refreshSliders()
})();