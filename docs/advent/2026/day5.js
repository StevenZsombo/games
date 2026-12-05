//@ts-nocheck
//my buttons:
//[*9] [0->5] [1->9] [*6] [9] [/2] [6] [oct] [bksp]

//idea: always keep string
let start = "0"

const buttons = {}
buttons["* 9"] = (x) => `${9 * +x}`
buttons["0 -> 5"] = (x) => `${+x.replaceAll("0", "5")}`
buttons["1 -> 9"] = (x) => `${+x.replaceAll("1", "9")}`
buttons["* 6"] = (x) => `${6 * +x}`
buttons["9"] = (x) => `${+(x + "9")}`
buttons["/2"] = (x) => `${Math.floor(+x / 2)}`
buttons["6"] = (x) => `${+(x + "6")}`
buttons["oct"] = (x) => `${(+x).toString(8)}`
buttons["bksp"] = (x) => `${+x.slice(0, -1)}`

const fns = Object.values(buttons)

const threes = fns.flatMap(x => fns.flatMap(y => fns.map(z => [x, y, z])))

const results = threes.map(([x, y, z]) => +z(y(x("0"))))


let whatevs = new Set(["0"])

const test = () => whatevs = new Set(
    [...whatevs].flatMap(x => fns.map(f => f(x))).filter(x => x.length <= 4)
)