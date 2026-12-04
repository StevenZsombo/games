//#region univ
var univ = {
    isOnline: false, //server is offline!
    PORT: 80,
    framerateUnlocked: true,
    dtUpperLimit: 1000 / 15,//1000 / 30,
    denybuttons: false,
    showFramerate: true,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: "high", // options: "low", "medium", "high"
    canvasStyleImageRendering: "auto", //options: "auto", "smooth", "crisp-edges", "pixelated"
    //BROKEN
    fontFile: null, // "resources/victoriabold.png" //set to null otherwise
    //BROKEN
    filesList: "", //space-separated
    on_each_start: null,
    on_first_run: null,
    on_first_run_blocking: null,
    on_first_run_async: null,
    //async function. overrides on_first_run_blocking
    on_next_game_once: null,
    on_beforeunload: null,
    allowQuietReload: true,
    acquireNameStr: "Your English name (at least 4 letters):", //for chat
    acquireNameMoreStr: "(English name + homeroom)" //for Supabase
}

class Seed {
    static baseSpeed = 0.05
    x = 300
    y = 300
    color = "black"
    rgb = [0, 0, 0, 1]
    constructor() {
        this.speed = Seed.baseSpeed
    }
    vx = Math.random() - 0.5
    vy = Math.random() - 0.5
    /**@type {?Button} */
    button = null

    readRGB() {
        MM.namedColorToRGB(this.color)

    }

    get polar() { return this._angle = Math.atan2(this.vy, this.vx) }
    _angle = 0
    set polar(v) {
        this.vx = Math.cos(this._angle) * v
        this.vy = Math.sin(this._angle) * v
    }
    get speed() { return Math.hypot(this.vx, this.vy) }
    lastSpeed = [1, 1]
    set speed(v) {
        if (!this.vx && !this.vy) {

        }
        const s = this.speed
        this.vx = this.vx / s * v
        this.vy = this.vy / s * v
    }


}
//#endregion
class Game extends GameCore {
    //#region initialize_more
    initialize_more() { }
    async initialize_async() {
        if (!location.search.includes("skip")) {
            if (!confirm(
                `This simulation uses the GPU for rendering.\nIt is ill-advised to run it on handheld devices.\nDo you wish to continue?`
            )) return
        }

        const NUMBER = 64
        const CURRENT = 32
        const rainbow = MM.shuffle(MM.getHSLrainbow(NUMBER))
        const seeds = this.seeds =
            Array(NUMBER).fill().map((_, i) => {
                const s = new Seed()
                s.x = MM.random(30, this.WIDTH - 30)
                s.y = MM.random(30, this.HEIGHT - 30)
                s.color = rainbow[i]
                s.rgb = (() => {
                    this.screen.fillStyle = rainbow[i]
                    this.screen.fillRect(0, 0, 1, 1)
                    const RGBA = this.screen.getImageData(0, 0, 1, 1).data
                    return Array.from(RGBA).map(x => x / 255)
                })() //read later
                s.polar
                return s
            })

        const seedButtons = seeds.map(x => new Button(x))
        seedButtons.forEach((b, i) => {
            seeds[i].button = b
            b.width = b.height = 15
            Button.make_circle_centered(b)
            Button.make_draggable(b)
            b.isBlocking = true
            b.seed = seeds[i]
            b.on_drag_more = () => {
                b.seed.x = b.x
                b.seed.y = b.y
            }
            b.on_click = () => {
                mall.components.splice(mall.indexOf(b), 1)
                mall.push(b)
            }
            b.activeState = i < CURRENT
        })

        const mall = this.mall = new Malleable(...seedButtons)
        this.add_drawable(this.mall)

        const closestSeed = this.closestSeed = (x, y) =>
            seeds.slice(0, gd.current).reduce((s, t, i) => {
                const dist = Math.hypot(t.x - x, t.y - y)
                if (dist < s[0]) return [dist, t]
                return s
            }, [Infinity, 0])[1]

        const betterClosestSeed = (x, y) => {
            const nrSeeds = seeds.length
            let bestDist = Infinity
            let bestIndex = 0
            for (let i = 1; i < nrSeeds; ++i) {
                const dist = Math.hypot(seeds[i].x - x, seeds[i].y - y)
                if (dist < bestDist) {
                    bestDist = dist
                    bestIndex = i
                }
            }
            return seeds[bestIndex]
        }

        const imgData = /**@type {CanvasRenderingContext2D} */(this.screen).getImageData(0, 0, this.WIDTH, this.HEIGHT)
        const data = imgData.data
        /**@param {CanvasRenderingContext2D} ctx */
        const stupid = (ctx) => {
            const stepX = 1
            const stepY = 1
            for (let i = 0; i < this.WIDTH; i += stepX) {
                for (let j = 0; j < this.HEIGHT; j += stepY) {
                    const color = closestSeed(i, j).color
                    // ctx.fillStyle = "blue"
                    // ctx.fillRect(i, j, stepX, stepY)
                    const k = (j * this.WIDTH + i) * 4
                    const s = closestSeed(i, j)
                    data.set(s.rgb.map(x => x * 255), k)
                }
            }
            ctx.putImageData(imgData, 0, 0)
            this.isDrawing = false
        }

        // this.add_drawable({ draw: stupid }, 4)
        this.init_webgl({ NUMBER, seeds })
        Object.assign(this, { stupid, closestSeed, seedButtons, seeds })

        this.init_sliders({ NUMBER })
    }
    //#endregion

    init_webgl({ NUMBER, seeds } = {}) {
        const offscreenCanvas = document.createElement("canvas")
        this.offscreenCanvas = offscreenCanvas
        offscreenCanvas.width = this.WIDTH
        offscreenCanvas.height = this.HEIGHT
        const gl = offscreenCanvas.getContext("webgl")

        const vertexShader = gl.createShader(gl.VERTEX_SHADER)
        gl.shaderSource(vertexShader, `
            attribute vec2 cornerPosition;
            varying vec2 textureCoord;

            void main(){
            gl_Position = vec4(cornerPosition, 0.0, 1.0); //-1->1 with math y
            textureCoord = vec2((cornerPosition.x + 1.0) / 2.0, (1.0 - cornerPosition.y) / 2.0); //0->1 with computer y
            }
            `)

        gl.compileShader(vertexShader);
        if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS))
            console.error("vertexShader failed", gl.getShaderInfoLog(vertexShader))

        const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)
        gl.shaderSource(fragmentShader, `
            precision mediump float;
            varying vec2 textureCoord; //goes before uniforms
            uniform vec2 seeds[${NUMBER}];
            uniform vec4 rainbow[${NUMBER}];
            uniform int current;
            
            void main(){
                vec2 p = textureCoord * vec2(1920,1080);
                float bestMin = 1e9;
                vec4 bestColor;
            for (int i = 0; i < ${NUMBER}; i++){ 
                //so stupid
                if (i>=current){break;}
                float d = distance(p, seeds[i]);
                if (d < bestMin){
                    bestColor = rainbow[i];
                    bestMin = d;
                }
            }
            gl_FragColor = bestColor;

        }
            `)

        gl.compileShader(fragmentShader)
        if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS))
            console.error("fragmentShader failed", gl.getShaderInfoLog(fragmentShader))

        const prog = gl.createProgram()
        gl.attachShader(prog, vertexShader)
        gl.attachShader(prog, fragmentShader)
        gl.linkProgram(prog)
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
            console.error("program link failed", gl.getProgramInfoLog(prog))
        gl.useProgram(prog)

        const buffer = gl.createBuffer()//allocate buffer in GPU memory
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);//vertex data never changed, so STATIC_DRAW
        const corner = gl.getAttribLocation(prog, "cornerPosition")
        gl.enableVertexAttribArray(corner)//so i can read attributes
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
        gl.viewport(0, 0, this.WIDTH, this.HEIGHT) //redundant, but why not


        const uSeeds = gl.getUniformLocation(prog, "seeds[0]")
        const uRainbow = gl.getUniformLocation(prog, "rainbow[0]")
        const UrainbowData = new Float32Array(seeds.flatMap(k => k.rgb))//typed arrays don't flatten lol
        const uCurrent = gl.getUniformLocation(prog, "current")




        const draw = (ctx) => { //what MUST be repeated each step
            //update uniforms
            const UseedsData = new Float32Array(seeds.flatMap(k => [k.x, k.y]))
            //no need to update: it is actually constant.
            // const UrainbowData = new Float32Array(seeds.flatMap(k => k.rgb))//typed arrays don't flatten lol
            gl.uniform2fv(uSeeds, UseedsData)
            gl.uniform4fv(uRainbow, UrainbowData)
            gl.uniform1i(uCurrent, gd.current)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            ctx.drawImage(offscreenCanvas, 0, 0)

        }

        this.add_drawable({ draw }, 4)

        this.keyboarder.on_keydownDict["a"] = () => {
            console.time("gpu")
            const glY = this.HEIGHT - 1 - this.mouser.y //oof, the -1
            const glX = this.mouser.x
            const px = new Uint8Array(4)
            // gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.readPixels(glX, glY, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
            console.timeEnd("gpu")
            const [r, g, b, a] = px
            console.log("gpu", r, g, b, a)
            console.time("cpu")
            const s = this.closestSeed(this.mouser.x, this.mouser.y)
            console.timeEnd("cpu")
            console.log("cpu", ...s.rgb.map(x => x * 255))
            console.time("ctx")
            const lazy = this.screen.getImageData(
                this.mouser.x, this.mouser.y,
                1, 1
            ).data
            console.timeEnd("ctx")
            console.log("ctx", ...lazy)
        }
    }

    init_sliders({ NUMBER }) {
        const sbg = new Button({ width: 400, height: 250 })
        sbg.bottomat(this.HEIGHT)
        sbg.rightat(this.WIDTH)
        const sss = Slider.createManySlidersFromObject(
            gd,
            [
                [1, NUMBER, 1],
                [0, 4, 0]
            ],
            sbg
        )
        sss.labels[0].on_release = () => {
            sss.sliders[0].setValue(+prompt("1 <= current <= 64:", gd.current), true)
        }
        sss.labels[1].on_release = () => {
            sss.sliders[1].setValue(
                Math.max(0, +prompt("speed=", gd.speed))
            )
        }
        this.add_drawable(sss.panel, 7)
    }

    ///end initialize_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                         ^^^^INITIALIZE^^^^                                                   ///
    ///                                                                                                              ///
    ///                                               UPDATE                                                         ///
    /// start update_more:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region update_more
    /**@type {typeof gd} */
    _lastGD = {}
    update_more(dt) {
        const lgd = this._lastGD
        if (lgd.current != gd.current) {
            this.seeds.forEach((s, i) => {
                s.button.activeState = i < gd.current
            })
        }
        if (lgd.speed != gd.speed) {
            const mul = gd.speed * Seed.baseSpeed
            this.seeds
                // .slice(0, gd.current)
                .forEach((s, i) => {
                    s.polar = mul
                })
        }

        this.seeds.forEach((s, i) => {
            if (s.vx && s.vy && !s.button.last_held) {
                s.x += s.vx * dt
                s.y += s.vy * dt
                if (s.x < 0) { s.x = 0; s.vx *= -1; s.polar }
                else if (s.x > this.WIDTH) { s.x = this.WIDTH; s.vx *= -1; s.polar }
                if (s.y < 0) { s.y = 0; s.vy *= -1; s.polar }
                else if (s.y > this.HEIGHT) { s.y = this.HEIGHT; s.vy *= -1; s.polar }
                s.button.topleftatV(s)
            }
        })

        Object.assign(this._lastGD, gd)


    }

    //#endregion
    ///end update_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                           ^^^^UPDATE^^^^                                                     ///
    ///                                                                                                              ///
    ///                                                DRAW                                                          ///
    ///start update_more::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region draw_more

    draw_more(screen) {






    }
    //#endregion
    ///end draw_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                            ^^^^DRAW^^^^                                                      ///
    ///                                                                                                              ///
    ///                                              NEXT_LOOP                                                       ///
    ///start next_loop_more:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region next_loop_more
    next_loop_more() {




    }//#endregion
    ///end next_loop_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                          ^^^^NEXT_LOOP^^^^                                                   ///
    ///                                                                                                              ///
    ///                                                                                                              ///
    /// ////////////////////////////////////////////////////////////////////////////////////////////////////////////////




} //this is the last closing brace for class Game







const gd = {
    current: 32,
    speed: 1,

}

//#region dev options
/// dev options dev.dev.dev.
const dev = {
}/// end of dev
