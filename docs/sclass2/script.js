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
        shoot()
    }
}
const bullets = new Set()
const createBullet = () => {
    const bullet = {
        x: player.x,
        y: player.y,
        vx: mouseX - player.x,
        vy: mouseY - player.y,
        radius: 3,
        color: "black"
    }
    setSpeed(bullet, 400)
    bullets.add(bullet)
}
let lastShotTime
const shoot = () => {
    if (time() - lastShotTime < 0.2) { return }
    createBullet()
    lastShotTime = time()
}

const logic = (dt) => {
    setSpeed(player, 250)
    move(player, dt)
    stopOnBounds(player)

    spawnEnemies()

    enemies.forEach((e) => { move(e, dt) })
    bullets.forEach((e) => { move(e, dt) })
    enemies.forEach((e) => {
        bullets.forEach((b) => {
            if (checkCollision(e, b)) {
                bullets.delete(b)
                getHit(e)
            }
        })
        if (checkCollision(e, player)) {
            takeDamage(e)
        }
    })
    enemies.forEach(bounceOnBounds)
    bullets.forEach(lazyRemoveOnBouds)

}

let lives = 5
const takeDamage = (enemy) => {
    lives -= 1
    if (lives <= 0) { return gameOver() }
    enemies.delete(enemy)
}
const gameOver = () => {
    // alert("game over") //bad practice - don't do this
    lives = "Game over!" //just change the message
}
const getHit = (e) => {
    e.hp -= 1
    e.on_hit?.()
    if (e.hp <= 0) {
        getDestroyed(e)
    }
}

const getDestroyed = (e) => {
    enemies.delete(e)
    e.on_death?.()
}


const spawnEnemies = () => {
    if (enemies.size == 0) {
        makeEnemy()
        makeEnemy()
        makeGreenEnemy()
        makeOrangeEnemy()
        makeOrangeEnemy()
    }
}
const graphics = () => {
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, 500, 500)
    draw(player)
    enemies.forEach(draw)
    bullets.forEach(draw)
    ctx.fillStyle = "black"
    ctx.textBaseline = "top"
    ctx.font = "24px Times"
    ctx.fillText("Lives: " + lives, 0, 0)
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

const lazyRemoveOnBouds = (a) => {
    if (a.x < -100 || a.x > 600 || a.y < -100 || a.y > 600) {
        bullets.delete(a)
    }
}
const checkCollision = (a, b) => {
    const dx = b.x - a.x
    const dy = b.y - a.y
    return Math.hypot(dx, dy) <= a.radius + b.radius
}


const enemies = new Set()

const makeEnemy = () => {
    const bob = {
        x: 0,
        y: Math.random() * 500,
        radius: 20,
        vx: Math.random() - 0.5,
        vy: Math.random() - 0.5,
        color: "red",
        hp: 3
    }
    if (Math.random() < 0.5) {
        bob.x = 0
    } else { bob.x = 500 }
    setSpeed(bob, 200)
    enemies.add(bob)
    return bob
}

const makeOrangeEnemy = () => {
    const clark = makeEnemy()
    clark.color = "orange"
    clark.radius *= 1.5
    clark.on_death = () => {
        const a = makeEnemy()
        const b = makeEnemy()
        a.x = b.x = clark.x
        a.y = b.y = clark.y
    }
}

const makeGreenEnemy = () => {
    const paul = makeEnemy()
    paul.color = "green"
    paul.hp = 8
    paul.radius = 40
    paul.on_hit = () => {
        paul.radius = 5 + (40 - 5) / (8 - 0) * paul.hp
        paul.vx *= 1.2
        paul.vy *= 1.2
    }
}

//gameloop
let lastLoop = time()
const gameloop = () => {
    const dt = time() - lastLoop
    inputs()
    logic(dt)
    graphics()
    lastLoop = time()
    if (lives > 0) {
        requestAnimationFrame(gameloop)
    }
}
gameloop()