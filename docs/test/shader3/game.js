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
//#endregion
class Game extends GameCore {
    //#region initialize_more
    initialize_more() { }
    async initialize_async() {
        const NUMBER = 50
        const rainbow = MM.getHSLrainbow(NUMBER)
        const seeds = Array(NUMBER).fill().map((_, i) => ({
            x: MM.random(30, this.WIDTH - 30),
            y: MM.random(30, this.HEIGHT - 30),
            color: rainbow[i],
            rgb: (() => {
                this.screen.fillStyle = rainbow[i]
                this.screen.fillRect(0, 0, 1, 1)
                const RGBA = this.screen.getImageData(0, 0, 1, 1).data
                return Array.from(RGBA).map(x => x / 255)
            })() //read later
        }))


        const seedButtons = seeds.map(x => new Button(x))
        seedButtons.forEach((b, i) => {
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
        })

        const mall = this.mall = new Malleable(...seedButtons)
        this.add_drawable(this.mall)

        const closestSeed = (x, y) => seeds.reduce((s, t, i) => {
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
                    // data[k] = 0
                    // data[k + 1] = 255
                    // data[k + 2] = 0
                    // data[k + 3] = 255
                }
            }
            ctx.putImageData(imgData, 0, 0)
            this.isDrawing = false
        }

        // this.add_drawable({ draw: stupid }, 4)
        this.init_webgl({ NUMBER, seeds })
        Object.assign(this, { stupid, closestSeed, seedButtons, seeds })
    }
    //#endregion

    init_webgl({ NUMBER, seeds } = {}) {
        const offscreenCanvas = document.createElement("canvas")
        offscreenCanvas.width = this.WIDTH
        offscreenCanvas.height = this.HEIGHT
        const gl = offscreenCanvas.getContext("webgl")

        const vertexShader = gl.createShader(gl.VERTEX_SHADER)
        gl.shaderSource(vertexShader, `
            attribute vec2 cornerPosition;
            varying vec2 textureCoord;

            void main(){
            gl_Position = vec4(cornerPosition, 0.0, 1.0); //-1->1
            textureCoord = vec2((cornerPosition.x + 1.0) / 2.0, (1.0 - cornerPosition.y) / 2.0);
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
            
            void main(){
                vec2 p = textureCoord * vec2(1920,1080);
                float bestMin = 1e9;
                vec4 bestColor;
            for (int i = 0; i < ${NUMBER}; i++){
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

        const uSeeds = gl.getUniformLocation(prog, "seeds[0]")
        const uRainbow = gl.getUniformLocation(prog, "rainbow[0]")



        const draw = (ctx) => { //what MUST be repeated each step
            //update uniforms
            const UseedsData = new Float32Array(seeds.flatMap(k => [k.x, k.y]))
            // const UrainbowData = new Float32Array(seeds.map(k => k.rgb).flat())//typed arrays don't flatten lol
            const UrainbowData = new Float32Array(seeds.flatMap(k => k.rgb))//typed arrays don't flatten lol
            gl.uniform2fv(uSeeds, UseedsData)
            gl.uniform4fv(uRainbow, UrainbowData)
            gl.viewport(0, 0, this.WIDTH, this.HEIGHT)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            ctx.drawImage(offscreenCanvas, 0, 0)

        }

        this.add_drawable({ draw }, 4)
    }


    ///end initialize_more^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
    ///                                         ^^^^INITIALIZE^^^^                                                   ///
    ///                                                                                                              ///
    ///                                               UPDATE                                                         ///
    /// start update_more:::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::::
    //#region update_more

    update_more(dt) {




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









//#region dev options
/// dev options dev.dev.dev.
const dev = {
}/// end of dev
