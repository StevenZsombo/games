//#region univ
var univ = {
    isOnline: false, //server is offline!
    PORT: 80,
    framerateUnlocked: true,
    dtUpperLimit: 1000 / 15,//1000 / 30,
    denybuttons: false,
    showFramerate: true,
    imageSmoothingEnabled: false,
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


class Game extends GameCore {
    //#region initialize_more
    initialize_more() { }
    settings = {
        PIXELPERSTRIPE: 1,
        viewWidth: this.WIDTH,
        viewHeight: this.HEIGHT,
        mapRows: 50,
        mapCols: 50,
        FOV: 80, //player property
        playerBaseSpeed: 2.5 / 1000,
        playerSprintSpeed: 10 / 1000,
        playerCrawlSpeed: 0.5 / 1000,
        playerTurnSpeed: 2.5 / 1000,
        mouseTurnSpeed: 2 / 1000,
        mousePitchSpeed: 1,
        pitchClampFactor: .8, //better not go above .8
        horizontalColor: "hsl(120 60% 30%)",
        verticalColor: "hsl(120 60% 40%)",
        darkenFactor: 0.95,
        floorColor: "gray",
        skyColor: "lightblue",
        tankControls: true,
        minimapFollowsPlayer: true,
        wallTextureSize: 64,
        crosshairDot: true,
        crosshairCross: false,
        crosshairColor: "black",
        guidance: "Edit this JSON then Ctrl+Enter",


    }

    async initialize_async() {
        await this.initPlayer()
        await this.initSprites()
        await this.initTextures()
        await this.initGL()
        await this.initCasting()
    }
    //#endregion
    initRaycast() {

    }
    async initCasting() {
        this.cast = ""
        let sprite
        const player = this.player
        const append = (x) => {
            if (this.cast == "") { //create sprite
                sprite = new Sprite(0, 0, 0.25, 0.25)
                sprite.z = .5 - .25 / 2
                const dist = .5
                sprite.update = function () {
                    const n = player.nose(dist)
                    this.x = n[0]
                    this.y = n[1]
                }
                const lm = sprite.latexManager = new LatexManager(this.cast)
                sprite.img = lm.img
                this.sprites.push(sprite)
                this.add_drawable(sprite, 0)

            }
            if (this.cast.length < 10) this.cast += x
            sprite.latexManager.tex =
                String.raw`\bbox[5px, border: 2px solid gray]{\color{red}{${this.cast}}}`
            // String.raw`\color{gray}{${this.cast}}\color{black}{\llap{\raise{1px}{${this.cast}}}\raise{2px}{${this.cast}}}` //nope
            // String.raw`\style{text-shadow: 2px 2px 0 #888; font-size: 2em;}{${this.cast}}`

        }
        const destroy = (sprite) => {
            this.remove_drawable(sprite)
            const ind = this.sprites.indexOf(sprite)
            if (ind !== -1) this.sprites.splice(ind, 1)
        }
        const conditions = {
            [64 * 4 * 2]: (x) => 100 % x == 0, //factor of 100,
            [64 * 4 * 2 + 64]: (x) => x % 7 == 0, //mult of 7
            [64 * 4 * 2 + 64 * 2]: x => Math.sqrt(x) == (Math.sqrt(x) | 0), //square number,
            [64 * 4 * 2 + 64 * 3]: x => x == 12, //12
            [64 * 4 * 3]: x => x % 2 == 0, //even,
            [64 * 4 * 3 + 64]: x => x % 2 == 1,//odd
            [64 * 4 * 3 + 64 * 2]: x => MM.isPrime(x), //prime
            [64 * 4 * 3 + 64 * 3]: x => x > 100, //>100
        }
        console.log(conditions)
        const shoot = (sprite) => {
            if (this.cast == "") return
            if (!sprite) return
            const speed = 0.005 //you can outrun it, hehe
            const [vx, vy] = [Math.cos, Math.sin].map(fn => fn(player.angle) * speed)
            const grid = this.grid
            const game = this
            const copy = sprite
            copy.value = +this.cast //mind the conversion
            sprite.update = function (dt) {
                this.x += vx * dt
                this.y += vy * dt
                const j = this.y | 0 //positive anyways
                const i = this.x | 0
                const gij = grid[j]?.[i]
                if (gij == undefined) { destroy(this) }
                else if (gij === true) {
                    if (conditions[game.gridImageIDs[j][i]]?.(this.value)) { grid[j][i] = false }
                    // console.log(j, i,
                    //     game.gridImageIDs[i][j],
                    //     conditions[game.gridImageIDs[j][i]]?.toString(),
                    //     conditions[game.gridImageIDs[j][i]]?.(this.value), grid[j][i])
                    destroy(copy)
                }
            }
            sprite = null
            this.cast = ""

        }
        Array(10).fill().map((_, i) => "" + i).forEach(x => {
            this.keyboarder.on_keydownDict[x] = () => append(x)
        })
        this.keyboarder.on_keydownDict["c"] = () => shoot(sprite)
    }
    async initPlayer() {
        this.player =
            Object.assign(new Camera(), {
                speed: this.settings.playerBaseSpeed,
                baseSpeed: this.settings.playerBaseSpeed,
                sprintSpeed: this.settings.playerSprintSpeed,
                crawlSpeed: this.settings.playerCrawlSpeed,
                turnSpeed: this.settings.playerTurnSpeed,
                radius: 0.2,
                reset: function () {
                    const good = game.arr().find(x => !x[2])
                    this.x = good[0] + .5
                    this.y = good[1] + .5
                },
            })
        this.arr = () => this.grid.flatMap((x, i) => x.map((v, j) => [j, i, v]))
        this.atlas = await Cropper.loadImageToNewCanvasPromise("atlas.png")

        this.createMap = () => {
            this.bsp = MM.bsp({ cols: this.settings.mapCols, rows: this.settings.mapRows, iterations: 8, minSize: 5 })
            this.grid = this.bsp.gridWithWallsTrue
            this.player.reset()
            this.gridBases = this.grid.map(x => x.map(_ => 0))
            this.gridHeights = this.grid.map(x => x.map(_ => 1))
            this.gridHues = this.grid.map(x => x.map(_ => 120))
            this.gridColors = this.grid.map((x, i) => x.map((_, j) =>
                [`hsl(${this.gridHues[j][i]} 50% 30%)`, `hsl(${this.gridHues[j][i]} 50% 40%)`]))
            this.gridImages = this.grid.map(x => x.map(_ => null))
            this.imgIDbank = [0, 1, 2, 3]
                .flatMap((x, _, a) => a.map((y, _) => x * this.settings.wallTextureSize + y * 256))//HARDCODED
            this.gridImageIDs = this.grid.map((x, j) => x.map((_, i) => {
                if (i == 0 || j == 0 || i == this.settings.mapCols - 1 || j == this.settings.mapRows - 1) return 0
                return this.imgIDbank[MM.randomInt(1, 15)]
            }))
            this.gridFloorsRGB = this.grid.map(x => x.map(_ =>
                [MM.randomInt(100, 220), MM.randomInt(100, 220), MM.randomInt(100, 220)]
            ))
            this.gridFloorsGL =
                new Float32Array(this.gridFloorsRGB.flat().flatMap(x => [...(x.map(k => k / 255)), -1]))
            this.gridFloors = this.gridFloorsRGB.map(x => x.map(y => `rgb(${y[0]}, ${y[1]}, ${y[2]})`))

        }
        this.refreshHue = (j, i) => {
            this.gridColors[j][i] =
                [`hsl(${this.gridHues[j][i]} 50% 30%)`, `hsl(${this.gridHues[j][i]} 50% 40%)`]
        }
        this.createMap()


        this.keyboarder.on_keyupDict["y"] = async () => {
            const copy = { ...this.settings }
            await GameEffects.editJSON(this.settings)
            if (this.settings.mapCols != copy.mapCols || this.settings.mapRows != copy.mapRows)
                this.createMap()
            this.player.FOV_DEGREES = this.settings.FOV
            this.player.baseSpeed = this.settings.playerBaseSpeed
            this.player.sprintSpeed = this.settings.playerSprintSpeed
            this.player.crawlSpeed = this.settings.playerCrawlSpeed
            this.player.turnSpeed = this.settings.playerTurnSpeed
        }


        this.framerate.button.centeratX(this.WIDTH - this.framerate.button.centerX)
        this.minimap = new GameWorld(new Rect(0, 0, 50, 50))
        this.minimap.screenRect.resize(500, 500)
        this.minimap.screenRect.topleftat(0, 0)
        this.minimap.screenRect = Button.fromRect(this.minimap.screenRect)
        this.minimap.make_button_on_screen_scroll_world_with_wheel(this.minimap.screenRect)
        this.mouser.on_wheel = () => {
            const sf = this.mouser.wheel > 0 ? 1.1 : 1 / 1.1
            this.minimap.worldRect.stretch(sf, sf)
        }
        this.minimap.make_button_on_screen_drag_world(this.minimap.screenRect)
        this.minimap.worldRect.stretch(.3, .3)
        this.minimap.screenRect.on_click = () => {
            this.settings.minimapFollowsPlayer = false
        }
        this.minimap.screenRect.on_release = () => {
            this.settings.minimapFollowsPlayer = true
        }
        this.add_drawable(this.minimap, 7)
        this.add_drawable(this.minimap.screenRect)
        const dot = (ctx, x, y, color = "purple", radius = 0.1) => {
            ctx.beginPath()
            ctx.fillStyle = color
            ctx.arc(x, y, radius, 0, TWOPI)
            ctx.fill()
        }
        const drawMinimap =/**@param {CanvasRenderingContext2D} ctx */ (ctx, grid) => {
            if (this.settings.minimapFollowsPlayer) {
                this.minimap.worldRect.centeratV(this.player)
            }
            for (let i = 0; i < grid.length; i++) {
                for (let j = 0; j < grid[0].length; j++) {
                    const value = grid[i][j]
                    if (typeof value === "string") ctx.fillStyle = value
                    else ctx.fillStyle = value ? "black" : "white"
                    ctx.fillRect(j, i, 1, 1)
                }
            }
            dot(ctx, this.player.x, this.player.y, "blue", 0.2)
            ctx.lineWidth = .05
            ctx.beginPath()
            ctx.moveTo(this.player.x, this.player.y)
            ctx.lineTo(this.player.x + Math.cos(this.player.angle) * 50, this.player.y + Math.sin(this.player.angle) * 50)
            ctx.strokeStyle = "blue"
            ctx.stroke()
            this.extraPoints?.forEach(x => dot(ctx, x[0], x[1], "green"))
            this.extraPoints?.splice(0)
            this.sprites.forEach(s => {
                dot(ctx, s.x, s.y, "red")
            })
        }
        this.minimap.add_drawable({ draw: (ctx) => drawMinimap(ctx, this.grid) })
        if (location.search.includes("l")) this.minimap.interactable = this.minimap.visible = false
        /**@type {GameWorld & {screenRect:Button}} */
        this.viewer = new GameWorld(new Rect(0, 0, this.settings.viewWidth, this.settings.viewHeight))
        this.viewer.screenRect = new Button({
            x: 0, y: 0, width: this.settings.viewWidth, height: this.settings.viewHeight,
            color: null, outline_color: "black", outline: 2,
        })
        this.add_drawable(this.viewer.screenRect)
        this.add_drawable(this.viewer)
        this.initRaycast()
        this.viewer.add_drawable({ draw: ctx => this.raycastView(ctx) }, 0)
        this.viewer.add_drawable({ //crosshair
            draw: ctx => {
                if (this.settings.crosshairDot)
                    dot(ctx, this.viewer.worldRect.cx, this.viewer.worldRect.cy,
                        this.settings.crosshairColor, 5
                    )
                if (!this.settings.crosshairCross) return
                ctx.fillStyle = this.settings.crosshairColor
                const { cx, cy } = this.viewer.worldRect
                const chhW = 2
                const chhH = 10
                ctx.fillRect(cx - chhW, cy - 2 * chhH, chhW * 2, chhH)
                ctx.fillRect(cx - chhW, cy + chhH, chhW * 2, chhH)
                ctx.fillRect(cx - 2 * chhH, cy - chhW, chhH, chhW * 2,)
                ctx.fillRect(cx + chhH, cy - chhW, chhH, chhW * 2,)


            }
        }, 8)
        this.viewer.screenRect.rightat(this.WIDTH)
        const sr = this.viewer.screenRect
        let lastX = null
        sr.on_click = () => {
            this.canvas.requestPointerLock?.()
                ?.then(() => this.settings.tankControls = false)
                ?.catch(() => GameEffects.popup("can't enter pointerlock yet", { moreButtonSettings: { color: "red" } }))

        }
        sr.on_drag = ({ x }) => {
            if (x == lastX) return
            if (lastX === null) { return lastX = x }
            const dx = x - lastX
            this.player.angle += dx * this.settings.mouseTurnSpeed
            lastX = x
        }
        sr.on_release = () => lastX = null
        document.addEventListener("mousemove", e => {
            if (document.pointerLockElement !== this.canvas) return
            this.player.angle += e.movementX * this.settings.mouseTurnSpeed
            this.player.pitch -= e.movementY * this.settings.mousePitchSpeed
            const clampFactor = this.settings.pitchClampFactor
            this.player.pitch = MM.clamp(this.player.pitch,
                -this.viewer.screenRect.height * clampFactor,
                this.viewer.screenRect.height * clampFactor
            )
        })
        document.addEventListener("pointerlockchange", () => {
            if (document.pointerLockElement !== this.canvas) {
                this.settings.tankControls = true
            }
        })

        this.keyboarder.on_keyupDict["t"] = () => this.settings.tankControls = !this.settings.tankControls
        this.keyboarder.on_keyupDict["f"] = () => MM.toggleFullscreen(true)
        this.keyboarder.on_keyupDict["v"] = () => {
            const planar = this.player.project === this.player.projectPlanar
            this.player.project = planar ? this.player.projectLinear : this.player.projectPlanar
            this.player.unproject = planar ? this.player.unprojectLinear : this.player.unprojectPlanar
        }
        this.keyboarder.on_keyupDict["b"] = () => {
            game.screen.imageSmoothingEnabled = !game.screen.imageSmoothingEnabled
        }
        this.info = new Button({
            width: 500, height: 500,
            x: 20, y: this.HEIGHT - 500,
            textSettings: { textAlign: "left", textBaseline: "bottom" },
            transparent: true,
            fontSize: 24,
            dynamicText: () =>
                `WASD - move`
                + `\nShift - sprint, Space - walk, R - jump`
                + `\nNumbers - begin incantation, C - cast spell!`
                + `\n Correct spell can destroy walls. Enemies do nothing for now.`
                + `\nT - tank controls ${this.settings.tankControls ? "ON" : "OFF"}, F - fullscreen`
                + `\nDev mode:\n QE - add/remove walls, U - fake flight`
                + `\nY - settings\nMinimap can be dragged & zoomed`
                + `\nV - projection type: ${this.player.project === this.player.projectLinear ? "linear" : "planar"}`
                + `\nB - AA ${game.screen.imageSmoothingEnabled ? "on" : "off"}`
                + `\nDisplay can be clicked for pointerlock`
                + "\n" + "x y angle".split(" ").flatMap(x => [x, ":", this.player[x].toPrecision(3), ","]).join("")
                + `stripeW:${this.stripe}`
                + "\nKnown issues: incantation glitchy movement when player moves"
        })
        this.add_drawable(this.info)

        const keys = "WASDF".split("")
        const basic = new Rect(0, this.HEIGHT - 80, 80, 80)
        keys.forEach((x, i) => {
            const b = Button.fromRect(basic)
            b.move(i * b.width, 0)
            b.txt = x
            b.on_click = () => this.keyboarder.heldLower[x.toLowerCase()] = true
            b.on_release = () => this.keyboarder.heldLower[x.toLowerCase()] = false
            if (x == "F") b.on_release = () => MM.toggleFullscreen(true)
            this.add_drawable(b)
            b.isBlocking = true
        })

        this.keyboarder.on_keyupDict["g"] = () => this.settings.PIXELPERSTRIPE = +prompt()
        this.keyboarder.on_keyupDict["p"] = async () => {
            const a = await cropper.filePicker()
            game.gridImages = game.grid.map(x => x.map(_ => a))
        }
    }
    async initGL() {
        const AA = true
        const sm = new ShaderManager(this.settings.viewWidth, this.settings.viewHeight, AA)
        const gl = this.gl = sm.gl
        sm.eraseOnRun = false

        const floorColors = sm.createTexture(this.settings.mapCols, this.settings.mapRows, "float")
        floorColors.write(this.gridFloorsGL)
        const DDA = sm.createTexture(
            this.settings.viewWidth / this.settings.PIXELPERSTRIPE | 0
        )

        const cam = this.player
        const prog = sm.linkQuad(undefined, `
            precision highp float;
            uniform sampler2D uFC;
            uniform sampler2D uDDA;
            uniform sampler2D uAtlas;
            out vec4 color;
            uniform vec3 campos;
            uniform float camangle;
            uniform float camsw;
            uniform float camsh;
            uniform float campitch;
            uniform float camrad;

            vec2 worldAt(float x, float y, float z){
                float focal = (camsw / 2.0) / tan(camrad / 2.0);
                float horizon = camsh / 2.0 + campitch;
                float diff = atan((x - camsw / 2.0) / focal);
                float perp = (campos.z - z) * (camsh) / (y - horizon);
                if (perp <= 0.0) return vec2(0,0);
                float a = camangle;
                float t = tan(diff);
                return vec2(campos.xy + perp * vec2(cos(a)-t*sin(a), sin(a)+t*cos(a)));
            }
            void project(){
            
            }
            void main(){
                vec2 co = gl_FragCoord.xy;
                co.y = camsh - co.y; //flip it!
                vec4 rrr = texelFetch(uDDA, ivec2(co.x,0),0);
                if (co.y < rrr.x){ //ceiling
                    vec2 wa = worldAt(co.x,co.y, 1.0); //assume cell height 1
                    color = texelFetch(uFC, ivec2(wa),0);
                    color.w = 1.0;
                    return;
                }
                if (co.y < rrr.y){ //wall
                    const float atlasWidth = ${this.atlas.width}.0;
                    float atlasOffX = mod(rrr.z, atlasWidth);
                    float atlasOffY = floor((rrr.z) / atlasWidth) * ${this.settings.wallTextureSize}.0;
                    // float atlasX = mod(rrr.z, ${this.settings.wallTextureSize}.0); //redundant
                    color =
                        texelFetch(uAtlas, 
                        ivec2(atlasOffX,atlasOffY) + 
                        ivec2(
                            0,
                            (co.y-rrr.y)/(rrr.x-rrr.y) * ${this.settings.wallTextureSize}.0
                            ),0);
                    color.rgb *= rrr.w; //darken
                    return;
                }
                // floor
                vec2 wa = worldAt(co.x,co.y,0.0);
                color = texelFetch(uFC, ivec2(wa),0);
                color = color * color * color ;
                color.w = 1.0;
                return;
            }

            `, {
            names: ["uFC", "uDDA", "uAtlas"],
            uniforms: {
                campos: (gl, l) => gl.uniform3f(l, cam.x, cam.y, cam.z),
                camangle: (gl, l) => gl.uniform1f(l, cam.angle,),
                camsw: (gl, l) => gl.uniform1f(l, cam.screenW),
                camsh: (gl, l) => gl.uniform1f(l, cam.screenH),
                campitch: (gl, l) => gl.uniform1f(l, cam.pitch),
                camrad: (gl, l) => gl.uniform1f(l, cam.FOV_RADIANS),
            }
        }
        )
        console.log(this.atlas)
        let wallGL = sm.createTextureFromImage(this.atlas)
        wallGL.isActive = true

        const execute = (ctx) => {
            this.rcRESULT &&
                DDA.write(new Float32Array(
                    this.rcRESULT.collected.flatMap(r => [r.top, r.bot, r.atlasX, r.isHorizontal ? 1 : this.settings.darkenFactor])
                ))
            prog.run([floorColors, DDA, wallGL])
            ctx.drawImage(sm.canvas, 0, 0)
        }
        this.glDrawable = {
            draw: execute.bind(this),
        }
        console.log("gl mode on")
        this.keyboarder.on_keyupDict["p"] = async () => {
            const old = wallGL
            wallGL = sm.createTextureFromImage(await cropper.filePicker())
            old.destroy()
        }
        this.viewer.add_drawable(this.glDrawable, 4)
        this.settings.floorColor = null



    }

    async initTextures() {
        const canvas = this.cropper.secondCanvas
        const ctx = this.cropper.ctx
        const SIZE = 128
        canvas.width = canvas.height = SIZE
        const xywh = [0, 0, SIZE, SIZE]
        const out = []
        for (let i = 0; i < 2; i++) {
            ctx.fillStyle = ["hsl(120 50% 50%)", "hsl(120 50% 35%)"][i]
            ctx.fillRect(...xywh)
            const linescoords = [
                [0, 0, 4, 0],
                [0, 1, 4, 1],
                [0, 2, 4, 2],
                [0, 3, 4, 3],
                [0, 4, 4, 4],
                [2, 0, 2, 1],
                [2, 2, 2, 3],
                [0, 1, 0, 2],
                [4, 1, 4, 2],
                [0, 3, 0, 4],
                [4, 3, 4, 4],

            ].map(x => x.map(c => c / 4 * SIZE))
            ctx.lineWidth = SIZE * 0.05 | 0
            const drawLine = (a, b, c, d, color) => {
                ctx.strokeStyle = color
                ctx.beginPath()
                ctx.moveTo(a, b + ctx.lineWidth * .5)
                ctx.lineTo(c, d + ctx.lineWidth * .5)
                ctx.stroke()
            }
            linescoords.forEach(x => drawLine(...x, "black"))
            out.push(this.cropper.asNewCanvas())
        }
        this.wallTexture = out
        this.gridImages.forEach(x => x.fill(this.wallTexture))
        // this.gridImageIDs.forEach(x => x.fill(0))
    }

    async initSprites() {
        this.sprites = []
        const drawAllSprites = (ctx) => {
            this.drawSprites(ctx, this.sprites, this.player) //this bit does not
            /*
                        this.sprites.values().forEach(s => //this bit works
                            this.drawSprite(ctx, s, this.player
            
                            ))
            */
        }
        this.viewer.add_drawable({ draw: drawAllSprites }, 6) //above the stripes

        const img = await Cropper.loadImagePromise("enemy.png")
        const s = new Sprite(0, 0, .3, .3)
        s.topleftatV(this.player)
        s.img = img
        this.sprites.push(s)
        s.speed = 1 / 1000
        s.update = (dt) => {
            if (s.speed <= 0) return
            const dx = s.x - this.player.x
            const dy = s.y - this.player.y
            const mag = Math.hypot(dx, dy)
            if (mag < .25) return
            /*
            if (this.g(ny | 0, s.x | 0, false)) s.y = ny
            const nx = s.x - dx * dt * s.speed / mag
            if (this.g(s.y | 0, nx | 0, false)) s.x = nx
            */
            const radius = s.width / 2
            const corners = [[radius, radius], [radius, -radius], [-radius, radius], [-radius, -radius]]
            const ny = s.y - dy * dt * s.speed / mag
            if (corners.every(x => this.g(ny + x[1] | 0, s.x + x[0] | 0, false))) s.y = ny
            const nx = s.x - dx * dt * s.speed / mag
            if (corners.every(x => this.g(s.y + x[1] | 0, nx + x[0] | 0, false))) s.x = nx
        }
        s.z = 0 //on the floor
        const freeCells = this.grid.flatMap((r, j) => r.map((c, i) => [j, i, c]))
            .filter(x => !x[2])
            .map(x => x.slice(0, 2))
        while (this.sprites.length < 2000) {
            const s = new Sprite(0, 0, .3, .3)
            // s.topleftat(MM.random(0, this.settings.mapCols), MM.random(0, this.settings.mapCols))

            s.z = 0
            const where = MM.choice(freeCells)
            s.x = where[1] + .5
            s.y = where[0] + .5
            this.cropper.recolor(img, [255, 0, 0], [0, 0, 0].map(_ => MM.randomInt(100, 255)))
            s.img = this.cropper.asNewCanvas()
            this.sprites.push(s)
        }
        this.keyboarder.on_keyupDict["x"] = () => { s.speed *= -1 }

        this.keyboarder.on_keyupDict["q"] = () => {
            const r = this.raycast(0)
            //shorten the ray by a wee bit
            let ray = r.vector.slice()
            const mag = Math.hypot(...ray)
            ray = ray.map(x => x * 0.1 / mag) //reverse and short
            const [i, j] = r.pos.map((x, i) => x - ray[i]).map(Math.floor)
            if (((this.player.x | 0) == i) && ((this.player.y | 0) == j)) return
            this.grid[j][i] = true
        }
        this.keyboarder.on_keyupDict["u"] = () => {
            this.player.z = (this.player.z + 1) % 4
        }

        this.keyboarder.on_keyupDict["e"] = () => {
            const r = this.raycast(0)
            if (!r.lastIndex) return
            const [j, i] = r.lastIndex
            this.grid[j][i] = false
        }
    }
    /**
     * @param {CanvasRenderingContext2D} ctx 
     * @param {Sprite[]} spritesArr 
     * @param {Camera} camera 
     */
    drawSprites(ctx, spritesArr, camera) {
        if (!spritesArr?.length) return
        const collected = this.rcRESULT.collected
        if (!collected) return
        const furthestWallPerp = Math.max(...collected.map(r => r.perp))
        const { FOV_RADIANS, screenH, screenW } = camera
        const halfFOV_RADIANS = 0.5 * FOV_RADIANS
        const projs = new Map()
        const filteredAndSorted = []
        spritesArr.forEach(s => {
            const proj = camera.project(s.x, s.y, s.z ?? 0, {
                cullDistance:
                    furthestWallPerp || 200 //hacky
            })
            if (!proj) return
            if (proj.perp > furthestWallPerp) return
            // if (Math.abs(proj.diff) > halfFOV_RADIANS) return //too agressive!!
            const halfSpriteWidth = Math.atan(s.width / 2 / proj.perp) //seems inevitable. not too expensive
            if (Math.abs(proj.diff) - halfSpriteWidth > halfFOV_RADIANS) return //might not be proper culling?
            proj.halfSpriteWidth = halfSpriteWidth
            projs.set(s, proj)
            filteredAndSorted.push([proj.perp, s])
        })
        filteredAndSorted.sort((a, b) => b[0] - a[0])
        filteredAndSorted.forEach((info) => {
            const s = info[1]
            const proj = projs.get(s)
            const { screenX, screenY, diff, horizon, pixelsPerRadian, halfSpriteWidth, perp } = proj
            const w = 2 * halfSpriteWidth * pixelsPerRadian
            const h = (s.height * screenH) / perp
            const top = screenY - h

            const fullStartX = screenX - w / 2
            const lowerBoundX = fullStartX
            const upperBoundX = fullStartX + w
            //no pixel hack here!
            //so fast lol! amazing
            let startX = null
            for (let i =
                Math.max(0, lowerBoundX / this.settings.PIXELPERSTRIPE | 0);
                i < collected.length; i++) {
                const r = collected[i]
                if (r.x > upperBoundX) return //nothing to draw, no break yet
                if (r.perp < perp) continue
                startX = r.x
                break
            }
            if (startX === null) return //nothing to draw
            let endX = 0 //reverse search
            for (let i =
                Math.min(collected.length - 1, upperBoundX / this.settings.PIXELPERSTRIPE + 1 | 0);
                i >= 0; i--) {
                const r = collected[i]
                if (r.x < startX) return //nothing to draw
                if (r.perp < perp) continue
                endX = r.x
                break
            }
            let startingPos = Math.max(startX, fullStartX)
            let endingPos = Math.min(endX, fullStartX + w)
            if (endingPos < startingPos) return
            let remainingWidth = endingPos - startingPos
            const img = s.img
            ctx.drawImage(
                img,
                (startingPos - fullStartX) / w * img.width,
                0,
                remainingWidth / w * img.width,
                img.height,
                startingPos,
                top,
                remainingWidth,
                h
            )
        })

        //legacy version, might come up


    }
    drawSpriteDEPR(ctx, sprite, camera
    ) {
        if (!sprite.img) return
        const proj = camera.project(sprite.x, sprite.y, sprite.z ?? 0)
        if (!proj) return
        const { screenX, screenY, perp, diff, horizon, pixelsPerRadian } = proj
        const FOV_RADIANS = camera.FOV_DEGREES * ONEDEG
        const halfSpriteWidth = Math.atan(sprite.width / 2 / perp)
        if (Math.abs(diff) - halfSpriteWidth > FOV_RADIANS / 2) return //fully offscreen


        const w = 2 * halfSpriteWidth * pixelsPerRadian
        const h = (sprite.height * camera.screenH) / perp
        const top = screenY - h

        if (!this.rcRESULT) return
        const fullStartX = screenX - w / 2
        const lowerBoundX = fullStartX
        const upperBoundX = fullStartX + w
        const needsToBeDrawn = this.rcRESULT.collected.filter(x =>
            x.perp > perp &&
            // x.dist > dist && //was incorrect
            x.x >= lowerBoundX && x.x <= upperBoundX
        )
        // console.log(needsToBeDrawn.map(x => x.k))
        if (!needsToBeDrawn.length) return
        const startX = needsToBeDrawn[0].x
        const endX = needsToBeDrawn.at(-1).x
        let startingPos = Math.max(startX, fullStartX)
        let endingPos = Math.min(endX, fullStartX + w)
        if (endingPos < startingPos) return
        let remainingWidth = endingPos - startingPos
        const img = sprite.img
        ctx.drawImage(
            img,
            (startingPos - fullStartX) / w * img.width,
            0,
            remainingWidth / w * img.width,
            img.height,
            startingPos,
            top,
            remainingWidth,
            h
        )
    }


    static _raycastView = Camera._rcGL

    static _raycast = Camera._raycast


    raycast(angleDiff = 0) {
        return Game._raycast(this.grid, this.player.x, this.player.y, this.player.angle + angleDiff)
    }

    raycastView(ctx) {
        const res = Game._raycastView(this.gl, ctx, this.grid, this.player,
            {
                PIXELPERSTRIPE: this.settings.PIXELPERSTRIPE,
                collectRaycastResults: true,
                hColor: this.settings.horizontalColor,
                vColor: this.settings.verticalColor,
                gridBases: this.gridBases,
                gridColors: this.gridColors,
                gridHeights: this.gridHeights,
                gridImages: this.gridImages,
                gridImageIDs: this.gridImageIDs,
                skyColor: this.settings.skyColor,
                floorColor: this.settings.floorColor,
                gridFloors: this.gridFloors,
                wallTextureSize: this.settings.wallTextureSize,
            }
        )
        this.extraPoints = res.collected?.map(x => x.pos)
        this.stripe = res.stripe.toPrecision(3)
        this.rcRESULT = res
    }
    //#endregion
    g(j, i, checkFor = true) {
        return this.grid[j] !== undefined && this.grid[j][i] !== undefined && this.grid[j][i] == checkFor
    }

    //#region update_more

    slidePlayerTo(nx, ny) {
        const currentY = this.player.y
        const nextX = nx
        const r = this.player.radius
        const vectors = [[r, r], [r, -r], [-r, r], [-r, -r]]
        if (vectors.every(([vx, vy]) => this.g(Math.floor(currentY + vx), Math.floor(nextX + vy), false))
        ) this.player.x = nx
        const currentX = this.player.x
        const nextY = ny
        if (vectors.every(([vx, vy]) => this.g(Math.floor(nextY + vx), Math.floor(currentX + vy), false))
        ) this.player.y = ny

    }
    update_more(dt) {
        this.sprites.forEach(s => s.update?.(dt))
        this.godmode()
        if (!this.player) return
        const h = this.keyboarder.heldLower
        if (this.settings.tankControls) {
            const velAng = h.a && !h.d ? -1 : h.d && !h.a ? 1 : 0
            if (velAng)
                this.player.angle += this.player.turnSpeed * dt * velAng
        } else {
            const wantToTurnTowardsAngle = h.a && !h.d ? -NINETYDEG : h.d && !h.a ? NINETYDEG : 0
            if (wantToTurnTowardsAngle) {
                const { x, y, angle: ang, speed } = this.player
                this.slidePlayerTo(
                    x + Math.cos(wantToTurnTowardsAngle + ang) * speed * dt,
                    y + Math.sin(wantToTurnTowardsAngle + ang) * speed * dt
                )
            }
        }
        let vel = h.w && !h.s ? 1 : h.s && !h.w ? -1 : 0
        if (vel) {
            this.player.speed = h[" "] ? this.player.crawlSpeed : (h.shift) ? this.player.sprintSpeed : this.player.baseSpeed
            const { x, y, angle: ang, speed } = this.player
            const nx = x + Math.cos(ang) * speed * dt * vel
            const ny = y + Math.sin(ang) * speed * dt * vel
            this.slidePlayerTo(nx, ny)
        }
        if (h.r && this.isGrounded) {
            this.isGrounded = false
            Anim.stepper(this.player, 800, "z", 0.5, .95, {
                lerp: t => 1 - (2 * t - 1) ** 2,
                add: this,
                on_end: () => this.isGrounded = true
            })

        }

    }
    isGrounded = true
    //#endregion


    godmode(dt) {
        return
        const h = this.keyboarder.heldLower
        const r = this.raycast(0)
        if (!r.hit) return
        const [i, j] = r.lastIndex


        if (h["5"]) {
            this.gridBases[j][i] += 0.1
            this.gridHeights[j][i] += 0.1
        }
        if (h["6"]) {
            this.gridBases[j][i] -= 0.1
            this.gridHeights[j][i] -= 0.1
        }
        if (h["7"]) {
            this.gridHeights[j][i] += 0.1
        }
        if (h["8"]) {
            this.gridHeights[j][i] -= 0.1
        }
        if (h["9"]) {
            this.gridHues[j][i] += 1
            this.refreshHue(j, i)
        }
        if (h["0"]) {
            this.gridHues[j][i] += 10
            this.refreshHue(j, i)
        }

    }

    //#region draw_more
    draw_more(screen) {






    }
    //#endregion

    //#region next_loop_more
    next_loop_more() {




    }//#endregion




    //
} //this is the last closing brace for class Game


class Sprite extends Rect {
    img = null
    z = 0

}


//#region dev options
/// dev options
const dev = {


}/// end of dev
