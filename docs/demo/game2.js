//#region univ
var univ = {
    isOnline: false, //server is offline!
    PORT: 80,
    framerateUnlocked: false,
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
        horizontalColor: "hsl(120 60% 30%)",
        verticalColor: "hsl(120 60% 40%)",
        floorColor: "gray",
        skyColor: "lightblue",
        tankControls: true,
        minimapFollowsPlayer: true,
        guidance: "Edit this JSON then Ctrl+Enter"

    }

    async initialize_async() {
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
            this.gridFloors = this.grid.map(x => x.map(y => MM.randomColor()))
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
        this.viewer.add_drawable({ draw: ctx => this.raycastView(ctx) })
        this.viewer.add_drawable({ //crosshair
            draw: ctx => dot(ctx, this.viewer.worldRect.cx, this.viewer.worldRect.cy,
                "black", 5
            )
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
            const clampFactor = .8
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
                `WASD - move\nT - tank controls ${this.settings.tankControls ? "ON" : "OFF"}`
                + `\nY - settings\nMinimap can be dragged & zoomed`
                + `\nV - projection type: ${this.player.project === this.player.projectLinear ? "linear" : "planar"}`
                + `\nB - AA ${game.screen.imageSmoothingEnabled ? "on" : "off"}`
                + `\nDisplay can be clicked for pointerlock`
                + "\n" + "x y angle".split(" ").flatMap(x => [x, ":", this.player[x].toPrecision(3), ","]).join("")
                + `stripeW:${this.stripe}`
                + "\n567890"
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

        await this.initSprites()
        await this.initTextures()
    }
    //#endregion
    initRaycast() {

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
    }

    async initSprites() {
        this.sprites = new Set()
        const drawAllSprites = (ctx) => {
            this.sprites.values().forEach(s =>
                this.drawSprite(ctx, s, this.player

                ))
        }
        this.viewer.add_drawable({ draw: drawAllSprites }, 6) //above the stripes

        const img = await Cropper.loadImagePromise("enemy.png")
        const s = new Sprite(0, 0, .3, .3)
        s.topleftatV(this.player)
        s.img = img
        this.sprites.add(s)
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

        this.keyboarder.on_keyupDict["e"] = () => {
            const r = this.raycast(0)
            if (!r.lastIndex) return
            const [j, i] = r.lastIndex
            this.grid[j][i] = false
        }
    }
    spritesAsArray() { return [...this.sprites] }

    drawSprite(ctx, sprite, camera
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
        /*
        const floorsStr = new Set(
            [[0, 0], [0, 1], [1, 0], [1, 1]]
                .map(v => [v[0] + x, v[1] + y])
                .map(v => v.map(Math.floor).join(","))
        )
                */
        for (let k = 0; k < rayCount; k++) {
            const r = rays[k] = Game._raycast(grid, x, y, anglesToCast[k])
            if (!r.hit) continue
            /*
            if (gridFloors) {
                r.vIndicesList.concat(r.hIndicesList).forEach(k => {
                    floorsStr.add(k.join(","))
                })
            }
            */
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


    //#region _raycast
    static _raycast(grid, x, y, angle, {
        limit = 200
    } = {}) {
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

        return {
            hit, pos, vector, dist,
            isHorizontal,
            flipped, angle,
            indicesList,
            lastIndex: indicesList.at(-1),
            hIndicesList,
            vIndicesList,
        }
    }


    raycast(angleDiff = 0) {
        return Game._raycast(this.grid, this.player.x, this.player.y, this.player.angle + angleDiff)
    }

    raycastView(ctx) {
        const res = Game._raycastView(ctx, this.grid, this.player,
            {
                PIXELPERSTRIPE: this.settings.PIXELPERSTRIPE,
                collectRaycastResults: true,
                hColor: this.settings.horizontalColor,
                vColor: this.settings.verticalColor,
                gridBases: this.gridBases,
                gridColors: this.gridColors,
                gridHeights: this.gridHeights,
                gridImages: this.gridImages,
                skyColor: this.settings.skyColor,
                floorColor: this.settings.floorColor,
                gridFloors: this.gridFloors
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
        if (!vel) return
        this.player.speed = h[" "] ? this.player.crawlSpeed : (h.shift) ? this.player.sprintSpeed : this.player.baseSpeed
        const { x, y, angle: ang, speed } = this.player
        const nx = x + Math.cos(ang) * speed * dt * vel
        const ny = y + Math.sin(ang) * speed * dt * vel
        this.slidePlayerTo(nx, ny)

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
    unproject = this.unprojectPlanar
}


//#region dev options
/// dev options
const dev = {


}/// end of dev
