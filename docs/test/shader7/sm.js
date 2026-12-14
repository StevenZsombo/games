//#region ShaderManager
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

    createPingpong(name, width, height = 1) {
        const pingpong = new ShaderTexturePingpong(this.gl, width, height, name);
        this.textures[name] = pingpong;
        return pingpong;
    }
    /**
     * @param {string} vertexSource
     *        May omit `#version`
     * @param {string} fragmentSource
     *        May omit `#version`
     * @param {object} [opts]
     * @param {(ShaderTextureSimple|ShaderTexturePingpong)[]} [opts.in=[]]
     *        uniform sampler2D uInput0 (or names[0] if set) and so on.
     * @param {(ShaderTextureSimple|ShaderTexturePingpong)[]} [opts.out=[]]
     *        Output textures || draw to canvas.
     *        Each pixel is vec4
     * @param {'quad'|'points'|'lines'} [opts.mode='quad']
     * mode = 'quad':
     *        VS: Runs 4 times, painting per-pixel in the FS. Just use the snippet.
     *        FS:
     *        (reads) gl_FragCoord // WH mathY
     *        (writes) layout(location = 0) out whatever || gl_FragColor
     * mode = 'lines':
     *        VS: 
     *        Runs 2*count times.
     *        (reads) gl_VertexID // (0 to count)
     *        (reads) gl_InstanceID // (0 to 1)
     *        (writes) gl_Position = vec4( x, y, 0.0, 1.0) // (-1 -> 1) mathY
     *        (neat) all non-flat outputs are interpolated automatically
     *        FS:
     *        (reads) gl_FragCoord // WH mathY
     *        (writes) gl_FragColor
     * mode = 'points':
     *        VS:
     *        Runs count times.
     *        (reads) gl_VertexID // (0 to count)
     *        (writes) gl_PointSize // in pixels
     *        (writes) gl_Position // (0 -> 1) mathY
     *        FS:
     *        (reads) gl_FragCoord // WH mathY
     *        (reads) gl_PointCoord // ??? does it tho?
     *        (writes) gl_FragColor
     * mode = 'many':
     *        VS:
     *        Runs 4*count times (4 corners × count instances).
     *        (reads) layout(location = 0) in vec2 pos // (-1..-1)..(1,1), the quad corner
     *        (reads) gl_VertexID // 0..3, which corner
     *        (reads) gl_InstanceID // 0..count-1, which copy
     *        (writes) gl_Position
     *        FS:
     *        (reads) gl_FragCoord // WH mathY
     *        (reads) gl_PointCoord // NO — not a point sprite
     *        (writes) whatever
     * @param {number} [opts.count]
     *        Primitive count for 'points' and 'lines' modes. Defaults to
     *        `in[0].width * in[0].height`. Ignored for 'quad'.
     * @param {string[]} [opts.names=[]]
     *        uniform sampler2D names[0]
     * @param {(program: ShaderProgram) => void} [opts.setup=null]
     *        run = () => {_bind* -> _uniforms* -> setup() -> execute the program.}
     * @param {Object<string, function(WebGL2RenderingContext, WebGLUniformLocation): void>} [opts.uniforms={}]
     *        {uWhatever : (gl,loc) => gl.uniform*(loc, value)}
     * @returns {ShaderProgram}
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

    snapshotAsync(name) {
        return this.textures[name].readAsync();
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

//#region  ShaderTextureSimple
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

        this._pendingPromise = null;
    }

    read(array) {
        const gl = this.gl;
        if (!array) array = new Float32Array(this.width * this.height * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.readPixels(0, 0, this.width, this.height, gl.RGBA, gl.FLOAT, array);
        return array;
    }

    write(array, x = 0, y = 0, width = this.width, height = this.height) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, gl.RGBA, gl.FLOAT, array);
    }

    readAsync() {
        if (this._pendingPromise) return this._pendingPromise;

        const gl = this.gl;
        const byteSize = this.width * this.height * 16;
        const pbo = gl.createBuffer();
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
        gl.bufferData(gl.PIXEL_PACK_BUFFER, byteSize, gl.STREAM_READ);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.readPixels(0, 0, this.width, this.height, gl.RGBA, gl.FLOAT, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);

        this._pendingPromise = new Promise(resolve => {
            queueMicrotask(() => {
                const array = new Float32Array(this.width * this.height * 4);
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
                gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, array);
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
                gl.deleteBuffer(pbo);
                this._pendingPromise = null;
                resolve(array);
            });
        });

        return this._pendingPromise;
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

    static constructImage(image, gl) {
        if (!image || !image.width || !image.height)
            throw new Error("constructImage: failed, broken image.")
        const texture = new ShaderTextureSimple(gl, image.width, image.height, 'image');
        gl.bindTexture(gl.TEXTURE_2D, texture._texture);
        try {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
        } finally {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return texture;
    }
}
//#endregion

//#region ShaderTexturePingpong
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

    write(array, x = 0, y = 0, width = this.width, height = this.height) {
        this.active.write(array, x, y, width, height);
        this.passive.write(array, x, y, width, height);
    }

    readAsync() {
        return this.active.readAsync();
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
//#endregion

//#region ShaderProgram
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
        } else if (this.mode === 'many') {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.manager._quadVertexBuffer);
            gl.enableVertexAttribArray(0);
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
        }
    }
    isRunning = true
    run(dt) {
        if (!this.isRunning) return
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
//#endregion



//#region demos
(async () => {
    return "nada"
    // --- setup ---
    const img = new Image();
    img.src = 'myimage.png';
    await img.decode();
    const imgTex = ShaderTextureSimple.constructImage(img, sm.gl);

    const N = 100;
    const transforms = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
        transforms[i * 4 + 0] = Math.random() * 600;   // x
        transforms[i * 4 + 1] = Math.random() * 600;   // y
        transforms[i * 4 + 2] = 32 + Math.random() * 32;  // w
        transforms[i * 4 + 3] = 32 + Math.random() * 32;  // h
    }
    const transformTex = sm.createTexture('transforms', N, 1);
    transformTex.write(transforms);

    // --- the instanced blit program ---
    sm.linkProgram(
        `precision highp float;
     layout(location = 0) in vec2 pos;
     uniform sampler2D uTransforms;
     uniform vec2 uCanvasSize;
     out vec2 vUV;
     void main() {
         vec4 t = texelFetch(uTransforms, ivec2(gl_InstanceID, 0), 0);   // (x,y,w,h)
         vUV = pos * 0.5 + 0.5;
         vec2 pixel = t.xy + vUV * t.zw;
         vec2 clip = pixel / uCanvasSize * 2.0 - 1.0;
         clip.y *= -1.0;
         gl_Position = vec4(clip, 0.0, 1.0);
     }`,
        `precision highp float;
     uniform sampler2D uImage;
     in vec2 vUV;
     out vec4 color;
     void main() {
         color = texture(uImage, vUV);
     }`,
        {
            in: [imgTex, transformTex],
            names: ['uImage', 'uTransforms'],
            mode: 'many',
            count: N,
            uniforms: {
                uCanvasSize: (gl, loc) => gl.uniform2f(loc, sm.width, sm.height),
            }
        }
    );




})()

//#endregion