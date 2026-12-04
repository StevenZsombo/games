//#region univ
var univ = {
    isOnline: false, //server is offline!
    PORT: 80,
    framerateUnlocked: false,
    dtUpperLimit: 1000 / 15,//1000 / 30,
    denybuttons: false,
    showFramerate: false,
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
    initialize_more() {


        const bg = Button.fromRect(this.rect.copy.deflate(20, 20), { color: "white" })
        const plt = new Plot(null, bg)
        this.add_drawable(bg)
        this.add_drawable(plt)
        plt.addControls(bg)

        const vars = { bg, plt }
        Object.assign(this, vars)
        Object.assign(window, vars)

        const hpLogPLOT = (arr) => { //hpLog is [time,hp][]
            if (arr.hpLog) arr = arr.hpLog
            const colors = MM.getHSLrainbow(arr.length)
            const startTime = Math.min(...arr.map(x => x.at(-1)[0][0]))
            const endTime = Math.max(...arr.map(x => x.at(-1).at(-1)[0]))
            const toMinutes = x => (x - startTime) / 1000 / 60
            arr.forEach(([name, nameID, id, hp, hpLog], i) => {
                const color = colors[i]
                const extended = hpLog.concat([[endTime,
                    // hpLog.at(-1)[1]
                    hp
                ]])
                    .map(([time, hp]) => [toMinutes(time), hp])
                const func = MM.brokenLineFunction(...extended.flat())
                const highlightedPoints = extended
                plt.pltMore.push({ color, func, highlightedPoints })
                plt.highlightPointLabelFunction = (x, y) => `${y}`
            })
            plt.minX = -2
            plt.maxX = toMinutes(endTime) + 2
            plt.minY = -10
            plt.maxY = 220
            plt.show_border_values = false
            plt.dottingDistance = [1, 10]

            const legend = Button.make_text_colored(new Button({ width: 500, height: 100 }))
            const pt = plt.coordToScreenPos(1, 20)
            legend.leftat(pt.x)
            legend.centeratY(pt.y)
            // legend.textSettings.textAlign = "left"
            // legend.textSettings.textBaseline = "middle"
            legend.textSettings.textAlign = "left"
            legend.txt = arr.map((x, i) => [x[0] + "\n", colors[i]])
            this.add_drawable(legend, 6)
            legend.transparent = true

        }
        window.hpLogPLOT = hpLogPLOT


    }
    //#endregion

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
