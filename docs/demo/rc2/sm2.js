//#region ShaderManager
class ShaderManager {
    /**@type {HTMLCanvasElement} */ canvas
    /**@type {number} */ width
    /**@type {number} */ height
    /**@type {WebGL2RenderingContext} */ gl
    /**@type {number[]} */ BGCOLOR = [0, 0, 0, 1]
    /**@type {boolean} */ eraseOnRun = true
    /**@type {WebGLBuffer} */ _quadVertexBuffer
    /**@type {() => void} */ run_more = () => { }

    constructor(width, height, antialias = false) {
        if (!width || !height) throw new Error("new ShaderManager missing width or height")
        this.canvas = document.createElement('canvas')
        this.canvas.style.imageRendering = antialias ? "auto" : "pixelated"
        this.width = this.canvas.width = width
        this.height = this.canvas.height = height
        this.gl = this.canvas.getContext('webgl2', { antialias: antialias })
        this.gl.getExtension('EXT_color_buffer_float')

        this._quadVertexBuffer = this._createQuadVertexBuffer()
    }

    _createQuadVertexBuffer() {
        const gl = this.gl
        const buffer = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
        return buffer
    }
    /** @param {"float"|"int"|"uint"|"small"} type   */
    createTexture(width, height = 1, type = "float") {
        return new ShaderTexture(this.gl, width, height, type)
    }

    /**
    * @param {string} vertexSource
    * @param {string} fragmentSource
    * @param {ProgramOpts} [opts={}]
    * @returns {ShaderProgram}
    */
    linkProgram(vertexSource, fragmentSource, opts = {}) {
        return new ShaderProgram(this, vertexSource, fragmentSource, opts)
    }



    /**
     * @param {string} [vertexSource=ShaderManager.Snippets.quad_VS_nothing()]
     * - (reads) layout(location = 0) in vec2 pos // the quad corner, -1..1, mathY
     * - (writes) gl_Position = vec4(pos, 0.0, 1.0)
     * - Runs 4 times. The FS paints per-pixel.
     * @param {string} fragmentSource
     * - (reads) gl_FragCoord // WH mathY
     * - (writes) layout(location = 0) out vec4 whatever
     * @param {ProgramOpts} [opts={}]
     * @returns {ShaderProgram}
     */
    linkQuad(vertexSource = ShaderManager.Snippets.quad_VS_nothing(), fragmentSource, opts = {}) {
        opts.mode = 'quad'
        return this.linkProgram(vertexSource, fragmentSource, opts)
    }

    /**
     * @param {string} vertexSource
     * - (reads) gl_VertexID // 0..count-1
     * - (writes) gl_PointSize // in pixels
     * - (writes) gl_Position // -1..1 mathY
     * - Runs count times.
     * @param {string} fragmentSource
     * - (reads) gl_FragCoord // WH mathY
     * - (reads) gl_PointCoord // 0..1 across the point sprite, Y-down
     * - (writes) layout(location = 0) out vec4 whatever
     * @param {ProgramOpts} [opts={}]
     * @returns {ShaderProgram}
     */
    linkPoints(vertexSource, fragmentSource, opts = {}) {
        opts.mode = 'points'
        return this.linkProgram(vertexSource, fragmentSource, opts)
    }

    /**
     * @param {string} vertexSource
     * - (reads) gl_InstanceID // 0..count-1 (which line)
     * - (reads) gl_VertexID // 0 or 1 (which endpoint)
     * - (writes) gl_Position // -1..1 mathY
     * - Runs 2*count times. Non-flat out varyings are interpolated along the line.
     * @param {string} fragmentSource
     * - (reads) gl_FragCoord // WH mathY
     * - (writes) layout(location = 0) out vec4 whatever
     * @param {ProgramOpts} [opts={}]
     * @returns {ShaderProgram}
     */
    linkLines(vertexSource, fragmentSource, opts = {}) {
        opts.mode = 'lines'
        return this.linkProgram(vertexSource, fragmentSource, opts)
    }

    /**
     * @param {string} vertexSource
     * - (reads) layout(location = 0) in vec2 pos // the quad corner, -1..1, mathY
     * - (reads) gl_VertexID // 0..3 (which corner)
     * - (reads) gl_InstanceID // 0..count-1 (which copy)
     * - (writes) gl_Position // -1..1 mathY
     * - Runs 4*count times (4 corners × count copies).
     * @param {string} fragmentSource
     * - (reads) gl_FragCoord // WH mathY
     * - (writes) layout(location = 0) out vec4 whatever
     * - (gl_PointCoord is NOT available — this is not a point sprite)
     * @param {ProgramOpts} [opts={}]
     * @returns {ShaderProgram}
     */
    linkMany(vertexSource, fragmentSource, opts = {}) {
        opts.mode = 'many'
        return this.linkProgram(vertexSource, fragmentSource, opts)
    }

    /**@deprecated */
    swap(a, b) {
        [a._texture, b._texture] = [b._texture, a._texture];
        [a._framebuffer, b._framebuffer] = [b._framebuffer, a._framebuffer]
    }

    setup() {
        const gl = this.gl
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.viewport(0, 0, this.width, this.height)
        if (this.eraseOnRun) {
            gl.clearColor(...this.BGCOLOR)
            gl.clear(gl.COLOR_BUFFER_BIT)
        }
    }

    cleanup() { }

    run() {
        this.setup()
        this.run_more()
        this.cleanup()
    }

    createTextureFromImage(image) {
        const gl = this.gl
        if (!image || !image.width || !image.height)
            throw new Error("constructImage: failed, broken image.")

        const tex = new ShaderTexture(gl, image.width, image.height, "float")

        gl.bindTexture(gl.TEXTURE_2D, tex._texture)
        try {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
        } finally {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

        tex.format = gl.RGBA
        tex.dataType = gl.UNSIGNED_BYTE
        tex.ArrayConstructor = Uint8Array
        tex.type = "image"
        return tex
    }

    //#region Snippets
    static Snippets = {
        quad_VS_nothing: (highp = true) =>
            `precision ${highp ? "highp" : "mediump"} float;
        layout(location = 0) in vec2 pos;
        void main(){ gl_Position = vec4(pos,0.0,1.0); }`,
        precision: (highp = true) => `precision ${highp ? "highp" : "mediump"} float;`,
        tf: (sampler2Dname, indexName) =>
            `texelFetch(${sampler2Dname}, ivec2(${indexName},0),0)`,
        tfW: (sampler2Dname, indexName, widthName) =>
            `texelFetch(${sampler2Dname},ivec2(${indexName} % ${widthName}, ${indexName} / ${widthName}),0)`,
        posWH: (vec2name, W, H) => //flips Y
            `vec4((${vec2name}) / vec2(${W}.0, ${H}.0) * 2.0 - 1.0, 0.0, 1.0) * vec4(1.0, -1.0, 1.0, 1.0);`,
    }
    //#endregion
}
//#endregion

//#region ShaderTexture
class ShaderTexture {
    /**@type {WebGL2RenderingContext} */ gl
    /**@type {"float"|"int"|"uint"|"small"|"image"} image created by the manager only*/ type
    /**@type {number} */ width
    /**@type {number} */ height
    /**@type {Float32ArrayConstructor|Int32ArrayConstructor|Uint32ArrayConstructor|Uint8ArrayConstructor} */ ArrayConstructor
    /**@type {WebGLTexture} */ _texture
    /**@type {WebGLFramebuffer} */ _framebuffer
    /**@type {Promise<Float32Array|Int32Array|Uint32Array|Uint8Array>|null} */ _pendingPromise = null

    /**@param {WebGL2RenderingContext} gl @param {"float"|"int"|"uint"|"small"} type   */
    constructor(gl, width, height, type) {
        this.gl = gl
        this.type = type
        this.width = width
        this.height = height
        const [internalFormat, format, dataType, ArrayConstructor] = {
            float: [gl.RGBA32F, gl.RGBA, gl.FLOAT, Float32Array],
            int: [gl.RGBA32I, gl.RGBA_INTEGER, gl.INT, Int32Array],
            uint: [gl.RGBA32UI, gl.RGBA_INTEGER, gl.UNSIGNED_INT, Uint32Array],
            small: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, Uint8Array],
        }[type]
        this.internalFormat = internalFormat; this.format = format; this.dataType = dataType; this.ArrayConstructor = ArrayConstructor;

        this._texture = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, this._texture)
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, dataType, null)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

        this._framebuffer = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this._texture, 0)
    }


    /**@param {Float32Array|Int32Array|Uint32Array|Uint8Array} array  */
    write(array, x = 0, y = 0, width = this.width, height = this.height) {
        const gl = this.gl
        gl.bindTexture(gl.TEXTURE_2D, this._texture)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, this.format, this.dataType, array)
    }
    /**@param {undefined|Float32Array|Int32Array|Uint32Array|Uint8Array} optionalArray  */
    read(optionalArray) {
        const gl = this.gl
        if (!optionalArray) optionalArray = new this.ArrayConstructor(this.width * this.height * 4)
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer)
        gl.readPixels(0, 0, this.width, this.height, this.format, this.dataType, optionalArray)
        return optionalArray
    }
    /**@param {undefined|Float32Array|Int32Array|Uint32Array|Uint8Array} optionalArray  */
    readAsync(optionalArray) {
        if (this._pendingPromise) return this._pendingPromise
        const gl = this.gl
        const byteSize = this.width * this.height * this.ArrayConstructor.BYTES_PER_ELEMENT * 4
        const pbo = gl.createBuffer()
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo)
        gl.bufferData(gl.PIXEL_PACK_BUFFER, byteSize, gl.STREAM_READ)
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer)
        gl.readPixels(0, 0, this.width, this.height, this.format, this.dataType, 0)
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)

        this._pendingPromise = new Promise(resolve => {
            queueMicrotask(() => {
                optionalArray ??= new this.ArrayConstructor(this.width * this.height * 4)
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo)
                gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, optionalArray)
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
                gl.deleteBuffer(pbo)
                this._pendingPromise = null
                resolve(optionalArray)
            })
        })

        return this._pendingPromise
    }

    _bindTexture(unit) {
        const gl = this.gl
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, this._texture)
        return unit
    }

    destroy() {
        const gl = this.gl
        gl.deleteTexture(this._texture)
        gl.deleteFramebuffer(this._framebuffer)
    }

}
//#endregion



/**
* @typedef {object} ProgramOpts
* @property {'quad'|'points'|'lines'|'many'} [mode='quad']
* @property {number} [count=0] for points,lines,many
* @property {string[]} [names=[]] inputs will be named this. otherwise uInput0, uInput1,...
* @property {Object<string, (gl: WebGL2RenderingContext, loc: WebGLUniformLocation) => void>} [uniforms={}] {uniformName: (gl,loc) => gl.uniform*(loc,value)}
* @property {?function} [setup=null] called by run(), before _draw()
* @property {?function} [cleanup=null] called by run(), after _draw()
*/


//#region ShaderProgram
class ShaderProgram {
    /**@type {ShaderManager} */ manager
    /**@type {WebGL2RenderingContext} */ gl
    /**@type {WebGLProgram|null} */ program = null
    /**@type {"quad"|"points"|"lines"|"many"} */ mode
    /**@type {number} */ count
    /**@type {string[]} */ names
    /**@type {Object<string, (gl: WebGL2RenderingContext, loc: WebGLUniformLocation) => void>} */ uniforms
    /**@type {Object<string, WebGLUniformLocation|null>} */ _uniformCache = {}
    /**@type {?function} */ setup
    /**@type {?function} */ cleanup
    /**@type {WebGLFramebuffer|null} */ _framebuffer = null
    /**@type {string} */ _vertexSource
    /**@type {string} */ _fragmentSource

    /**
     * @param {string} vertexSource
     * @param {string} fragmentSource
     * @param {ProgramOpts} [opts={}]
     */
    constructor(manager, vertexSource, fragmentSource, opts = {}) {
        this.manager = manager
        this.gl = manager.gl
        this.mode = opts.mode || 'quad'
        this.count = opts.count || 0
        this.names = opts.names || []
        this.uniforms = opts.uniforms || {}
        this.setup = opts.setup || null
        this.cleanup = opts.cleanup || null
        this._vertexSource = vertexSource
        this._fragmentSource = fragmentSource

        this.linkProgram()
    }

    _compileShader(type, source) {
        const gl = this.gl
        const shader = gl.createShader(type)
        gl.shaderSource(shader, source.startsWith('#version 300 es') ? source : '#version 300 es\n' + source)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader))
            console.error('Source:\n' + source)
        }
        return shader
    }

    linkProgram() {
        if (this.program) throw new Error("ShaderProgram.linkProgram() should not be called more than once.")
        const gl = this.gl
        const vertexShader = this._compileShader(gl.VERTEX_SHADER, this._vertexSource)
        const fragmentShader = this._compileShader(gl.FRAGMENT_SHADER, this._fragmentSource)
        const program = gl.createProgram()
        gl.attachShader(program, vertexShader)
        gl.attachShader(program, fragmentShader)
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(program))
        }
        this.program = program
    }

    uniformLocation(name) {
        if (name in this._uniformCache) return this._uniformCache[name]
        const location = this.gl.getUniformLocation(this.program, name)
        this._uniformCache[name] = location
        return location
    }

    _bindInputs(inTextures) {
        const gl = this.gl
        for (let i = 0; i < inTextures.length; i++) {
            inTextures[i]._bindTexture(i)
            const name = this.names[i] !== undefined ? this.names[i] : 'uInput' + i
            const location = this.uniformLocation(name)
            if (location) gl.uniform1i(location, i)
        }
    }

    _bindOutputs(outTextures) {
        const gl = this.gl

        if (outTextures.length === 0) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.viewport(0, 0, this.manager.width, this.manager.height)
            return
        }

        if (outTextures.length === 1) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, outTextures[0]._framebuffer)
            gl.viewport(0, 0, outTextures[0].width, outTextures[0].height)
            return
        }

        if (!this._framebuffer) this._framebuffer = gl.createFramebuffer()
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer)
        const attachments = []
        for (let i = 0; i < outTextures.length; i++) {
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, outTextures[i]._texture, 0)
            attachments.push(gl.COLOR_ATTACHMENT0 + i)
        }
        gl.drawBuffers(attachments)
        gl.viewport(0, 0, outTextures[0].width, outTextures[0].height)
    }

    _draw() {
        const gl = this.gl
        if (this.mode != "quad" && !this.count) throw new Error("program.count missing!")
        if (this.mode === 'quad') {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.manager._quadVertexBuffer)
            gl.enableVertexAttribArray(0)
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        } else if (this.mode === 'points') {
            gl.drawArrays(gl.POINTS, 0, this.count)
        } else if (this.mode === 'lines') {
            gl.drawArraysInstanced(gl.LINES, 0, 2, this.count)
        } else if (this.mode === 'many') {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.manager._quadVertexBuffer)
            gl.enableVertexAttribArray(0)
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count)
        } else throw new Error("ShaderProgram._draw got invalid mode " + this.mode)
    }

    /**
     * @param {ShaderTexture[]} [inTextures=[]] 
     * @param {ShaderTexture[]} [outTextures=[]] defaults to the canvas
     */
    run(inTextures = [], outTextures = []) {
        const gl = this.gl
        gl.useProgram(this.program)

        this._bindInputs(inTextures)
        this._bindOutputs(outTextures)

        for (const name of Object.keys(this.uniforms)) {
            const loc = this.uniformLocation(name)
            if (loc) this.uniforms[name](gl, loc)
        }

        this.setup?.()
        this._draw()
        this.cleanup?.()
    }

    destroy() {
        const gl = this.gl
        if (this.program) gl.deleteProgram(this.program)
        if (this._framebuffer) gl.deleteFramebuffer(this._framebuffer)
    }
}
//#endregion



//#region Camera
class Camera {
    x = 0
    y = 0
    z = 0.5 //half the screen!
    angle = 0
    pitch = 0
    screenW = 1920
    screenH = 1080
    FOV_DEGREES = 80

    get horizon() { return this.screenH / 2 + this.pitch }
    get FOV_RADIANS() { return this.FOV_DEGREES / 180 * Math.PI }
    get pixelsPerRadian() { return this.screenW / (this.FOV_DEGREES / 180 * Math.PI) }

    projectLinear(pX, pY, pZ) {
        const dx = pX - this.x
        const dy = pY - this.y
        const cosA = Math.cos(this.angle)
        const sinA = Math.sin(this.angle)
        const perp = dx * cosA + dy * sinA
        if (perp <= 1e-9) return null
        const lateral = -dx * sinA + dy * cosA
        const diff = Math.atan2(lateral, perp)
        const pixelsPerRadian = this.screenW / (this.FOV_DEGREES * ONEDEG)
        const horizon = this.screenH / 2 + this.pitch
        const screenX = this.screenW / 2 + diff * pixelsPerRadian
        const screenY = horizon + (this.z - pZ) * this.screenH / perp
        return { screenX, screenY, perp, diff, horizon, pixelsPerRadian }
    }

    projectPlanar(pX, pY, pZ, { allowSpecialCase = false } = {}) {
        const EPSILON = 1e-3
        const dx = pX - this.x
        const dy = pY - this.y
        const cosA = Math.cos(this.angle)
        const sinA = Math.sin(this.angle)
        let perp = dx * cosA + dy * sinA
        if (perp <= EPSILON) {
            if (!allowSpecialCase) return
            perp = EPSILON
        }
        const lateral = -dx * sinA + dy * cosA
        const diff = Math.atan2(lateral, perp)
        const focal = (this.screenW / 2) / Math.tan(this.FOV_DEGREES * ONEDEG / 2)
        const horizon = this.screenH / 2 + this.pitch
        const screenX = this.screenW / 2 + Math.tan(diff) * focal
        const screenY = horizon + (this.z - pZ) * this.screenH / perp
        return { screenX, screenY, perp, diff, horizon, pixelsPerRadian: focal }
    }
    project = this.projectPlanar

    unprojectLinear(screenX) {
        return (screenX - this.screenW / 2) / (this.screenW / (this.FOV_DEGREES * ONEDEG))
    }
    unprojectPlanar(screenX) {
        const focal = (this.screenW / 2) / Math.tan(this.FOV_DEGREES * ONEDEG / 2)
        return Math.atan((screenX - this.screenW / 2) / focal)
    }
    worldAt(screenX, screenY, pZ = 0) {
        const focal = (this.screenW / 2) / Math.tan(this.FOV_DEGREES * ONEDEG / 2)
        const horizon = this.screenH / 2 + this.pitch
        const diff = Math.atan((screenX - this.screenW / 2) / focal)
        const perp = (this.z - pZ) * this.screenH / (screenY - horizon)
        if (!(perp > 0)) return null
        const a = this.angle
        const t = Math.tan(diff)
        return {
            x: this.x + perp * (Math.cos(a) - t * Math.sin(a)),
            y: this.y + perp * (Math.sin(a) + t * Math.cos(a)),
        }
    }
    unproject = this.unprojectPlanar

    //#region rcGL
    static _rcGL(ctx, grid, camera, {
        PIXELPERSTRIPE = 1,
        hColor = "green", vColor = "darkgreen",
        collectRaycastResults = false,
        gridBases = null, //number grid, default 0
        gridHeights = null, //number grid, default 1
        gridColors = null, //[vert,hori] grid, default [vColor,hColor]
        gridImages = null, //Image or [vertImage,horiImage]
        gridFloors = null, //color grid (no images for now, this is neat enough)
        alwaysDrawColorsEvenIfImage = false,
        floorColor = "lightgray",
        skyColor = "lightblue",
    } = {}) {
        const {
            x, y, angle, screenW, screenH,
            FOV_DEGREES, pitch,
            FOV_RADIANS, horizon,
        } = camera
        const stripe = PIXELPERSTRIPE
        const collected = []
        const rayCount = (screenW / PIXELPERSTRIPE) | 0
        const diffRadians = Array.from({ length: rayCount }, (_, i) =>
            // -FOV_RADIANS / 2 + (i / (rayCount - 1) * FOV_RADIANS)) //was not evenly spaced
            camera.unproject(i * stripe + stripe / 2))
        const anglesToCast = diffRadians.map(x => x + angle)
        const colorDefaults = [vColor, hColor]
        ctx.fillStyle = floorColor
        ctx.fillRect(0, 0, screenW, screenH)
        ctx.fillStyle = skyColor
        ctx.fillRect(0, 0, screenW, horizon)

        //rays
        const rays = []
        const floorsStr = new Set()
        /*
        new Set(
        [[0, 0], [0, 1], [1, 0], [1, 1]]
            .map(v => [v[0] + x, v[1] + y])
            .map(v => v.map(Math.floor).join(","))
    )
    */
        for (let k = 0; k < rayCount; k++) {
            const r = rays[k] = Game._raycast(grid, x, y, anglesToCast[k])
            if (!r.hit) continue
            if (gridFloors) {
                // r.indicesList
                (r.indicesList)
                    // .slice(0, -1)
                    .forEach(k => {
                        floorsStr.add(k.join(","))
                    })
            }
        }
        //floors
        if (gridFloors) { // overculling
            floorsStr.forEach(str => {
                const [j, i] = str.split(",").map(Number)
                const color = gridFloors[j]?.[i]
                if (color) {
                    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
                    const pixels = corners.map(k => camera.project(k[0], k[1], 0,
                        // { allowSpecialCase: true }
                    ))
                    if (pixels.every(x => x)) {
                        ctx.beginPath()
                        ctx.moveTo(pixels[3].screenX, pixels[3].screenY)
                        ctx.fillStyle = color
                        pixels.forEach(k => ctx.lineTo(k.screenX, k.screenY))
                        ctx.fill()
                    }
                }
            })
        }
        //walls
        for (let k = 0; k < rayCount; k++) {
            const r = rays[k]
            if (!r) continue
            const i = r.lastIndex[0]
            const j = r.lastIndex[1]
            let cellHeight = gridHeights ? gridHeights[j][i] : 1
            let cellBase = gridBases ? gridBases[j][i] : 0
            const top = camera.project(r.pos[0], r.pos[1], cellHeight)
            const bot = camera.project(r.pos[0], r.pos[1], cellBase)
            if (!top || !bot) continue
            const perp = top.perp
            let img = gridImages?.[j]?.[i]
            const rectToDrawXYWH = [
                stripe * k, //should equal top.screenX anyways
                // top.screenX,
                top.screenY,
                stripe,
                bot.screenY - top.screenY
            ]
            if (alwaysDrawColorsEvenIfImage || !img) {
                ctx.fillStyle = (gridColors ? gridColors[j][i] : colorDefaults)[+r.isHorizontal]
                ctx.fillRect(...rectToDrawXYWH)
            }
            if (img) {
                if (Array.isArray(img)) img = img[+r.isHorizontal]
                const sourceXgrid = r.pos[+r.isHorizontal] % 1 //can't be negative: is also a grid coordinate
                let sourceX = (r.flipped ? 1 - sourceXgrid : sourceXgrid) * img.width
                //can't exceed the texture or there will be seams
                if (sourceX + stripe > img.width) sourceX = img.width - stripe
                ctx.drawImage(
                    img,
                    sourceX,
                    0,
                    img.width / rayCount,
                    img.height,
                    ...rectToDrawXYWH
                )
            }
            //floors bleed below //awful performance
            /*
            if (gridFloors) {
                let floorsFound = 0
                let EPSILON = 0
                const y0 = 1 + bot.screenY | 0
                for (let j = y0; j < screenH; j += stripe) {
                    const where = camera.worldAt(stripe * k, j, 0)
                    where.x = Math.floor(where.x - EPSILON)
                    where.y = Math.floor(where.y - EPSILON)
                    if (!where) continue
                    const color = gridFloors[where.y]?.[where.x]
                    if (!color) continue
                    ctx.fillStyle = color
                    ctx.fillRect(stripe * k, j, stripe, stripe)
                    floorsFound++
                }
                window.fff = floorsFound
            }
                */
            r.x = stripe * k
            r.k = k
            r.perp = perp
            collectRaycastResults && collected.push(r)
            r.x = stripe * k
            r.k = k
            r.perp = perp
            collectRaycastResults && collected.push(r)
        }

        return {
            collected, anglesToCast, rayCount, stripe, diffRadians,
            // floorsDrawn: floorsStr.size
        }
    }



    //#endregion
    //#region _raycastView
    /**@param {Camera} camera @param {CanvasRenderingContext2D} ctx  */
    static _raycastView(ctx, grid, camera, {
        PIXELPERSTRIPE = 1,
        hColor = "green", vColor = "darkgreen",
        collectRaycastResults = false,
        gridBases = null, //number grid, default 0
        gridHeights = null, //number grid, default 1
        gridColors = null, //[vert,hori] grid, default [vColor,hColor]
        gridImages = null, //Image or [vertImage,horiImage]
        gridFloors = null, //color grid (no images for now, this is neat enough)
        alwaysDrawColorsEvenIfImage = false,
        floorColor = "lightgray",
        skyColor = "lightblue",
    } = {}) {
        const {
            x, y, angle, screenW, screenH,
            FOV_DEGREES, pitch,
            FOV_RADIANS, horizon,
        } = camera
        const stripe = PIXELPERSTRIPE
        const collected = []
        const rayCount = (screenW / PIXELPERSTRIPE) | 0
        const diffRadians = Array.from({ length: rayCount }, (_, i) =>
            // -FOV_RADIANS / 2 + (i / (rayCount - 1) * FOV_RADIANS)) //was not evenly spaced
            camera.unproject(i * stripe + stripe / 2))
        const anglesToCast = diffRadians.map(x => x + angle)
        const colorDefaults = [vColor, hColor]
        ctx.fillStyle = floorColor
        ctx.fillRect(0, 0, screenW, screenH)
        ctx.fillStyle = skyColor
        ctx.fillRect(0, 0, screenW, horizon)

        //rays
        const rays = []
        const floorsStr = new Set(
            [[0, 0], [0, 1], [1, 0], [1, 1]]
                .map(v => [v[0] + x, v[1] + y])
                .map(v => v.map(Math.floor).join(","))
        )
        for (let k = 0; k < rayCount; k++) {
            const r = rays[k] = Game._raycast(grid, x, y, anglesToCast[k])
            if (!r.hit) continue
            if (gridFloors) {
                r.vIndicesList.concat(r.hIndicesList).forEach(k => {
                    floorsStr.add(k.join(","))
                })
            }
        }
        /*
        //floors
        if (gridFloors) { // still not working
            floorsStr.forEach(str => {
                const [j, i] = str.split(",").map(Number)
                const color = gridFloors[j]?.[i]
                if (color) {
                    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]
                    const pixels = corners.map(k => camera.project(k[0], k[1], 0,
                        // { allowSpecialCase: true }
                    ))
                    if (pixels.every(x => x)) {
                        ctx.beginPath()
                        ctx.moveTo(pixels[3].screenX, pixels[3].screenY)
                        ctx.fillStyle = color
                        pixels.forEach(k => ctx.lineTo(k.screenX, k.screenY))
                        ctx.fill()
                    }
                }
            })
        }
        */
        //walls
        for (let k = 0; k < rayCount; k++) {
            const r = rays[k]
            if (!r) continue
            const i = r.lastIndex[0]
            const j = r.lastIndex[1]
            let cellHeight = gridHeights ? gridHeights[j][i] : 1
            let cellBase = gridBases ? gridBases[j][i] : 0
            const top = camera.project(r.pos[0], r.pos[1], cellHeight)
            const bot = camera.project(r.pos[0], r.pos[1], cellBase)
            if (!top || !bot) continue
            const perp = top.perp
            let img = gridImages?.[j]?.[i]
            const rectToDrawXYWH = [
                stripe * k, //should equal top.screenX anyways
                // top.screenX,
                top.screenY,
                stripe,
                bot.screenY - top.screenY
            ]
            if (alwaysDrawColorsEvenIfImage || !img) {
                ctx.fillStyle = (gridColors ? gridColors[j][i] : colorDefaults)[+r.isHorizontal]
                ctx.fillRect(...rectToDrawXYWH)
            }
            if (img) {
                if (Array.isArray(img)) img = img[+r.isHorizontal]
                const sourceXgrid = r.pos[+r.isHorizontal] % 1 //can't be negative: is also a grid coordinate
                let sourceX = (r.flipped ? 1 - sourceXgrid : sourceXgrid) * img.width
                //can't exceed the texture or there will be seams
                if (sourceX + stripe > img.width) sourceX = img.width - stripe
                ctx.drawImage(
                    img,
                    sourceX,
                    0,
                    img.width / rayCount,
                    img.height,
                    ...rectToDrawXYWH
                )
            }

        }

        return {
            collected, anglesToCast, rayCount, stripe, diffRadians,
            // floorsDrawn: floorsStr.size
        }
    }
    //#endregion

    //#region _raycast
    static _raycast(grid, x, y, angle, { limit = 200 } = {}) {
        const EPSILON = 1e-9
        angle = angle - Math.floor(angle / TWOPI) * TWOPI
        if (angle > PI) angle -= TWOPI
        const tan = Math.tan(angle)
        let hClosestVector, vClosestVector, hClosestPos, vClosestPos, hStep, vStep, hHitPos, vHitPos, hHitVector, vHitVector, hHit, vHit, hDist, vDist, hFlipped, vFlipped
        const hIndicesList = []
        const vIndicesList = []
        //horizontal
        hFlipped = angle > 0
        const hdy = hFlipped ? (1 - (y % 1)) : -(y % 1)
        const hdx = hdy / tan
        hClosestVector = [hdx, hdy] //distance to closest hit
        hClosestPos = [x + hdx, y + hdy] //coordinates of closest hit
        hStep = hFlipped ? [1 / tan, 1] : [-1 / tan, -1]
        // hStep = angle > PI ? [-1 / tan, -1] : [1 / tan, 1]  //vector to next hit
        let hk = -1 + EPSILON
        while (hk++ < limit) {
            hHitPos = [hClosestPos[0] + hStep[0] * hk, hClosestPos[1] + hStep[1] * hk] //where it hits the closest
            const [i, j] = hHitPos.map(Math.floor)
            if (grid[j] == undefined || grid[j][i] == undefined) break
            hIndicesList.push([j, i])
            if (grid[j][i]) { hHit = true; break }
        }
        hHitVector = [hHitPos[0] - x, hHitPos[1] - y] //vector towards the ray's hit
        hDist = Math.hypot(...hHitVector)
        //vertical
        vFlipped = Math.abs(angle) > NINETYDEG
        const vdx = vFlipped ? -(x % 1) : (1 - (x % 1))
        const vdy = vdx * tan
        vClosestVector = [vdx, vdy]
        vClosestPos = [x + vdx, y + vdy]
        vStep = vFlipped ? [-1, -tan] : [1, tan]
        let vk = -1 + EPSILON
        while (vk++ < limit) {
            vHitPos = [vClosestPos[0] + vStep[0] * vk, vClosestPos[1] + vStep[1] * vk] //where it hits the closest
            const [i, j] = vHitPos.map(Math.floor)
            if (grid[j] == undefined || grid[j][i] == undefined) break
            vIndicesList.push([j, i])
            if (grid[j][i]) { vHit = true; break }
        }
        vHitVector = [vHitPos[0] - x, vHitPos[1] - y]
        vDist = Math.hypot(...vHitVector)

        const hit = vHit || hHit
        const isHorizontal = vDist < hDist
        const [pos, vector, dist, indicesList, flipped]
            = isHorizontal
                ?
                [vHitPos, vHitVector, vDist, vIndicesList, vFlipped]
                :
                [hHitPos, hHitVector, hDist, hIndicesList, hFlipped]
        const lastIndex = indicesList[indicesList.length - 1]
        const firstIndex = indicesList[0]
        indicesList.push(...(isHorizontal ? hIndicesList : vIndicesList).filter(
            k =>
                MM.between(k[0], firstIndex[0], lastIndex[0])
                && MM.between(k[1], firstIndex[1], lastIndex[1])
        ))

        return {
            hit, pos, vector, dist,
            isHorizontal,
            flipped, angle,
            indicesList,
            lastIndex,
            hIndicesList,
            vIndicesList,
        }
    }
    //#endregion
}





//#endregion