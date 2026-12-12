class ShaderManager {
    constructor(width, height) {
        this.canvas = document.createElement('canvas')
        this.width = this.canvas.width = width
        this.height = this.canvas.height = height

        this.gl = this.canvas.getContext('webgl2')
        this.gl.getExtension('EXT_color_buffer_float')

        this.BGCOLOR = [0, 0, 0, 1]
        this.eraseOnRun = true

        this._quadVertexBuffer = this._createQuadVertexBuffer()

        this.run_more = () => { }
    }

    _createQuadVertexBuffer() {
        const gl = this.gl
        const buffer = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
        return buffer
    }

    createTexture(type, width, height = 1) {
        return new ShaderTextureSimple(this.gl, type, width, height)
    }

    linkProgram(vertexSource, fragmentSource, opts = {}) {
        return new ShaderProgram(this, vertexSource, fragmentSource, opts)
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
}





class ShaderTexture {
    constructor(gl, type, width, height) {
        this.gl = gl;
        this.type = type;   // "float" | "int" | "uint"
        this.width = width;
        this.height = height;

        const isFloat = type === "float";
        const isInt = type === "int";

        const internalFormat = isFloat ? gl.RGBA32F : isInt ? gl.RGBA32I : gl.RGBA32UI;
        const format = isFloat ? gl.RGBA : gl.RGBA_INTEGER;
        const dataType = isFloat ? gl.FLOAT : isInt ? gl.INT : gl.UNSIGNED_INT;

        this._texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, dataType, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        this._framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this._texture, 0);

        this._pendingPromise = null;
    }

    _formatInfo() {
        const gl = this.gl;
        const isFloat = this.type === "float";
        const isInt = this.type === "int";
        return {
            format: isFloat ? gl.RGBA : gl.RGBA_INTEGER,
            type: isFloat ? gl.FLOAT : isInt ? gl.INT : gl.UNSIGNED_INT,
            Ctor: isFloat ? Float32Array : isInt ? Int32Array : Uint32Array,
        };
    }

    read(array) {
        const gl = this.gl;
        const { format, type, Ctor } = this._formatInfo();
        if (!array) array = new Ctor(this.width * this.height * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.readPixels(0, 0, this.width, this.height, format, type, array);
        return array;
    }

    write(array, x = 0, y = 0, width = this.width, height = this.height) {
        const gl = this.gl;
        const { format, type } = this._formatInfo();
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, width, height, format, type, array);
    }

    readAsync() {
        if (this._pendingPromise) return this._pendingPromise;

        const gl = this.gl;
        const { format, type, Ctor } = this._formatInfo();
        const byteSize = this.width * this.height * 16;

        const pbo = gl.createBuffer();
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo);
        gl.bufferData(gl.PIXEL_PACK_BUFFER, byteSize, gl.STREAM_READ);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        gl.readPixels(0, 0, this.width, this.height, format, type, 0);
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);

        this._pendingPromise = new Promise(resolve => {
            queueMicrotask(() => {
                const array = new Ctor(this.width * this.height * 4);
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

    destroy() {
        const gl = this.gl;
        gl.deleteTexture(this._texture);
        gl.deleteFramebuffer(this._framebuffer);
    }

    static constructImage(image, gl) {
        if (!image || !image.width || !image.height)
            throw new Error("constructImage: failed, broken image.");

        const tex = new ShaderTextureSimple(gl, "float", image.width, image.height);

        gl.bindTexture(gl.TEXTURE_2D, tex._texture);
        try {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
        } finally {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        tex.type = "image";
        return tex;
    }
}


class ShaderProgram {
    constructor(manager, vertexSource, fragmentSource, opts = {}) {
        this.manager = manager;
        this.gl = manager.gl;

        this.mode = opts.mode || 'quad';
        this.count = opts.count || 0;
        this.names = opts.names || [];
        this.uniforms = opts.uniforms || {};
        this.setup = opts.setup || null;
        this.cleanup = opts.cleanup || null;

        this._uniformCache = {};
        this._framebuffer = null;

        this._vertexSource = vertexSource;
        this._fragmentSource = fragmentSource;

        this.linkProgram();
    }

    _compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source.startsWith('#version 300 es') ? source : '#version 300 es\n' + source);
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
        this._uniformCache = {};
    }

    uniformLocation(name) {
        if (name in this._uniformCache) return this._uniformCache[name];
        const location = this.gl.getUniformLocation(this.program, name);
        this._uniformCache[name] = location;
        return location;
    }

    createUniform(name, func) {
        this.uniforms[name] = func;
        return this;
    }

    _bindInputs(inTextures) {
        const gl = this.gl;
        for (let i = 0; i < inTextures.length; i++) {
            inTextures[i]._bindRead(i);
            const name = this.names[i] !== undefined ? this.names[i] : 'uInput' + i;
            const location = this.uniformLocation(name);
            if (location) gl.uniform1i(location, i);
        }
    }

    _bindOutputs(outTextures) {
        const gl = this.gl;

        if (outTextures.length === 0) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, this.manager.width, this.manager.height);
            return;
        }

        if (outTextures.length === 1) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, outTextures[0]._framebuffer);
            gl.viewport(0, 0, outTextures[0].width, outTextures[0].height);
            return;
        }

        if (!this._framebuffer) this._framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this._framebuffer);
        const attachments = [];
        for (let i = 0; i < outTextures.length; i++) {
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, outTextures[i]._texture, 0);
            attachments.push(gl.COLOR_ATTACHMENT0 + i);
        }
        gl.drawBuffers(attachments);
        gl.viewport(0, 0, outTextures[0].width, outTextures[0].height);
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

    run(inTextures = [], outTextures = []) {
        const gl = this.gl;
        gl.useProgram(this.program);

        this._bindInputs(inTextures);
        this._bindOutputs(outTextures);

        for (const name of Object.keys(this.uniforms)) {
            const loc = this.uniformLocation(name);
            if (loc) this.uniforms[name](gl, loc);
        }

        if (this.setup) this.setup(this);
        this._draw();
        if (this.cleanup) this.cleanup(this);
    }

    destroy() {
        const gl = this.gl;
        if (this.program) gl.deleteProgram(this.program);
        if (this._framebuffer) gl.deleteFramebuffer(this._framebuffer);
    }
}