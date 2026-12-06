//#region univ
var univ = {
    isOnline: false, //server is offline!
    PORT: 80,
    framerateUnlocked: false,
    dtUpperLimit: 1000 / 15,//1000 / 30,
    denybuttons: false,
    showFramerate: true,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: "high", // options: "low", "medium", "high"
    canvasStyleImageRendering: "auto",
    //BROKEN
    fontFile: null, // "resources/victoriabold.png" //set to null otherwise
    //BROKEN
    filesList: "", //space-separated
    on_each_start: null,
    on_first_run: null,
    on_first_run_blocking: null,
    on_first_run_async: null, //async function. overrides on_first_run_blocking
    on_next_game_once: null,
    on_beforeunload: null,
    allowQuietReload: true,
    acquireNameStr: "Your English name (at least 4 letters):", //for chat
    acquireNameMoreStr: "(English name + homeroom)" //for Supabase
}
//#endregion


class Particle {
    vx = 0
    vy = 0
    constructor(color) {
        this.color = color
        this.x = MM.random(50, 950)
        this.y = MM.random(50, 950)
    }

}

class Game extends GameCore {
    //#region  initialize_async
    initialize_more() {
        this.start_async()
    }
    async start_async() {
        const ns = GameEffects.nameSelect(["CPU", "GPU"], {
            topText: "Run on:",
            doNotConfirm: true
        })
        if (await ns.promise() == "CPU")
            this.init_2d()
        else
            this.init_webgl()
    }
    //#endregion

    twoD = {}
    init_2d() {
        const ALL = []
        const create = (number, color) => {
            const gp = Array.from({ length: number }, () => new Particle(color))
            ALL.push(gp)
            return gp
        }
        const GLOBALSPEED = 0.3
        const MINDIST = 0
        const MAXDIST = 160
        /**@param {Particle[]} gp1 @param {Particle[]} gp2*/
        const applyRule = (gp1, gp2, coeff) => {
            gp1.forEach(part => {
                let fx = 0
                let fy = 0
                gp2.forEach(other => {
                    const dx = other.x - part.x
                    const dy = other.y - part.y
                    const dist = Math.hypot(dx, dy)
                    if (dist > MINDIST && dist < MAXDIST) {
                        const F = coeff * 1 / dist //u wot m8?
                        fx += F * dx
                        fy += F * dy
                    }
                })
                // part.vx += fx
                // part.vy += fy
                part.vx = (part.vx + fx) * GLOBALSPEED
                part.vy = (part.vy + fy) * GLOBALSPEED
                part.x += part.vx
                part.y += part.vy
                if (part.x < 0) { part.vx = Math.abs(part.vx) }
                if (part.x >= 1000) { part.vx = -Math.abs(part.vx) }
                if (part.y < 0) { part.vy = Math.abs(part.vy) }
                if (part.y >= 1000) { part.vy = -Math.abs(part.vy) }

            })
        }
        const ctx = this.screen
        const SIZE = 6
        /**@param {Particle} p */
        const draw = (p) => {
            ctx.fillStyle = p.color
            ctx.fillRect(p.x, p.y, SIZE, SIZE)
            // ctx.beginPath()
            // ctx.arc(p.x, p.y, SIZE, 0, TWOPI)
            // ctx.fill()
        }
        const rules = []
        const addRule = (gp1, gp2, coeff) => rules.push([gp1, gp2, coeff])
        const drawable = {
            draw: (ctx) => { ALL.forEach(gp => gp.forEach(draw)) },
            update: (dt) => { rules.forEach(x => applyRule(...x)) }
        }
        this.add_drawable(drawable, 3)
        this.BGCOLOR = "black"
        const DEMOCOUNT = 400
        const yellow = create(DEMOCOUNT, "yellow")
        const red = create(DEMOCOUNT, "red")
        const green = create(DEMOCOUNT, "green")
        /*addRule(red, red, -0.1)
        addRule(yellow, red, -0.15)
        addRule(green, green, 0.7)
        addRule(green, red, 0.2)
        addRule(red, green, 0, 1) */
        addRule(green, green, 0.32)
        addRule(green, red, 0.17)
        addRule(green, yellow, -0.34)
        addRule(red, red, 0.1)
        addRule(red, green, 0.34)
        addRule(yellow, yellow, -0.15)
        addRule(yellow, green, 0.2)

        const blue = create(DEMOCOUNT, "blue")
        addRule(blue, yellow, 1)
        addRule(blue, blue, -0.5)
        Object.assign(this.twoD, {
            create, rule: applyRule, yellow, draw, ctx, ALL
        })
    }


    init_webgl() {
        const offscreenCanvas = document.createElement("canvas")
        offscreenCanvas.width = offscreenCanvas.height = 1000
        const gl = offscreenCanvas.getContext("webgl2")

        const logicVertex = gl.createShader(gl.VERTEX_SHADER)
        gl.shaderSource(logicVertex, `#version 300 es
            in vec4 aState;
            out vec4 vState;
            
            void main(){
                vec2 pos = aState.xy;
                vec2 vel = aState.zw;
                pos += vel;
                vState = vec4(pos,vel);
                gl_Position = vec4(0.0); //throwaway
            }
            `)
        gl.compileShader(logicVertex)
        if (!gl.getShaderParameter(logicVertex, gl.COMPILE_STATUS))
            console.error("logicVertex failed", gl.getShaderInfoLog(logicVertex))

        const logicFragment = gl.createShader(gl.FRAGMENT_SHADER)
        gl.shaderSource(logicFragment, `#version 300 es
            precision mediump float;
            out vec4 f;
            void main(){
                f = vec4(0.0); //throwaway
            }
            
            `)

        gl.compileShader(logicFragment)
        if (!gl.getShaderParameter(logicFragment, gl.COMPILE_STATUS))
            console.error("logicFragment failed", gl.getShaderInfoLog(logicFragment))

        const logicProg = gl.createProgram()
        gl.attachShader(logicProg, logicVertex)
        gl.attachShader(logicProg, logicFragment)
        gl.transformFeedbackVaryings(logicProg, ["vState"], gl.INTERLEAVED_ATTRIBS)
        gl.linkProgram(logicProg)
        if (!gl.getProgramParameter(logicProg, gl.LINK_STATUS))
            console.error("logicProg failed", gl.getProgramInfoLog(logicProg))

        const drawVertex = gl.createShader(gl.VERTEX_SHADER)
        gl.shaderSource(drawVertex, `#version 300 es
            in vec4 aState;
            void main(){
                vec2 p = aState.xy / 1000.0; //screenspace crap
                gl_Position = vec4(p.x*2.0-1.0,1.0-p.y*2.0,0.0,1.0);
                gl_PointSize = 6.0;
            }
        
            `)
        gl.compileShader(drawVertex)
        if (!gl.getShaderParameter(drawVertex, gl.COMPILE_STATUS))
            console.error("drawVertex failed", gl.getShaderInfoLog(drawVertex))

        const drawFragment = gl.createShader(gl.FRAGMENT_SHADER)
        gl.shaderSource(drawFragment, `#version 300 es
            precision mediump float;
            out vec4 f;
            void main(){
                vec2 c = gl_PointCoord - 0.5;
                if (dot(c,c)>0.25) discard;
                f = vec4(1.0);
            }

            `)
        gl.compileShader(drawFragment)
        if (!gl.getShaderParameter(drawFragment, gl.COMPILE_STATUS))
            console.error("drawFragment failed", gl.getShaderInfoLog(drawFragment))

        const drawProg = gl.createProgram()
        gl.attachShader(drawProg, drawVertex)
        gl.attachShader(drawProg, drawFragment)
        gl.linkProgram(drawProg)
        if (!gl.getProgramParameter(drawProg, gl.LINK_STATUS))
            console.error("drawProg failed", gl.getProgramInfoLog(drawProg))
        const NUMBER = 100_000
        const stateData = new Float32Array(
            Array.from({ length: NUMBER }, () => [
                MM.random(50, 950), MM.random(50, 950),
                Math.random() - 0.5,
                Math.random() - 0.5,
            ]).flat()
        )
        //two state buffers for ping-pong
        const _A = gl.createBuffer()
        let A = _A
        gl.bindBuffer(gl.ARRAY_BUFFER, A)
        gl.bufferData(gl.ARRAY_BUFFER, stateData, gl.DYNAMIC_COPY)
        const _B = gl.createBuffer()
        let B = _B
        gl.bindBuffer(gl.ARRAY_BUFFER, B)
        gl.bufferData(gl.ARRAY_BUFFER, stateData, gl.DYNAMIC_COPY)

        const transformFeedback = gl.createTransformFeedback()
        const logicLoc = gl.getAttribLocation(logicProg, "aState")
        const drawLoc = gl.getAttribLocation(drawProg, "aState")


        const drawable = {
            draw: (ctx) => {
                //logic: read A, write B
                gl.useProgram(logicProg)
                gl.enable(gl.RASTERIZER_DISCARD)
                gl.bindBuffer(gl.ARRAY_BUFFER, A)
                gl.enableVertexAttribArray(logicLoc)
                gl.vertexAttribPointer(logicLoc, 4, gl.FLOAT, false, 0, 0)
                gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, transformFeedback)
                gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, B)
                gl.beginTransformFeedback(gl.POINTS)
                gl.drawArrays(gl.POINTS, 0, NUMBER)
                gl.endTransformFeedback()
                gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
                gl.disable(gl.RASTERIZER_DISCARD)
                //draw: read B
                gl.clear(gl.COLOR_BUFFER_BIT)
                gl.useProgram(drawProg)
                gl.bindBuffer(gl.ARRAY_BUFFER, B)
                gl.enableVertexAttribArray(drawLoc)
                gl.vertexAttribPointer(drawLoc, 4, gl.FLOAT, false, 0, 0)
                gl.drawArrays(gl.POINTS, 0, NUMBER)
                //draw to main canvas
                ctx.drawImage(offscreenCanvas, 10, 10)
                //swap A & B
                // [A, B] = [B, A] //won't work lol?
                const t = A
                A = B
                B = t
            }
        }

        this.add_drawable(drawable, 4)
        this.BGCOLOR = "midnightblue"

    }
    //#region update_more
    update_more(dt) {






    }
    //#endregion


    //#region draw_more
    draw_more(screen) {






    }
    //#endregion

    //#region next_loop_more
    next_loop_more() {




    }//#endregion



    //
} //this is the last closing brace for class Game



//#region dev options
/// dev options
const dev = {


}/// end of dev
