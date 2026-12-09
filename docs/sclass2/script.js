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
    a.on_move?.(dt)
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


    // if (mouseHeld) {
    shoot()
    // }

    if (keysHeld["1"]) { shotgun() }
    if (keysHeld["2"]) { explode() }

}
const particles = new Set()
const createParticle = (obj) => {
    Array(20).fill().forEach(() => {
        let time = 1
        const p = {
            x: obj.x, y: obj.y,
            vx: (Math.random() - 0.5) * 100,
            vy: (Math.random() - 0.5) * 100,
            color: obj.color,
            radius: 1.5,
            on_move: (dt) => {
                time -= dt
                if (time <= 0) { particles.delete(p) }
            }
        }
        particles.add(p)
    })
}

const whereToAim = () => {
    const enemy = [...enemies][0]; if (!enemy) return { x: mouseX, y: mouseY, b: 400 }//select first enemy if available
    //Your inputs, do not modify
    const p = enemy //target position p.x, p.y
    const m = player //your position, m.x, m.y
    const v = { x: enemy.vx, y: enemy.vy }//target velocity, v.x, v.y
    const b = 400 //bullet speed
    //Your outputs, do not modify
    let x, y //which coordinates to aim at
    //Your code goes here:
    //Modify as you see fit. You can define new variables too.


    /*
    //Max's iterative solution - very good, not exact, requires a lot of computation
    let U = p.x, V = p.y
    let t, dist
    for (let i = 0; i < 10; i++) {
        dist = Math.hypot(U - m.x, V - m.y)
        t = dist / b
        U = p.x + t * v.x
        V = p.y + t * v.y
    }
    x = U
    y = V
    */

    //Exact method by solving the quadratic. Super fast and as accurate as possible.
    let d = { x: p.x - m.x, y: p.y - m.y }
    let A = v.x * v.x + v.y * v.y - b * b
    let B = 2 * d.x * v.x + 2 * d.y + v.y
    let C = d.x * d.x + d.y * d.y + 2 * d.x + 2 * d.y
    let t = (-B - Math.sqrt(B * B - 4 * A * C)) / (2 * A)
    x = p.x + t * v.x
    y = p.y + t * v.y



    //This is the return statement, do not modify it
    return { x, y, b }
}

const bullets = new Set()
let BULLET_SIZE = 3
const createBullet = () => {
    const { x, y, b } = whereToAim()
    const bullet = {
        x: player.x,
        y: player.y,
        vx: x - player.x,
        vy: y - player.y,
        radius: BULLET_SIZE,
        color: "black"
    }
    setSpeed(bullet, b)
    bullets.add(bullet)
    return bullet
}
let lastShotgunTime = -10
const shotgun = () => {
    if (time() - lastShotgunTime < 0.8) { return }
    lastShotgunTime = time();
    // const rnd = () => { return Math.random() * 30 - 15 }
    // [rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd()];
    [-15, -10, -5, 0, 5, 10, 15].forEach((angle) => {
        const bullet = createBullet()
        rotate(bullet, angle)
    })

}

let lastExplodeTime = -10
const explode = () => {
    if (time() - lastExplodeTime < 3) { return }
    lastExplodeTime = time();
    // const rnd = () => { return Math.random() * 30 - 15 }
    // [rnd(), rnd(), rnd(), rnd(), rnd(), rnd(), rnd()];
    Array.from({ length: 36 }, (_, i) => i * 10)
        .forEach((angle) => {
            const bullet = createBullet()
            rotate(bullet, angle)
            setSpeed(bullet, 100)
        })
}

const rotate = (obj, angle) => {
    if (obj.vx == 0) {
        obj.vx == 0.00000001
    }
    const currentAngle = Math.atan(obj.vy / obj.vx)
    let amIOff = 0
    if (obj.vx < 0) {
        amIOff = Math.PI
    }
    const currentSpeed = getSpeed(obj)
    const desiredAngle = currentAngle + angle / 180 * Math.PI + amIOff
    obj.vy = Math.sin(desiredAngle)
    obj.vx = Math.cos(desiredAngle)
    setSpeed(obj, currentSpeed)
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

    // spawnEnemies()

    enemies.forEach((e) => { move(e, dt) })
    bullets.forEach((e) => { move(e, dt) })
    particles.forEach((e) => { move(e, dt) })
    enemies.forEach((e) => {
        bullets.forEach((b) => {
            if (checkCollision(e, b)) {
                bullets.delete(b)
                getHit(e)
            }
        })
        // if (checkCollision(e, player)) {
        //     takeDamage(e)
        // }
    })
    enemies.forEach(bounceOnBounds)
    bullets.forEach(lazyRemoveOnBouds)

}

let lives = 500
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
    // createParticle(e)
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
    particles.forEach(draw)
    enemies.forEach(draw)
    bullets.forEach(draw)
    draw(player)
    ctx.fillStyle = "black"
    ctx.textBaseline = "top"
    ctx.font = "24px Times"
    ctx.fillText("Lives: " + lives, 0, 0)
    ctx.fillText("Hits: " + (1_000_000 - bob.hp), 0, 24)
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
        a.on_bounce?.()
    }
    if (a.y - a.radius < 0) {
        a.y = a.radius
        a.vy *= -1
        a.on_bounce?.()
    }
    if (a.x + a.radius > 500) {
        a.x = 500 - a.radius
        a.vx *= -1
        a.on_bounce?.()
    }
    if (a.y + a.radius > 500) {
        a.y = 500 - a.radius
        a.vy *= -1
        a.on_bounce?.()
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

const makeCyanEnemy = () => {
    const bob = makeEnemy()
    bob.color = "cyan"
    bob.on_move = () => {
        bob.vx = player.x - bob.x
        bob.vy = player.y - bob.y
        setSpeed(bob, 150)
    }
}

const makePurpleEnemy = () => {
    const purple = makeEnemy()
    purple.color = "purple"
    let lastFired
    const fire = () => {
        if (time() - lastFired < 1) { return }
        lastFired = time()
        makeBulletEnemy(purple.x, purple.y)
    }
    purple.on_move = () => { fire() }
}

const makeBulletEnemy = (x, y) => {
    const bully = makeEnemy()
    bully.x = x
    bully.y = y
    bully.hp = 1
    bully.color = "purple"
    bully.vx = player.x - bully.x
    bully.vy = player.y - bully.y
    bully.radius = 3
    setSpeed(bully, 300)
    bully.on_bounce = () => { enemies.delete(bully) }
}

const bob = makeEnemy()
bob.hp = 1_000_000
bob.radius = 5

//gameloop
let lastLoop = time()
const gameloop = () => {
    const dt = time() - lastLoop
    inputs()
    logic(dt / 5)
    graphics()
    lastLoop = time()
    if (lives > 0) {
        requestAnimationFrame(gameloop)
    }
}
gameloop()