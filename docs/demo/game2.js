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
    settings = {
        FOV: 45,
        GRANULARITY: 0.1,
        viewWidth: 1400,
        viewHeight: 1000,
        mapRows: 50,
        mapCols: 50,
        playerBaseSpeed: 2.5 / 1000,
        playerSprintSpedd: 10 / 1000,
        playerTurnSpeed: 2.5 / 1000,
        horizontalColor:,
        verticalColor:,
    }

    async initialize_async() {
        this.bsp = MM.bsp({ cols: mapCols, rows: mapRows, iterations: 8, minSize: 5 })
        this.grid = this.bsp.gridWithWallsTrue
        this.player = {
            x: .5, y: .5, ang: 0,
            speed: this.settings.playerBaseSpeed,
            baseSpeed: this.settings.playerBaseSpeed,
            sprintSpeed: this.settings.playerSprintSpedd,
            turnSpeed: this.settings.playerTurnSpeed
        }


    }
    //#endregion




    g(j, i) {
        return this.grid[j] !== undefined && this.grid[j][i] !== undefined && this.grid[j][i]
    }

    //#region update_more
    update_more(dt) {
        const h = this.keyboarder.heldLower
        const velAng = h.a && !h.d ? -1 : h.d && !h.a ? 1 : 0
        if (velAng)
            player.ang += player.turnSpeed * dt * velAng
        let vel = h.w && !h.s ? 1 : h.s && !h.w ? -1 : 0
        if (!vel) return
        player.speed = (h.shift) ? player.sprintSpeed : player.baseSpeed
        const { x, y, ang, speed } = player
        const nx = x + Math.cos(ang) * speed * dt * vel
        const ny = y + Math.sin(ang) * speed * dt * vel
        const [ipx, ipy] = [x, y].map(Math.floor)
        const [ix, iy] = [nx, ny].map(Math.floor)

        if (this.grid[iy] === undefined) return
        if (this.grid[iy][ix] === undefined) return
        if (this.grid[iy][ix]) return
        player.x = nx
        player.y = ny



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
