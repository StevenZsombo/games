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


const player = {
    x: 250,
    y: 250,
    radius: 20,
    vx: -5,
    vy: 2,
    color: "blue"
}

const getSpeed = (a) => {
    // return Math.sqrt(a.vx*a.vx+a.vy*a.vy)
    return Math.hypot(a.vx, a.vy)
}

const setSpeed = (a, speed) => {
    if (a.vx == 0 && a.vy == 0) return
    const currentSpeed = getSpeed(a)
    a.vx /= currentSpeed
    a.vx *= speed
    a.vy /= currentSpeed
    a.vy *= speed
}

const draw = (a) => {
    ctx.beginPath()
    ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2)
    ctx.fillStyle = a.color
    ctx.fill()
}

const move = (a, dt) => {
    a.x += a.vx * dt
    a.y += a.vy * dt
}


const inputs = () => {
    if (keysHeld.a && !keysHeld.d) {
        player.vx = -1
    }
    else if (keysHeld.d && !keysHeld.a) {
        player.vx = 1
    }
    else {
        player.vx = 0
    }
    if (keysHeld.w && !keysHeld.s) {
        player.vy = -1
    }
    else if (keysHeld.s && !keysHeld.w) {
        player.vy = 1
    }
    else {
        player.vy = 0
    }


    if (mouseHeld) {

    }
}

const logic = (dt) => {
    setSpeed(player, 250)
    move(player, dt)
    stopOnBounds(player)

    enemies.forEach((e) => { move(e, dt) })
    enemies.forEach(bounceOnBounds)
}

const graphics = () => {
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, 500, 500)
    draw(player)
    enemies.forEach(draw)
}


const stopOnBounds = (a) => {
    if (a.x - a.radius < 0) {
        a.x = a.radius
    }
    if (a.y - a.radius < 0) {
        a.y = a.radius
    }
    if (a.x + a.radius > 500) {
        a.x = 500 - a.radius
    }
    if (a.y + a.radius > 500) {
        a.y = 500 - a.radius
    }
}

const bounceOnBounds = (a) => {
    if (a.x - a.radius < 0) {
        a.x = a.radius
        a.vx *= -1
    }
    if (a.y - a.radius < 0) {
        a.y = a.radius
        a.vy *= -1
    }
    if (a.x + a.radius > 500) {
        a.x = 500 - a.radius
        a.vx *= -1
    }
    if (a.y + a.radius > 500) {
        a.y = 500 - a.radius
        a.vy *= -1
    }
}
const enemies = new Set()

const makeEnemy = () => {
    const bob = {
        x: 123,
        y: 123,
        radius: 20,
        vx: Math.random() - 0.5,
        vy: Math.random() - 0.5,
        color: "red"
    }
    setSpeed(bob, 250)
    enemies.add(bob)
}

//gameloop
let lastLoop = time()
const gameloop = () => {
    const dt = time() - lastLoop
    inputs()
    logic(dt)
    graphics()
    lastLoop = time()
    requestAnimationFrame(gameloop)
}
gameloop()