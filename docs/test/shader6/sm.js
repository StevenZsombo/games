class ShaderManager {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        /**@type {HTMLCanvasElement} */
        this.canvas = document.createElement('canvas');
        this.canvas.width = width;
        this.canvas.height = height;
        /**@type {WebGL2RenderingContext} */
        this.gl = this.canvas.getContext('webgl2');
        this.gl.getExtension('EXT_color_buffer_float');

        this.textures = {};
        this.programs = [];

        this.clearColor = [0, 0, 0, 1];
        this.clearOnRun = true;
        this.beforeRun = null;
        this.afterRun = null;

        this._quadVertexBuffer = this._createQuadVertexBuffer();
    }

    _createQuadVertexBuffer() {
        const gl = this.gl;
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW
        );
        return buffer;
    }

    createTexture(name, width, height = 1) {
        const texture = new ShaderTextureSimple(this.gl, width, height, name);
        this.textures[name] = texture;
        return texture;
    }

    createPingpong(name, width, height) {
        const pingpong = new ShaderTexturePingpong(this.gl, width, height, name);
        this.textures[name] = pingpong;
        return pingpong;
    }
    /**
     * Compiles a vertex/fragment pair, links it, and registers the resulting
     * ShaderProgram in `this.programs` (run order = array order). Returns the
     * program so you can keep a reference or call `destroy()` later.
     *
     * Both sources are GLSL ES 3.00. A `#version 300 es` line is prepended
     * automatically unless one is already present, so you can omit it.
     *
     * ── Inputs ──────────────────────────────────────────────────────────
     * Each texture in `opts.in` is bound to texture unit `i` and assigned to
     * a `sampler2D` uniform in the shader. The uniform name is taken from
     * `opts.uInputNames[i]` if provided, otherwise defaults to `uInput${i}`
     * (e.g. `uInput0`, `uInput1`). Names are resolved per-index; you can
     * name a subset and leave the rest default.
     *
     * Shader side:
     *   uniform sampler2D uInput0;   // or whatever uInputNames[0] is
     *   uniform sampler2D uInput1;
     *
     * ── Outputs ─────────────────────────────────────────────────────────
     * `opts.out` is an array of texture targets.
     *
     *   out: []            → draw to the canvas (default framebuffer).
     *   out: [tex]         → single-output pass into `tex`.
     *   out: [a, b, ...]   → multi-render-target (MRT) into `a`, `b`, …
     *
     * For N outputs, the fragment shader must declare N outputs at
     * `layout(location = 0..N-1)`:
     *
     *   layout(location = 0) out vec4 outA;
     *   layout(location = 1) out vec4 outB;
     *
     * When an output is a `ShaderTexturePingpong`, the program writes into
     * its `passive` side and the ping-pong swaps `active`/`passive` after
     * the draw. So a program with the same ping-pong in `in` and `out`
     * reads last frame's state, writes this frame's state, and advances
     * the ping-pong automatically.
     *
     * ── Modes ───────────────────────────────────────────────────────────
     *   'quad'   — draw 4 vertices from the manager's shared fullscreen-
     *              quad VBO (attribute location 0 is a vec2 `aPosition`).
     *              Use for fullscreen-per-texel passes.
     *   'points' — draw `count` points; the VS uses `gl_VertexID` and must
     *              set `gl_PointSize`. Do not declare vertex attributes.
     *   'lines'  — draw `count` instanced 2-vertex lines; the VS uses both
     *              `gl_InstanceID` (line index) and `gl_VertexID`
     *              (0 = start, 1 = end). Do not declare vertex attributes.
     *
     * ── Uniforms set automatically ──────────────────────────────────────
     *   uInput${i} / uInputNames[i]  sampler2D  (unit i, see Inputs above)
     *   uDt                          float      (if declared; current dt)
     *
     * Everything else (`uCount`, `uResolution`, `uMouse`, colors, etc.) is
     * set by you in `opts.setup(program)`, which runs after inputs and
     * outputs are bound and before the draw call. Use
     * `program.uniformLocation(name)` for cached lookups and
     * `program.gl` for the WebGL2 context.
     *
     * @param {string} vertexSource
     *        GLSL ES 3.00 vertex shader source. May omit `#version`.
     * @param {string} fragmentSource
     *        GLSL ES 3.00 fragment shader source. May omit `#version`.
     * @param {object} [opts]
     * @param {(ShaderTextureSimple|ShaderTexturePingpong)[]} [opts.in=[]]
     *        Input textures, bound to units 0, 1, 2, … in array order.
     * @param {(ShaderTextureSimple|ShaderTexturePingpong)[]} [opts.out=[]]
     *        Output textures, attached to COLOR_ATTACHMENT0..N-1. Empty
     *        array means draw to the canvas.
     * @param {'quad'|'points'|'lines'} [opts.mode='quad']
     *        Primitive shape for the draw call.
     * @param {number} [opts.count]
     *        Primitive count for 'points' and 'lines' modes. Defaults to
     *        `in[0].width * in[0].height` (particle count for an N×1
     *        state texture). Ignored for 'quad'.
     * @param {string[]} [opts.names=[]]
     *        Optional per-input sampler names. `uInputNames[i]`, when
     *        defined, is used instead of the default `uInput${i}`.
     *        Partial arrays are fine; missing entries fall back to the
     *        default. Extra entries beyond `in.length` are ignored.
     * @param {(program: ShaderProgram) => void} [opts.setup=null]
     *        Per-frame callback invoked after inputs/outputs are bound
     *        and before the draw. Use it to set program-specific uniforms
     *        and any other per-frame state.
     * @param {Object<string, function(WebGL2RenderingContext, WebGLUniformLocation): void>} [opts.uniforms={}]
     *        Per-frame uniform setter map. Keys are GLSL uniform names; values
     *        are functions `(gl, location) => void` called every frame after
     *        `setup`, before the draw. The `location` argument is cached once
     *        at link time and reused, so you never need to call
     *        `gl.getUniformLocation` yourself. Use this instead of `setup`
     *        when you want one uniform per entry rather than a single callback;
     *        either mechanism works. If a name doesn't correspond to a uniform
     *        in the linked program, `location` is `null` and the `gl.uniform*`
     *        call inside the function is a silent no-op (matching WebGL
     *        behavior).
     * @returns {ShaderProgram}
     *
     * @example
     * // Update pass (fullscreen quad → N×1 state texture)
     * const update = manager.linkProgram(updateVS, updateFS, {
     *     in:  [state],
     *     out: [state, neighbor],
     *     mode: 'quad',
     *     uInputNames: ['uState'],
     *     setup: (p) => {
     *         p.gl.uniform1i(p.uniformLocation('uCount'), particlesCount);
     *     }
     * });
     *
     * @example
     * // Draw pass (N points to the canvas)
     * const draw = manager.linkProgram(drawVS, drawFS, {
     *     in:  [state],
     *     out: [],
     *     mode: 'points',
     *     count: particlesCount,
     *     uInputNames: ['uState'],
     *     setup: (p) => {
     *         p.gl.uniform1i(p.uniformLocation('uCount'), particlesCount);
     *     }
     * });
     *
     * @example
     * // Canvas draw of N instanced lines
     * const lines = manager.linkProgram(lineVS, lineFS, {
     *     in:  [state, neighbor],
     *     out: [],
     *     mode: 'lines',
     *     count: particlesCount,
     *     uInputNames: ['uState', 'uNeighbor']
     * });
     */
    linkProgram(vertexSource, fragmentSource, opts = {}) {
        const program = new ShaderProgram(this, vertexSource, fragmentSource, opts);
        this.programs.push(program);
        return program;
    }

    _addExistingProgram(program) {
        this.programs.push(program);
        return program;
    }

    getTexture(name) {
        return this.textures[name];
    }

    snapshot(name) {
        return this.textures[name].read();
    }

    feed(name, array) {
        this.textures[name].write(array);
    }

    run(dt) {
        const gl = this.gl;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.width, this.height);
        if (this.clearOnRun) {
            gl.clearColor(
                this.clearColor[0],
                this.clearColor[1],
                this.clearColor[2],
                this.clearColor[3]
            );
            gl.clear(gl.COLOR_BUFFER_BIT);
        }
        if (this.beforeRun) this.beforeRun(this);
        for (const program of this.programs) program.run(dt);
        if (this.afterRun) this.afterRun(this);
    }
}

class ShaderTextureSimple {
    /**@param {WebGL2RenderingContext} gl  */
    constructor(gl, width, height, name) {
        this.gl = gl;
        this.name = name;
        this.width = width;
        this.height = height;

        this._texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        this._framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.framebufferTexture2D(
            gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this._texture, 0
        );
    }

    read(array) {
        const gl = this.gl;
        if (!array) array = new Float32Array(this.width * this.height * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.readPixels(0, 0, this.width, this.height, gl.RGBA, gl.FLOAT, array);
        return array;
    }

    write(array) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.width, this.height, gl.RGBA, gl.FLOAT, array);
    }

    _bindRead(unit) {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        return unit;
    }

    _getWriteTexture() {
        return this._texture;
    }

    destroy() {
        const gl = this.gl;
        gl.deleteTexture(this._texture);
        gl.deleteFramebuffer(this._framebuffer);
    }
}

class ShaderTexturePingpong {
    /**@param {WebGL2RenderingContext} gl  */
    constructor(gl, width, height, name) {
        this.gl = gl;
        this.name = name;
        this.width = width;
        this.height = height;
        this.active = new ShaderTextureSimple(gl, width, height, name + '.active');
        this.passive = new ShaderTextureSimple(gl, width, height, name + '.passive');
    }

    read(array) {
        return this.active.read(array);
    }

    write(array) {
        this.active.write(array);
        this.passive.write(array);
    }

    swap() {
        const tmp = this.active;
        this.active = this.passive;
        this.passive = tmp;
    }

    _bindRead(unit) {
        return this.active._bindRead(unit);
    }

    _getWriteTexture() {
        return this.passive._texture;
    }

    destroy() {
        this.active.destroy();
        this.passive.destroy();
    }
}

class ShaderProgram {
    /**@param {ShaderManager} manager */
    constructor(manager, vertexSource, fragmentSource, opts = {}) {
        this.manager = manager;
        this.gl = manager.gl;

        this.in = opts.in || [];
        this.out = opts.out || [];
        this.mode = opts.mode || 'quad';
        this.count = opts.count !== undefined
            ? opts.count
            : (this.in[0] ? this.in[0].width * this.in[0].height : 0);
        this.names = opts.names || [];
        this.setup = opts.setup || null;


        this.dt = 0;
        this.program = null;
        this._framebuffer = null;
        this._uniformCache = {};
        this._vertexSource = vertexSource;
        this._fragmentSource = fragmentSource;

        this.linkProgram();

        this.uniforms = opts.uniforms ?? {};
        this._uniformsLocations = {};
        this._uniformCache = {};
        for (const name of Object.keys(this.uniforms)) {
            this.createUniform(name, this.uniforms[name]);
        }
    }

    _compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(
            shader,
            source.startsWith('#version 300 es') ? source : '#version 300 es\n' + source
        );
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            console.error('Source:\n' + source);
        }
        return shader;
    }

    linkProgram() {
        const gl = this.gl;
        if (this.program) gl.deleteProgram(this.program);

        const vertexShader = this._compileShader(gl.VERTEX_SHADER, this._vertexSource);
        const fragmentShader = this._compileShader(gl.FRAGMENT_SHADER, this._fragmentSource);
        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('Program link error:', gl.getProgramInfoLog(program));
        }
        this.program = program;

        if (this.out.length > 0 && !this._framebuffer) {
            this._framebuffer = gl.createFramebuffer();
        }
    }
    createUniform(name, func) {
        this.uniforms[name] = func;
        this._uniformsLocations[name] = this.gl.getUniformLocation(this.program, name);
        return this;
    }
    uniformLocation(name) {
        if (name in this._uniformCache) return this._uniformCache[name];
        const location = this.gl.getUniformLocation(this.program, name);
        this._uniformCache[name] = location;
        return location;
    }

    _bindInputs() {
        const gl = this.gl;
        for (let i = 0; i < this.in.length; i++) {
            const unit = this.in[i]._bindRead(i);
            const name = this.names[i] !== undefined ? this.names[i] : 'uInput' + i;
            const location = this.uniformLocation(name);
            if (location) gl.uniform1i(location, unit);
        }
    }

    _bindOutputs() {
        const gl = this.gl;
        if (this.out.length === 0) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, this.manager.width, this.manager.height);
            return;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        const attachments = [];
        for (let i = 0; i < this.out.length; i++) {
            gl.framebufferTexture2D(
                gl.FRAMEBUFFER,
                gl.COLOR_ATTACHMENT0 + i,
                gl.TEXTURE_2D,
                this.out[i]._getWriteTexture(),
                0
            );
            attachments.push(gl.COLOR_ATTACHMENT0 + i);
        }
        gl.drawBuffers(attachments);
        gl.viewport(0, 0, this.out[0].width, this.out[0].height);
    }

    _draw() {
        const gl = this.gl;
        if (this.mode === 'quad') {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.manager._quadVertexBuffer);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else if (this.mode === 'points') {
            gl.drawArrays(gl.POINTS, 0, this.count);
        } else if (this.mode === 'lines') {
            gl.drawArraysInstanced(gl.LINES, 0, 2, this.count);
        }
    }

    run(dt) {
        const gl = this.gl;
        gl.useProgram(this.program);
        this.dt = dt;

        const dtLocation = this.uniformLocation('uDt');
        if (dtLocation) gl.uniform1f(dtLocation, dt);

        this._bindInputs();
        this._bindOutputs();

        for (const name of Object.keys(this.uniforms)) {
            this.uniforms[name](gl, this._uniformsLocations[name]);
        }
        if (this.setup) this.setup(this);
        this._draw();

        for (let i = 0; i < this.out.length; i++) {
            if (this.out[i] instanceof ShaderTexturePingpong) this.out[i].swap();
        }
    }

    destroy() {
        const gl = this.gl;
        if (this.program) gl.deleteProgram(this.program);
        if (this._framebuffer) gl.deleteFramebuffer(this._framebuffer);
    }
}

class ShaderSnippets {
    static quad_VS_nothing = (highp = true) =>
        `precision ${highp ? "highp" : "mediump"} float;
    layout(location = 0) in vec2 pos;
    void main(){ gl_Position = vec4(pos,0.0,1.0); }`

    static tf = (sampler2Dname, indexName) =>
        `texelFetch(${sampler2Dname}, ivec2(${indexName},0),0)`

    static tfW = (sampler2Dname, indexName, widthName) =>
        `texelFetch(${sampler2Dname},ivec2(${indexName} % ${widthName}, ${indexName} / ${widthName}),0)`
    static posWH = (vec2name, w, h) => //flips Y
        `vec4((${vec2name}) / vec2(${w}.0, ${h}.0) * 2.0 - 1.0, 0.0, 1.0) * vec4(1.0, -1.0, 1.0, 1.0);`
    static squareDist = (a, b) =>
        `(${a}-${b})*(${a}-${b})`
}