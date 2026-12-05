//@ts-nocheck
const goodRepeats = (str) => {
    // let i = best = 0
    const good = [1]
    let i = 1
    while (++i < str.length) {
        // if (str.slice(0, i) == str.slice(i, 2 * i)) best = i
        if (qmCompare(str.slice(0, i), str.slice(i, 2 * i))) good.push(i);//best = i
    }
    // return best
    return good
}

const carveStart = (str, count) => {
    // const count = longestRepeat(str)
    // const firstBit = str.slice(0, count)
    // while (str.startsWith(firstBit)) str = str.slice(count)
    // while (qmCompare(str.slice(0, count), firstBit)) str = str.slice(count)
    const bits = [str.slice(0, count)]
    while (bits.every(b => qmCompare(b, str.slice(0, count)))) {
        bits.push(str.slice(0, count))
        str = str.slice(count)
    }
    return str

}

const qmCompare = (a, b) =>
    // a.length == b.length    &&
    [...a].every((x, i) => x == "?" || b[i] == "?" || x == b[i] || b[i] === undefined || x === undefined)

const consume = (str) => {
    let s = 0
    while (str.length > 0) {
        let goodOnes = goodRepeats(str)
        const after = goodOnes.map(x => [x, carveStart(str, x), str.slice(0, x)]).filter(Boolean)
        after.sort((x, y) => x[1].length - y[1].length)
        const best = after[0]
        s += best[0]
        str = best[1]
        // let count = goodRepeats(str) || 1
        // s += count
        // str = carveStart(str, count)
        console.log(str, ...best)
    }
    return s
}

const allEquiv = (arrays) => {
    return arrays.every(x => arrays.every(y => qmCompare(x, y)))
}

const wrap = (str, count) => {
    const w = []
    for (let i = 0; i < str.length; i++) {
        if (i % count == 0) w.push([])
        w.at(-1).push(str[i])
    }
    let j = 1
    while (true) {
        if (!allEquiv(w.slice(0, j))) break
        j += 1
    }
    j -= 1
    return w.slice(j).flat().join("")
}


const type = (str, txt) => {

}