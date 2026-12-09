class ShaderStuff {
    constructor(stateSize, canvasWidth, canvasHeight, writeOnlySize) {
        this.stateSize = stateSize;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.writeOnlySize = writeOnlySize;

        this.canvas = document.createElement('canvas');
        this.canvas.width = canvasWidth;
        this.canvas.height = canvasHeight;
        document.body.appendChild(this.canvas);

        this.gl = this.canvas.getContext('webgl2');
        this.gl.getExtension('EXT_color_buffer_float');

        this.pocketA = {
            texture: this._createTexture(stateSize, 1),
            framebuffer: null
        };
        this.pocketB = {
            texture: this._createTexture(stateSize, 1),
            framebuffer: null
        };
        this.texWriteOnly = this._createTexture(writeOnlySize, 1);

        this.pocketA.framebuffer = this._createFramebuffer(this.pocketA.texture, this.texWriteOnly);
        this.pocketB.framebuffer = this._createFramebuffer(this.pocketB.texture, this.texWriteOnly);

        this.quadVertexBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.quadVertexBuffer);
        this.gl.bufferData(
            this.gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            this.gl.STATIC_DRAW
        );

        this.updatePrograms = [];
        this.drawPrograms = [];
        this.drawPointsPrograms = [];

        this.update_before = null;
        this.update_after = null;
        this.draw_before = null;
        this.draw_after = null;
    }

    _createTexture(width, height) {
        const gl = this.gl;
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return texture;
    }

    _createFramebuffer(stateTexture, writeOnlyTexture) {
        const gl = this.gl;
        const framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stateTexture, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, writeOnlyTexture, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        return framebuffer;
    }

    _compileShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', gl.getShaderInfoLog(shader));
            console.error('Source:\n' + source);
        }
        return shader;
    }
    /**
     * Compiles, links, and optionally attaches a per-program setup callback.
     *
     * `#version 300 es` is prepended automatically — do NOT include it.
     *
     * `setup(program)` runs every time the class draws with this program,
     * AFTER `gl.useProgram(program)` and AFTER `uState`/`uDt` are bound.
     * Access the context via `this.gl` inside the callback (bind it, or use
     * an arrow function so `this` is the ShaderStuff instance).
     *
     * @param {string} vertexSource   GLSL ES 3.00 vertex shader, no `#version`.
     * @param {string} fragmentSource GLSL ES 3.00 fragment shader, no `#version`.
     * @param {function(WebGLProgram): void} [setup]
     * @returns {WebGLProgram}
     */
    linkProgram(vertexSource, fragmentSource, setup) {
        const gl = this.gl;
        const vertexShader = this._compileShader(gl.VERTEX_SHADER,
            "#version 300 es\n" + vertexSource);
        const fragmentShader = this._compileShader(gl.FRAGMENT_SHADER,
            "#version 300 es\n" + fragmentSource);
        const program = gl.createProgram();
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.log('Program link error:', gl.getProgramInfoLog(program));
        }
        program.__setup = setup || null;
        return program;
    }


    _bindSampler(location, texture, unit) {
        const gl = this.gl;
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(location, unit);
    }

    _bindQuadVertexBuffer() {
        const gl = this.gl;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVertexBuffer);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }

    _drawFullscreenQuad() {
        this._bindQuadVertexBuffer();
        this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
    }

    feed(array) {
        const gl = this.gl;
        gl.bindTexture(gl.TEXTURE_2D, this.pocketA.texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.stateSize, 1, gl.RGBA, gl.FLOAT, array);
        gl.bindTexture(gl.TEXTURE_2D, this.pocketB.texture);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.stateSize, 1, gl.RGBA, gl.FLOAT, array);
    }

    update(dt) {
        const gl = this.gl;
        if (this.update_before) this.update_before();
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.pocketB.framebuffer);
        gl.viewport(0, 0, this.stateSize, 1);
        for (const program of this.updatePrograms) {
            gl.useProgram(program);
            const uStateLoc = gl.getUniformLocation(program, 'uState');
            this._bindSampler(uStateLoc, this.pocketA.texture, 0);
            const uDtLoc = gl.getUniformLocation(program, 'uDt');
            if (uDtLoc !== null) gl.uniform1f(uDtLoc, dt);
            if (program.__setup) program.__setup(gl, program);
            this._drawFullscreenQuad();
        }
        if (this.update_after) this.update_after();
        const temp = this.pocketA;
        this.pocketA = this.pocketB;
        this.pocketB = temp;
    }

    draw() {
        const gl = this.gl;
        if (this.draw_before) this.draw_before();
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, this.canvasWidth, this.canvasHeight);

        for (const program of this.drawPrograms) {
            gl.useProgram(program);
            const uStateLoc = gl.getUniformLocation(program, 'uState');
            this._bindSampler(uStateLoc, this.pocketA.texture, 0);
            if (program.__setup) program.__setup(program);
            this._drawFullscreenQuad();
        }

        for (const program of this.drawPointsPrograms) {
            gl.useProgram(program);
            const uStateLoc = gl.getUniformLocation(program, 'uState');
            this._bindSampler(uStateLoc, this.pocketA.texture, 0);
            if (program.__setup) program.__setup(program);
            gl.drawArrays(gl.POINTS, 0, this.stateSize);
        }

        if (this.draw_after) this.draw_after();
    }

    snapshot() {
        const gl = this.gl;
        const data = new Float32Array(this.stateSize * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.pocketA.framebuffer);
        gl.readPixels(0, 0, this.stateSize, 1, gl.RGBA, gl.FLOAT, data);
        return data;
    }

    snapshotWriteOnly() {
        const gl = this.gl;
        const data = new Float32Array(this.writeOnlySize * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.pocketB.framebuffer);
        gl.readPixels(0, 0, this.writeOnlySize, 1, gl.RGBA, gl.FLOAT, data);
        return data;
    }
}