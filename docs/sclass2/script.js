//#region canvas setup
const canvas = document.getElementById("canvas")
/**@type {RenderingContext} */
const ctx = canvas.getContext("2d")
const time = () => { return performance.now() / 1000 }
//#endregion
//#region input management
let mouseX, mouseY, mouseHeld
canvas.onmousedown = /** @param {MouseEvent} e */ (e) => {
    mouseHeld = true
    mouseX = e.offsetX
    mouseY = e.offsetY
    e.preventDefault()
}
canvas.onmousemove = /** @param {MouseEvent} e */ (e) => {
    mouseX = e.offsetX
    mouseY = e.offsetY
}
window.onmouseup = /** @param {MouseEvent} e */ (e) => {
    mouseX = e.offsetX
    mouseY = e.offsetY
    mouseHeld = false
}
const keysHeld = {}
window.onkeydown = /** @param {KeyboardEvent} e */ (e) => {
    keysHeld[e.key] = true
    if (!e.ctrlKey) { e.preventDefault() }
}
window.onkeyup = /** @param {KeyboardEvent} e */ (e) => {
    keysHeld[e.key] = false
    if (!e.ctrlKey) { e.preventDefault() }
}
//#endregion









const inputs = () => {
    if (keysHeld.a && !keysHeld.d) {

    }
    else if (keysHeld.d && !keysHeld.a) {

    }
    else {

    }
    if (keysHeld.w && !keysHeld.s) {

    }
    else if (keysHeld.s && !keysHeld.w) {

    }
    else {

    }
    if (mouseHeld) {

    }
}

const logic = () => {

}
const draw = () => {

}


//gameloop
const now = () => { return performance.now() / 1000 }
const gameloop = () => {

    inputs()
    logic()
    draw()

    requestAnimationFrame(gameloop)
}
gameloop()