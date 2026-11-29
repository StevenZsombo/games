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


class Game extends GameCore {
    //#region initialize_more
    initialize_more() { }
    async initialize_async() {

        const cols = 190
        const rows = 100
        const fatness = 1
        //1000x1000
        this.draw_extra_fat = []
        const draw =/**@param {CanvasRenderingContext2D} ctx */ (ctx) => {
            ctx.save()
            // ctx.scale(fatness, fatness)
            for (let i = 0; i < game.grid.length; i++) {
                for (let j = 0; j < game.grid[0].length; j++) {
                    const value = game.grid[i][j]
                    if (typeof value === "string") ctx.fillStyle = value
                    else ctx.fillStyle = value ? "black" : "white"
                    ctx.fillRect(j, i, 1, 1)

                }
            }
            this.draw_extra_fat.forEach(x => x(ctx))
            ctx.restore()
        }
        const ddd = { draw }

        this.grid = Array(rows).fill().map(_ => Array(cols).fill().map(_ => Math.random() < .5))

        this.noise = () => this.grid = Array(rows).fill().map(_ => Array(cols).fill().map(_ => Math.random() < .5))

        this.w = new GameWorld(game.rect.copy)
        const i = Button.fromRect(game.rect.copy, { visible: false })
        this.add_drawable(i, 0)
        this.w.make_button_on_screen_drag_world(i)
        this.w.make_button_on_screen_scroll_world_with_wheel(i)
        this.add_drawable(this.w)
        this.w.add_drawable(ddd)
        this.w.worldRect.stretch(0.1, 0.1)
        this.w.worldRect.topleftat(0, 0)
        this.cellular = (minimumNeighboursNeeded = 5) => {
            this.grid = MM.cellularAutomata(this.grid, { minimumNeighboursNeeded })
        }

        this.conway = () => {
            this.grid = MM.conwaysGameOfLife(this.grid)
        }

        const worker = this.worker = MM.createWorker(
            (grid) => {
                const neighbours = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
                const numberOfNeighbors = (i, j) => neighbours.reduce((s, [u, w]) => s + (grid[i + u]?.[j + w] ?? 0), 0)
                return grid.map((x, i) => x.map((alive, j) => {
                    const n = numberOfNeighbors(i, j)
                    if (n == 3) return true
                    if (n == 2 && alive) return true
                    return false
                }))
            })

        this.period = 500
        let canDoInfinite = false
        worker.onmessage = e => {
            this.grid = e.data
            if (!canDoInfinite) return
            setTimeout(() => redo(), this.period) //infinite loop!

        }
        const redo = () => {
            worker.postMessage(this.grid)
        }
        // redo()
        this.infiniteConway = () => {
            canDoInfinite = true
            redo()
        }
        const voronoi = (bases) => {
            /**@type {boolean[][]} */
            const grid = this.grid
            grid.forEach(x => x.fill(false))
            const colors = Array(bases).fill().map((_, i) => `hsl(${360 / bases * i} 50% 50%)`)
            const winners = MM.choice(Array.from({ length: rows * cols }, (_, i) => i), bases)
            const indices = winners.map(k => [k % rows, (k - k % rows) / rows])
            /*
            indices.forEach(([i, j], k) => {
                grid[i][j] = colors[k]
            })
            */
            const findClosest = (i, j) => {
                let closest = 0
                let bestDist = Infinity
                indices.forEach(([x, y], k) => {
                    let dist = (x - i) ** 2 + (y - j) ** 2
                    if (dist < bestDist) {
                        closest = k
                        bestDist = dist
                    }
                })
                return colors[closest]
            }
            this.grid = grid.map((x, i) => x.map((_, j) => findClosest(i, j)))
            return { grid: this.grid, bases, colors, winners, indices }
        }

        this.voronoi = voronoi
        // voronoi()
        // game.once(() => game.isDrawing = false)

        this.randomwalk = (color = "blue", steps = 2000) => {
            let i = Math.floor(rows / 2)
            let j = Math.floor(cols / 2)
            this.grid.forEach(x => x.fill(0))
            const paint = () => (this.grid[i]?.[j] != null) && (this.grid[i][j] = color)
            paint()
            // const options = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(y => [x, y])).filter((([x, y]) => x || y))
            const options = [[-1, 0], [1, 0], [0, 1], [0, -1]]
            const step = () => {
                const c = MM.choice(options)
                i += c[0]
                j += c[1]
                paint()
            }
            /*
            setInterval(() => {
                if (steps-- > 0) {
                    step()
                }
            }, 5)*/
            while (steps-- > 0) step()
        }

        this.bsp = (iterations = 6) => {
            const rect = function (x, y, w, h) { return ({ x, y, w, h }) }
            let minsize = 6
            let R = rows
            let C = cols

            const split = r => {
                if (r.w < 2 * minsize || r.h < 2 * minsize) return [r]
                if (r.w > r.h) {
                    let bp = minsize + Math.floor(Math.random() * (r.w - 2 * minsize))
                    return [rect(r.x, r.y, bp, r.h), rect(r.x + bp, r.y, r.w - bp, r.h)]
                } else {
                    let bp = minsize + Math.floor(Math.random() * (r.h - 2 * minsize))
                    return [rect(r.x, r.y, r.w, bp), rect(r.x, r.y + bp, r.w, r.h - bp)]
                }
            }



            let a = [rect(0, 0, R, C)]

            const b = Array(R).fill().map(_ => Array(C).fill("#"))

            const draw = (r) => {
                for (let i = r.x; i < r.x + r.w; i++) {
                    for (let j = r.y; j < r.y + r.h; j++) {
                        b[i][j] = "."
                    }
                }
            }

            const display = () => { console.log(b.map(x => x.join("")).join("\n")) }

            const pickRoom = (r) => {
                const w = minsize - 2 + Math.floor(Math.random() * (r.w - 2 - (minsize - 2)))
                const h = minsize - 2 + Math.floor(Math.random() * (r.h - 2 - (minsize - 2)))
                const x = r.x + 1 + Math.floor(Math.random() * (r.w - w - 2))
                const y = r.y + 1 + Math.floor(Math.random() * (r.h - h - 2))
                r.room = rect(x, y, w, h)
            }

            const center = r => [r.x + r.w / 2, r.y + r.h / 2].map(Math.floor)
            const carveCorridor = (r1, r2) => {
                const [c1, c2] = [r1, r2].map(center)
                const [xlower, xhigher] = c1[0] < c2[0] ? [c1[0], c2[0]] : [c2[0], c1[0]]
                const [ylower, yhigher] = c1[1] < c2[1] ? [c1[1], c2[1]] : [c2[1], c1[1]]
                const [cornerX, cornerY] =
                    // Math.random() < .5 
                    true ? [c1[0], c2[1]] : [c2[0], c1[1]];
                for (let i = xlower; i <= xhigher; i++) b[i][cornerY] = ".";
                for (let j = ylower; j <= yhigher; j++) b[cornerX][j] = ".";
            }

            let rounds = iterations ?? +prompt()
            let lastNumberOfRooms = a.length
            while (rounds-- > 0) {
                a = a.flatMap(split)
                if (a.length == lastNumberOfRooms) {
                    console.error("number of rooms stabilized after only ", iterations - rounds, "iterations")
                    break
                }
                lastNumberOfRooms = a.length
            }
            a.forEach(pickRoom)
            const rooms = a.map(x => x.room)
            rooms.forEach(draw)
            //rooms that came from the same split are adjacent, so I can just do a shifting window
            rooms.slice(1).forEach((x, i) => carveCorridor(x, rooms[i]))
            display()

            this.grid = b.map(x => x.map(k => k == "#"))

            return { a, b, rooms }
        }

        const buttonMall = this.buttonMall = new Malleable()
        const lowerRect = new Rect(0, 0, this.WIDTH, 80).untangle()
        lowerRect.stretch(.9, .7)
        lowerRect.bottomat(this.HEIGHT)
        const wanted = [
            ["noise", () => this.noise()],
            ["cellular", () => this.cellular()],
            ["conway", () => this.conway()],
            ["infiniteConway", () => {
                this.infiniteConway()
                ICB.txt = "STOP"
                ICB.on_release = () => {
                    canDoInfinite = false
                    ICB.txt = wanted[3][0]
                    ICB.on_release = wanted[3][1]
                }

            }],
            ["voronoi", () => this.voronoi(+prompt("bases"))],
            ["BSP", () => this.bsp(+prompt("number of iterations:"))]
        ]
        buttonMall.push(...
            lowerRect.splitGrid(1, wanted.length).flat().map((r, i) => {
                r = Button.fromRect(r)
                r.color = "lightgray"
                r.txt = wanted[i][0]
                r.on_release = wanted[i][1]
                return r
            }))
        const ICB = buttonMall.find(x => x.txt == "infiniteConway")
        this.add_drawable(buttonMall, 6)


        this.movement()
    }
    //#endregion


    async movement() {
        const grid = this.grid
        const arr = this.arr = () => this.grid.flatMap((x, i) => x.map((v, j) => [j, i, v]))

        const player = this.player = {
            x: .5, y: .5, ang: 0,
            // vx: 0, vy: 0,
            speed: 2.5 / 1000,
            baseSpeed: 2.5 / 1000,
            sprintSpeed: 10 / 1000,
            turnSpeed: 2.5 / 1000,
        }
        const draw = /**@param {CanvasRenderingContext2D} ctx*/(ctx) => {
            ctx.beginPath()
            ctx.arc(player.x, player.y, 0.2, 0, TWOPI)
            ctx.fillStyle = "blue"
            ctx.fill()
            ctx.beginPath()
            ctx.moveTo(player.x, player.y)
            const raylength = 50
            ctx.lineTo(player.x + raylength * Math.cos(player.ang), player.y + raylength * Math.sin(player.ang))
            ctx.strokeStyle = "blue"
            ctx.lineWidth = 0.01
            ctx.stroke()
        }

        this.draw_extra_fat.push(draw)


        player.reset = () => {
            const good = arr().find(x => !x[2])
            player.x = good[0] + .5
            player.y = good[1] + .5
        }



        const tankControls = (dt) => {
            const h = this.keyboarder.heldLower
            //    "ADSW".split("").forEach(x => h[x.toLowerCase()] = h[x] || h[x.toLowerCase()])
            const velAng = h.a && !h.d ? -1 : h.d && !h.a ? 1 : 0
            if (velAng)
                player.ang += player.turnSpeed * dt * velAng
            let vel = h.w && !h.s ? 1 : h.s && !h.w ? -1 : 0
            if (!vel) return
            player.speed = (h.shift) ? player.sprintSpeed : player.baseSpeed
            const { x, y, ang, speed } = player
            const nx = x + Math.cos(ang) * speed * dt * vel
            const ny = y + Math.sin(ang) * speed * dt * vel
            const [ix, iy] = [nx, ny].map(Math.floor)
            if (this.grid[iy] === undefined) return
            if (this.grid[iy][ix] === undefined) return
            if (this.grid[iy][ix]) return
            player.x = nx
            player.y = ny

        }

        const WASDcontrols = (dt) => {
            const h = this.keyboarder.held
            let vx = h.a && !h.d ? -1 : h.d && !h.a ? 1 : 0
            let vy = h.w && !h.s ? -1 : h.s && !h.w ? 1 : 0
            if (!vx && !vy) return
            if (vx && vy) {
                vx /= Math.SQRT2
                vy /= Math.SQRT2
            }
            const { x, y, ang, speed } = player
            const nx = x + vx * speed * dt
            const ny = y + vy * speed * dt
            const [ix, iy] = [nx, ny].map(Math.floor)
            if (this.grid[iy][ix]) return
            player.x = nx
            player.y = ny
        }

        this.extras_on_update.push(tankControls)

        const dot = (ctx, x, y, color = "purple", radius = 0.1) => {
            ctx.beginPath()
            ctx.fillStyle = color
            ctx.arc(x, y, radius, 0, TWOPI)
            ctx.fill()
        }


        const g = this.g = (i, j) => {
            const grid = this.grid
            return grid[j] !== undefined && grid[j][i] !== undefined && grid[j][i]
        }
        const TWOSEVENTY = 3 * NINETYDEG
        const cast = this.cast = (ctx, angleAdditional = 0, index) => {
            const limit = 200
            const EPSILON = 1e-10
            if (this.keyboarder.held.q) {
                const www = this.w.worldToScreenV(player)
                player.ang = Math.atan2(this.mouser.y - www.y, this.mouser.x - www.x)
            }
            player.ang = player.ang % TWOPI
            if (player.ang < 0) player.ang += TWOPI
            const { x, y } = player
            let ang = player.ang + angleAdditional
            ang = ((ang % TWOPI) + TWOPI) % TWOPI
            const tan = Math.tan(ang)
            let HD, VD, HP, VP, HS, VS, HW, VW, HR, VR
            {//horizontal
                // const dy = y % 1 - (ang > PI) //correct for negatives
                const dy = (ang > PI) ? -(y % 1) : (1 - (y % 1))
                const dx = dy / tan
                HD = [dx, dy] //distance to closest hit
                HP = [x + dx, y + dy] //coordinates of closest hit
                HS = ang > PI ? [-1 / tan, -1] : [1 / tan, 1]  //vector to next hit
                let k = -1 + EPSILON
                while (k++ < limit) {
                    HW = [HP[0] + HS[0] * k, HP[1] + HS[1] * k] //where it hits the closest
                    if (g(...HW.map(Math.floor))) break
                }
                HR = [HW[0] - x, HW[1] - y] //vector towards the ray's hit
            }
            {
                //vertical
                // const dx = x % 1 - (NINETYDEG < ang && ang < TWOSEVENTY) //correct for negatives
                const dx = (NINETYDEG < ang && ang < TWOSEVENTY) ? -(x % 1) : (1 - (x % 1))
                const dy = dx * tan
                VD = [dx, dy]
                VP = [x + dx, y + dy]
                VS = NINETYDEG < ang && ang < TWOSEVENTY ? [-1, -tan] : [1, tan]
                let k = -1 + EPSILON
                while (k++ < limit) {
                    VW = [VP[0] + VS[0] * k, VP[1] + VS[1] * k] //where it hits the closest
                    if (g(...VW.map(Math.floor))) break
                }
                VR = [VW[0] - x, VW[1] - y]
            }

            const [found, foundDistanceVector, isHori] =
                (HR[0] ** 2 + HR[1] ** 2 < VR[0] ** 2 + VR[1] ** 2)
                    ?
                    [HW, HR, true]
                    :
                    [VW, VR, false]
            this.found = found
            // dot(ctx, ...HW, "green")
            // dot(ctx, ...VW, "yellow")
            if (found) {
                dot(ctx, ...found, "purple")
                ctx.beginPath()
                ctx.moveTo(...found)
                ctx.lineTo(player.x, player.y)
                ctx.strokeStyle = "hsl(300 50% 50% / 0.5)"
                ctx.stroke()
            }

            if (Math.abs(tan) > 1) { //H is closer
                //no need to loop like this
            } else { //V is closer
            }
            const dist = Math.hypot(...foundDistanceVector)
            this.cache[angleAdditional] = [dist, found, isHori, index]
            return dist
        }
        this.cache = {}
        // this.draw_extra_fat.push(cast)
        const angles = this.angles = []
        const FOV = 45
        // const GRANULARITY = 0.1 //want 2*FOV/GRANULARITY = 1400 so
        const GRANULARITY = 2 * FOV / 700
        const CORRECTIONPIXELS = 0.5
        for (let i = -FOV; i <= FOV; i += GRANULARITY) { angles.push(i * ONEDEG) }
        angles.forEach((angAdd, i) => {
            this.draw_extra_fat.push(ctx => cast(ctx, angAdd, i))
        })
        if (!angles.includes(0)) {
            angles.push(0)
            angles.sort()
        }



        const bsp = MM.bsp({ cols: 50, rows: 50, iterations: 5 })
        this.grid = bsp.gridWithWallsTrue
        game.framerate.button.centeratX(this.WIDTH - game.framerate.button.centerX)

        this.player.reset()

        const vision = (ctx) => {
            const width = this.tdb.width / this.angles.length
            const correctedWidth = width + CORRECTIONPIXELS
            const totalHeight = this.tdb.height
            const height = this.tdb.height
            const maxHeight = this.tdb.height
            const center = this.tdb.width / 2
            Object.entries(this.cache).forEach(([ang, [dist, found, isHori, index]]) => {
                ctx.fillStyle = isHori ? "hsl(120 60% 30%)" : "hsl(120 60% 40%)"
                let h = height / dist / Math.cos(ang)
                if (h < 0) h = 0
                if (h > maxHeight) h = maxHeight
                ctx.fillRect(width * index, totalHeight * .5 - h / 2, correctedWidth, h)
            })
        }
        const viewerButton = this.tdb = new Button({ width: 1400, height: 1000 })
        viewerButton.topleftat(0, 0)
        const threeDWorld = this.threeDWorld = new GameWorld(viewerButton)
        viewerButton.rightat(this.rect.right)
        viewerButton.color = null
        threeDWorld.screenRect = viewerButton
        viewerButton.isBlocking = true
        Button.make_draggable(viewerButton)
        const threeDDrawable = { draw: vision }
        threeDWorld.add_drawable(threeDDrawable)
        this.add_drawable(threeDWorld)
        this.add_drawable(viewerButton, 2)

        GameEffects.popup(`Screen pixels: ${viewerButton.width}, Drawn pixels: ${2 * FOV / GRANULARITY}`)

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
